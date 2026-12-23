import Link from "next/link";
import { isSessionId, stripeClient, stripeConfig } from "@/lib/stripe-server";
import { isDonationSession, SOURCE, donationReference, cents } from "@/lib/stripe-data";
import { validSlug } from "@/lib/campaign-data";
import DonationConversion from "../donation-conversion";
export const dynamic="force-dynamic";
export const metadata={title:"Donation status",robots:{index:false,follow:false}};
export default async function Complete({searchParams}:{searchParams:Promise<{session_id?:string}>}){
 const {session_id}=await searchParams;
 let status="unknown",campaignSlug:string|undefined;
 let conversion:{reference:string;value:number;currency:string}|undefined;
 if(isSessionId(session_id)&&stripeConfig().apiReady){
   try{const api=stripeClient();await api.assertAccount();const session=await api.request("/checkout/sessions/"+encodeURIComponent(session_id));if(isDonationSession(session)&&session.livemode===stripeConfig().live){status=session.payment_status==="paid"?"paid":session.status==="complete"?"pending":session.status==="expired"?"expired":"unknown";
     if(session.metadata?.source===SOURCE&&validSlug(session.metadata.campaign_slug))campaignSlug=session.metadata.campaign_slug;
     if(status==="paid"&&session.mode==="payment"&&session.currency==="usd"&&cents(session.amount_total)>0&&stripeConfig().live)conversion={reference:donationReference(session_id),value:session.amount_total/100,currency:"USD"};}}catch{}
 }
 return <section className="fwb-container content-section"><div className="donation-form donation-result"><h1>{status==="paid"?"JazakAllahu khayran":status==="pending"?"Your donation is processing":"Donation status"}</h1><p>{status==="paid"?"Stripe has confirmed your payment. Thank you for supporting the masjid.":status==="pending"?"Stripe is still confirming your payment. Please do not submit a second donation.":"We could not confirm a payment. Check your Stripe receipt or contact the masjid before retrying."}</p>{conversion&&<DonationConversion {...conversion}/>}<Link href={campaignSlug?"/fundraisers/"+campaignSlug:"/donate"} className="fwb-button solid">{campaignSlug?"Return to fundraiser":"Return to donations"}</Link></div></section>;
}
