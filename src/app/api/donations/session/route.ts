import { NextRequest } from "next/server";
import { createCheckout, ledger, privateJson, stripeConfig } from "@/lib/stripe-server";
import { validInput, LINKS } from "@/lib/stripe-data";
import { store } from "@/lib/store";
import { rateLimit } from "@/lib/rate-limit";
export const dynamic="force-dynamic";
export async function POST(req:NextRequest){
  const origin=req.headers.get("origin");
  const allowed=["https://fwbmasjid.org","https://www.fwbmasjid.org"];
  if(!origin||!allowed.includes(origin))return privateJson({error:"Invalid checkout origin."},403);
  if(!stripeConfig().embeddedReady)return privateJson({error:"Embedded checkout is not available. Use the secure hosted checkout."},503);
  const ip=req.headers.get("cf-connecting-ip")||"unknown";
  const {ok}=await rateLimit("stripe-checkout:"+ip,12,60);
  if(!ok)return privateJson({error:"Too many attempts. Please wait a minute."},429);
  const input=validInput(await req.json().catch(()=>null));
  if(!input)return privateJson({error:"Choose a valid donation amount."},400);
  if(input.campaignSlug){
    try{const campaign=await ledger().getCampaign(input.campaignSlug);
      if(!campaign||campaign.status!=="published")return privateJson({error:"This fundraiser is not accepting donations."},400);
    }catch{return privateJson({error:"Fundraising is temporarily unavailable."},503);}
  }
  const s=await store.getSettings(true);
  const tier=input.amount/100 as 25|50|100;
  if(input.frequency==="once"?s.stripeOneTimeUrl!==LINKS.once.url:s[`stripeMonthly${tier}Url`]!==LINKS[tier]?.url)return privateJson({error:"This donation option is not configured for embedded checkout."},400);
  try{return privateJson(await createCheckout(input,origin));}
  catch{return privateJson({error:input.campaignSlug?"Unable to prepare secure campaign checkout. Please try again later.":"Unable to prepare secure checkout. Please try the hosted donation link instead."},502);}
}
