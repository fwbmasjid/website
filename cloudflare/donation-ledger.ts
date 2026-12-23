import { initCampaigns, getCampaign, saveCampaign, campaignSummary, recordOffline, voidOffline } from "./campaign-ledger";
import type { Campaign, OfflineGift } from "../src/lib/campaign-data";
import { DurableObject } from "cloudflare:workers";
import type { Donation, LedgerBatch, Risk, Subscription } from "../src/lib/stripe-data";

export class DonationLedger extends DurableObject {
  private init(){
    const sql=this.ctx.storage.sql;
    sql.exec("CREATE TABLE IF NOT EXISTS events(id TEXT PRIMARY KEY,type TEXT NOT NULL,received INTEGER NOT NULL)");
    sql.exec("CREATE TABLE IF NOT EXISTS gifts(id TEXT PRIMARY KEY,kind TEXT NOT NULL,amount INTEGER NOT NULL,currency TEXT NOT NULL,status TEXT NOT NULL,time INTEGER NOT NULL,updated INTEGER NOT NULL,data TEXT NOT NULL)");
    sql.exec("CREATE INDEX IF NOT EXISTS gifts_time ON gifts(time DESC,id)");
    sql.exec("CREATE TABLE IF NOT EXISTS subscriptions(id TEXT PRIMARY KEY,updated INTEGER NOT NULL,data TEXT NOT NULL)");
    sql.exec("CREATE TABLE IF NOT EXISTS payment_map(intent TEXT NOT NULL,gift TEXT NOT NULL,PRIMARY KEY(intent,gift))");
    sql.exec("CREATE TABLE IF NOT EXISTS risks(id TEXT PRIMARY KEY,intent TEXT NOT NULL,refunded INTEGER NOT NULL,disputed INTEGER NOT NULL,warning INTEGER NOT NULL,updated INTEGER NOT NULL,data TEXT NOT NULL)");
    sql.exec("CREATE TABLE IF NOT EXISTS emailed_gifts(id TEXT PRIMARY KEY)");
    sql.exec("CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY,value INTEGER NOT NULL)");
    sql.exec("CREATE TABLE IF NOT EXISTS webhook_probes(session TEXT PRIMARY KEY,created INTEGER NOT NULL,received INTEGER,event_id TEXT)");
  }
  private campaignSql(){this.init();const sql=this.ctx.storage.sql;initCampaigns(sql);return sql;}
  getCampaign(slug:string){return getCampaign(this.campaignSql(),slug);}
  listCampaigns(publicOnly=false){
    const sql=this.campaignSql();
    return sql.exec<{data:string}>("SELECT data FROM campaigns ORDER BY slug").toArray()
      .map(r=>JSON.parse(r.data) as Campaign)
      .filter(c=>!publicOnly||c.status!=="draft").map(c=>campaignSummary(sql,c));
  }
  saveCampaign(campaign:Campaign,expected:number|null){const sql=this.campaignSql();return this.ctx.storage.transactionSync(()=>saveCampaign(sql,campaign,expected));}
  recordOffline(gift:OfflineGift){const sql=this.campaignSql();return this.ctx.storage.transactionSync(()=>recordOffline(sql,gift));}
  voidOffline(id:string,by:string){const sql=this.campaignSql();return this.ctx.storage.transactionSync(()=>voidOffline(sql,id,by));}
  listOffline(slug:string){const sql=this.campaignSql();return sql.exec<{data:string}>("SELECT data FROM campaign_offline WHERE slug=? ORDER BY rowid DESC",slug).toArray().map(r=>JSON.parse(r.data) as OfflineGift);}
  isSubscription(id:string){this.init();return !!this.ctx.storage.sql.exec("SELECT id FROM subscriptions WHERE id=?",id).toArray()[0];}
  hasPaymentIntent(id:string){this.init();return !!this.ctx.storage.sql.exec("SELECT intent FROM payment_map WHERE intent=? LIMIT 1",id).toArray()[0];}
  hasEvent(id:string){this.init();return !!this.ctx.storage.sql.exec("SELECT id FROM events WHERE id=?",id).toArray()[0];}
  registerProbe(session:string,created:number){this.init();this.ctx.storage.sql.exec("INSERT INTO webhook_probes(session,created) VALUES(?,?)",session,created);}
  record(eventId:string|null,type:string,updated:number,batch:LedgerBatch,probeSession?:string){
    this.init();
    return this.ctx.storage.transactionSync(()=>{
      const sql=this.ctx.storage.sql;
      if(eventId&&sql.exec("SELECT id FROM events WHERE id=?",eventId).toArray().length)return {duplicate:true};
      for(const d of batch.donations){
        // Preserve confirmed payment against delayed pending/failed notifications.
        const old=sql.exec<{data:string;updated:number;status:string}>("SELECT data,updated,status FROM gifts WHERE id=?",d.id).toArray()[0];
        if(old&&(old.updated>d.updated||(old.status==="paid"&&d.status!=="paid")))continue;
        sql.exec("INSERT INTO gifts(id,kind,amount,currency,status,time,updated,data) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET amount=excluded.amount,currency=excluded.currency,status=excluded.status,time=excluded.time,updated=excluded.updated,data=excluded.data",d.id,d.kind,d.amount,d.currency,d.status,d.time,d.updated,JSON.stringify({...d,...(old?{campaignSlug:(JSON.parse(old.data) as Donation).campaignSlug??d.campaignSlug}:{})}));
        for(const pi of d.paymentIntents)sql.exec("INSERT INTO payment_map(intent,gift) VALUES(?,?) ON CONFLICT DO NOTHING",pi,d.id);
      }
      for(const s of batch.subscriptions){
        sql.exec("INSERT INTO subscriptions(id,updated,data) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET updated=excluded.updated,data=excluded.data WHERE excluded.updated>=subscriptions.updated",s.id,s.updated,JSON.stringify(s));
      }
      for(const r of batch.risks){
        sql.exec("INSERT INTO risks(id,intent,refunded,disputed,warning,updated,data) VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET refunded=excluded.refunded,disputed=excluded.disputed,warning=excluded.warning,updated=excluded.updated,data=excluded.data WHERE excluded.updated>=risks.updated",r.id,r.intent,r.refunded,r.disputed,r.warning?1:0,r.updated,JSON.stringify(r));
      }
      if(eventId){
        const received=Date.now();
        sql.exec("INSERT INTO events(id,type,received) VALUES(?,?,?)",eventId,type,received);
        if(probeSession&&type==="checkout.session.expired")sql.exec("UPDATE webhook_probes SET received=?,event_id=? WHERE session=? AND received IS NULL",received,eventId,probeSession);
      }
      return {duplicate:false};
    });
  }
  getGift(id:string):Donation|null {this.init();const row=this.ctx.storage.sql.exec<{data:string}>("SELECT data FROM gifts WHERE id=?",id).toArray()[0];return row?JSON.parse(row.data) as Donation:null;}
  emailedGift(id:string){this.init();return !!this.ctx.storage.sql.exec("SELECT id FROM emailed_gifts WHERE id=?",id).toArray()[0];}
  markEmailedGift(id:string){this.init();this.ctx.storage.sql.exec("INSERT INTO emailed_gifts(id) VALUES(?) ON CONFLICT DO NOTHING",id);}
  syncProgress(at:number){this.init();this.ctx.storage.sql.exec("INSERT INTO meta(key,value) VALUES('sync',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",at);}
  snapshot(offset=0){
    this.init();const sql=this.ctx.storage.sql;
    const totals=sql.exec<{currency:string;paid:number;count:number;monthly:number}>("SELECT currency,COALESCE(SUM(CASE WHEN status='paid' THEN amount ELSE 0 END),0) paid,SUM(CASE WHEN status='paid' THEN 1 ELSE 0 END) count,COALESCE(SUM(CASE WHEN status='paid' AND kind='monthly' THEN amount ELSE 0 END),0) monthly FROM gifts GROUP BY currency").toArray();
    const rows=sql.exec<{data:string}>("SELECT data FROM gifts ORDER BY time DESC,id DESC LIMIT 51 OFFSET ?",offset).toArray();
    const donations=rows.slice(0,50).map(r=>{const gift=JSON.parse(r.data) as Donation;const risk=sql.exec<{data:string}>("SELECT data FROM risks WHERE intent IN (SELECT intent FROM payment_map WHERE gift=?)",gift.id).toArray().map(r=>JSON.parse(r.data) as Risk);return {...gift,refunded:risk.reduce((v,r)=>v+r.refunded,0),disputed:risk.some(r=>r.id.startsWith("dp_"))?risk.some(r=>r.id.startsWith("dp_")&&r.disputed>0):risk.some(r=>r.disputed>0),warning:risk.some(r=>r.warning)};});
    const subs=sql.exec<{data:string}>("SELECT data FROM subscriptions ORDER BY updated DESC LIMIT 100").toArray().map(r=>JSON.parse(r.data) as Subscription);
    const subCount=sql.exec<{n:number}>("SELECT count(*) n FROM subscriptions").toArray()[0].n;
    const lastEvent=sql.exec<{type:string;received:number}>("SELECT type,received FROM events ORDER BY received DESC LIMIT 1").toArray()[0]||null;
    const eventCount=sql.exec<{n:number}>("SELECT count(*) n FROM events").toArray()[0].n;
    const lastSync=sql.exec<{value:number}>("SELECT value FROM meta WHERE key='sync'").toArray()[0]?.value||null;
    const lastProbe=sql.exec<{session:string;created:number;received:number|null;event_id:string|null}>("SELECT session,created,received,event_id FROM webhook_probes ORDER BY created DESC LIMIT 1").toArray()[0]||null;
    return {totals,donations,subscriptions:subs,subscriptionCount:subCount,lastEvent,eventCount,lastSync,lastProbe,hasMore:rows.length>50};
  }
}
