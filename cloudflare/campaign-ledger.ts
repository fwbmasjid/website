// Pure SQL helpers shared by the Worker and local SQLite tests.
import type { Campaign, CampaignSummary, OfflineGift } from "../src/lib/campaign-data";
import { ROOF_DRAFT } from "../src/lib/campaign-data";
import type { SqlStorage } from "@cloudflare/workers-types";

export function initCampaigns(sql:SqlStorage) {
  sql.exec("CREATE TABLE IF NOT EXISTS campaigns(slug TEXT PRIMARY KEY, data TEXT NOT NULL)");
  sql.exec("CREATE TABLE IF NOT EXISTS campaign_offline(id TEXT PRIMARY KEY, slug TEXT NOT NULL, amount INTEGER NOT NULL, voided INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL)");
  sql.exec("CREATE INDEX IF NOT EXISTS campaign_offline_slug ON campaign_offline(slug)");
  sql.exec("CREATE INDEX IF NOT EXISTS gifts_campaign ON gifts(json_extract(data,'$.campaignSlug')) WHERE status='paid' AND currency='usd'");
  sql.exec("INSERT OR IGNORE INTO campaigns(slug,data) VALUES(?,?)",ROOF_DRAFT.slug,JSON.stringify(ROOF_DRAFT));
}
export function getCampaign(sql:SqlStorage,slug:string):Campaign|null {
  const row=sql.exec<{data:string}>("SELECT data FROM campaigns WHERE slug=?",slug).toArray()[0];
  return row?JSON.parse(row.data):null;
}
export function saveCampaign(sql:SqlStorage,campaign:Campaign,expected:number|null):boolean {
  const old=getCampaign(sql,campaign.slug);
  if(old ? expected!==old.updated : expected!==null)return false;
  const updated=Math.max(Date.now(),(old?.updated??0)+1);
  sql.exec("INSERT INTO campaigns(slug,data) VALUES(?,?) ON CONFLICT(slug) DO UPDATE SET data=excluded.data",campaign.slug,JSON.stringify({...campaign,updated}));
  return true;
}
export function campaignSummary(sql:SqlStorage,campaign:Campaign):CampaignSummary {
  // Count all confirmed USD gifts (not just the latest dashboard page).
  // Subtract refunds; exclude open disputed and fraud-flagged gifts conservatively.
  const online=sql.exec<{total:number}>(`
    SELECT COALESCE(SUM(CASE WHEN EXISTS (
      SELECT 1 FROM risks r JOIN payment_map m ON m.intent=r.intent WHERE m.gift=g.id AND
      (r.warning=1 OR (r.disputed>0 AND (r.id LIKE 'dp_%' OR NOT EXISTS (
        SELECT 1 FROM risks dr JOIN payment_map dm ON dm.intent=dr.intent WHERE dm.gift=g.id AND dr.id LIKE 'dp_%'
      ))))
    ) THEN 0 ELSE MAX(0,g.amount-COALESCE((
      SELECT SUM(r.refunded) FROM risks r WHERE r.id LIKE 'ch_%' AND r.intent IN (SELECT intent FROM payment_map WHERE gift=g.id)
    ),0)) END),0) total
    FROM gifts g WHERE g.status='paid' AND g.currency='usd' AND json_extract(g.data,'$.campaignSlug')=?
  `,campaign.slug).toArray()[0].total;
  const offline=sql.exec<{total:number}>("SELECT COALESCE(SUM(amount),0) total FROM campaign_offline WHERE slug=? AND voided=0",campaign.slug).toArray()[0].total;
  return {...campaign,online,offline};
}
export function recordOffline(sql:SqlStorage,gift:OfflineGift):boolean {
  if(!getCampaign(sql,gift.slug))return false;
  const row=sql.exec<{data:string}>("SELECT data FROM campaign_offline WHERE id=?",gift.id).toArray()[0];
  if(row){const old=JSON.parse(row.data) as OfflineGift;return old.slug===gift.slug&&old.amount===gift.amount&&old.method===gift.method&&old.date===gift.date&&old.reference===gift.reference;}
  if(sql.exec("SELECT id FROM campaign_offline WHERE slug=? AND voided=0 AND lower(json_extract(data,'$.reference'))=lower(?) LIMIT 1",gift.slug,gift.reference).toArray().length)return false;
  sql.exec("INSERT INTO campaign_offline(id,slug,amount,data) VALUES(?,?,?,?)",gift.id,gift.slug,gift.amount,JSON.stringify(gift));
  return true;
}
export function voidOffline(sql:SqlStorage,id:string,by:string):boolean {
  const row=sql.exec<{data:string}>("SELECT data FROM campaign_offline WHERE id=?",id).toArray()[0];
  if(!row)return false;
  const gift=JSON.parse(row.data) as OfflineGift;
  if(!gift.voidedAt)sql.exec("UPDATE campaign_offline SET voided=1,data=? WHERE id=?",JSON.stringify({...gift,voidedAt:Date.now(),voidedBy:by}),id);
  return true;
}
