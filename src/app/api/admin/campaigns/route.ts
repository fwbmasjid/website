import { NextRequest } from "next/server";
import { getAdminUser } from "@/lib/auth";
import { ledger, privateJson } from "@/lib/stripe-server";
import { campaignInput, offlineInput, validSlug } from "@/lib/campaign-data";

export const dynamic="force-dynamic";
export async function GET(req:NextRequest) {
  if(!getAdminUser(req))return privateJson({error:"Unauthorized."},401);
  try {
    const slug=req.nextUrl.searchParams.get("slug");
    if(slug!==null&&!validSlug(slug))return privateJson({error:"Invalid campaign."},400);
    return privateJson({campaigns:await ledger().listCampaigns(),...(slug?{offline:await ledger().listOffline(slug)}:{})});
  } catch {return privateJson({error:"Campaign ledger unavailable."},503);}
}
export async function POST(req:NextRequest) {
  const user=getAdminUser(req);
  if(!user)return privateJson({error:"Unauthorized."},401);
  if(req.headers.get("origin")!==req.nextUrl.origin)return privateJson({error:"Invalid origin."},403);
  const body=await req.json().catch(()=>null);
  try{
    if(body?.action==="save"){
      const input=campaignInput(body.campaign);
      if(!input||(body.expected!==null&&(!Number.isSafeInteger(body.expected)||body.expected<0)))return privateJson({error:"Invalid campaign details."},400);
      if(!await ledger().saveCampaign({...input,updated:0},body.expected))return privateJson({error:"This campaign already exists or was updated. Refresh to avoid overwriting changes."},409);
    }else if(body?.action==="record"){
      const input=offlineInput(body.gift);
      if(!input)return privateJson({error:"Invalid cash/check record."},400);
      if(!await ledger().recordOffline({...input,recordedBy:user.email,recordedAt:Date.now()}))return privateJson({error:"Unknown campaign or conflicting record."},409);
    }else if(body?.action==="void"){
      if(typeof body.id!=="string"||!await ledger().voidOffline(body.id,user.email))return privateJson({error:"Record not found."},404);
    }else return privateJson({error:"Invalid action."},400);
    return privateJson({success:true});
  }catch{return privateJson({error:"Unable to save campaign data."},503);}
}
