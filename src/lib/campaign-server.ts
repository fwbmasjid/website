import "server-only";
import { ledger } from "./stripe-server";
import type { CampaignSummary } from "./campaign-data";
export async function publicCampaigns():Promise<CampaignSummary[]> {
  return ledger().listCampaigns(true);
}
export async function activeCampaigns():Promise<CampaignSummary[]> {
  try{return (await publicCampaigns()).filter(c=>c.status==="published");}catch{return [];}
}
