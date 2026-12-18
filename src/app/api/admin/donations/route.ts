import { NextRequest } from "next/server";
import { getAdminUser } from "@/lib/auth";
import { ledger, privateJson, reconcilePage, runWebhookProbe, stripeConfig } from "@/lib/stripe-server";
import { rateLimit } from "@/lib/rate-limit";
export const dynamic="force-dynamic";
export async function GET(req:NextRequest){
  if(!getAdminUser(req))return privateJson({error:"Unauthorized."},401);
  const offset=Math.max(0,Math.min(100000,Number(req.nextUrl.searchParams.get("offset"))||0));
  try{const cfg=stripeConfig();return privateJson({...await ledger().snapshot(Math.floor(offset)),config:{live:cfg.live,apiReady:cfg.apiReady,webhookReady:cfg.webhookReady,embeddedReady:cfg.embeddedReady}});}
  catch{return privateJson({error:"Donation ledger unavailable."},503);}
}
export async function POST(req:NextRequest){
  if(!getAdminUser(req))return privateJson({error:"Unauthorized."},401);
  if(req.headers.get("origin")!==req.nextUrl.origin)return privateJson({error:"Invalid origin."},403);
  if(!stripeConfig().apiReady)return privateJson({error:"Stripe API key not configured."},503);
  const body=await req.json().catch(()=>null);
  if(body?.action==="test-webhook"){
    if(!stripeConfig().webhookReady)return privateJson({error:"Webhook signing secret not configured."},503);
    const limit=await rateLimit("stripe-webhook-probe",1,60);
    if(!limit.ok)return privateJson({error:"Please wait one minute between diagnostic attempts."},429);
    try{return privateJson(await runWebhookProbe());}catch{return privateJson({error:"Could not expire the diagnostic session. Check Stripe Workbench. No payment was submitted."},502);}
  }
  if(!body||!["sessions","invoices"].includes(body.phase)||(body.cursor!=null&&(typeof body.cursor!=="string"||!(/^(cs_|in_)[A-Za-z0-9_]+$/.test(body.cursor)))))return privateJson({error:"Invalid synchronization request."},400);
  try{return privateJson(await reconcilePage(body.phase,body.cursor||null));}catch{return privateJson({error:"Stripe reconciliation failed. Verify the restricted API key permissions and retry."},502);}
}
