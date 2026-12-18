import { emailPaidDonation } from "@/lib/donation-email";
import { NextRequest } from "next/server";
import { EVENT_TYPES, ingestEvent, ledger, privateJson, stripeClient, stripeConfig, verifyStripeSignature } from "@/lib/stripe-server";
import { FWB_STRIPE_ACCOUNT } from "@/lib/stripe-data";
export const dynamic="force-dynamic";
export async function POST(req:NextRequest){
  const cfg=stripeConfig();
  if(!cfg.webhookReady)return privateJson({error:"Webhook not configured."},503);
  if(Number(req.headers.get("content-length")||0)>1048576)return privateJson({error:"Payload too large."},413);
  const raw=await req.text();
  if(raw.length>1048576)return privateJson({error:"Payload too large."},413);
  if(!verifyStripeSignature(raw,req.headers.get("stripe-signature")||"",cfg.secret))return privateJson({error:"Invalid Stripe signature."},400);
  let event;
  try{event=JSON.parse(raw);}catch{return privateJson({error:"Invalid event."},400);}
  if(!event||typeof event.id!=="string"||!event.id.startsWith("evt_")||typeof event.created!=="number"||!event.data?.object||typeof event.type!=="string")return privateJson({error:"Malformed event."},400);
  if(event.livemode!==cfg.live||(cfg.live&&event.account&&event.account!==FWB_STRIPE_ACCOUNT))return privateJson({error:"Wrong Stripe account or mode."},400);
  if(!(EVENT_TYPES as readonly string[]).includes(event.type))return privateJson({received:true,ignored:true});
  try{
    if(await ledger().hasEvent(event.id)){
      await emailPaidDonation(event); // Retry email if the payment was already recorded.
      return privateJson({received:true,duplicate:true});
    }
    const api=cfg.apiReady?stripeClient():null;
    if(api)await api.assertAccount();
    const result=await ingestEvent(event,api);
    await emailPaidDonation(event);
    return privateJson({received:true,...result});
  }catch{return privateJson({error:"Event processing incomplete; Stripe should retry."},503);}
}
