import { validSlug } from "./campaign-data";
// Stripe account-specific public identifiers; the live API key and signing secret
// exist exclusively in Cloudflare secrets. These IDs are the verified FWB links.
export const FWB_STRIPE_ACCOUNT = "acct_1QZzbMG6hl9s2xxo";
export const DONATION_PRODUCT = "prod_VpZaRMEqAtsmRZ";
export const LINKS = {
  once: { id:"plink_1UnuRZG6hl9s2xxo5KgbTH0o", url:"https://donate.stripe.com/00wfZhfvHb1lh2lcDyfAc00" },
  25: { id:"plink_1UnuWiG6hl9s2xxoDDqi47X8", url:"https://donate.stripe.com/3cI8wPfvHc5pfYh5b6fAc01" },
  50: { id:"plink_1UnuXvG6hl9s2xxotYvUOw0U", url:"https://donate.stripe.com/eVqbJ1bfr2uPfYh7jefAc02" },
  100: { id:"plink_1UnuYOG6hl9s2xxoKRPEAmPF", url:"https://donate.stripe.com/aFa7sL6Zb1qLcM56fafAc03" },
} as const;
export const SOURCE = "fwbmasjid-website";
export const MONTHLY_AMOUNTS = [25,50,100] as const;
export type Donation = {
  id:string; kind:"once"|"monthly"; amount:number; currency:string;
  status:"paid"|"pending"|"failed"|"expired"; time:number; subscription:string|null;
  paymentIntents:string[]; donor:string|null; source:"embedded"|"hosted";
  updated:number; campaignSlug?:string;
};
export type Subscription = {id:string; status:string; amount:number; currency:string; cancelAtPeriodEnd:boolean; updated:number};
export type Risk = { id:string; intent:string; refunded:number; disputed:number; warning:boolean; updated:number };
export type LedgerBatch = {donations:Donation[]; subscriptions:Subscription[]; risks:Risk[]};
export const emptyBatch=():LedgerBatch=>({donations:[],subscriptions:[],risks:[]});
export const idOf=(v:unknown):string|null=>typeof v==="string"?v:
  v&&typeof v==="object"&&"id" in v&&typeof v.id==="string"?v.id:null;
export function isDonationSession(s:{payment_link?:unknown;metadata?:Record<string,unknown>}):boolean {
  return s.metadata?.source===SOURCE || Object.values(LINKS).some(l=>l.id===idOf(s.payment_link));
}
export function cents(value:unknown):number {
  return typeof value==="number"&&Number.isSafeInteger(value)&&value>=0?value:0;
}
export function validInput(body:unknown):{frequency:"once"|"monthly";amount:number;requestId:string;campaignSlug?:string}|null {
  if(!body||typeof body!=="object")return null;
  const {frequency,amount,requestId,campaignSlug}=body as Record<string,unknown>;
  if(frequency!=="once"&&frequency!=="monthly")return null;
  if(typeof amount!=="number"||!Number.isSafeInteger(amount)||amount<100||amount>10000000)return null;
  if(frequency==="monthly"&&![2500,5000,10000].includes(amount))return null;
  if(typeof requestId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestId))return null;
  if(campaignSlug!==undefined&&(!validSlug(campaignSlug)||frequency!=="once"))return null;
  return {frequency,amount,requestId,...(typeof campaignSlug==="string"?{campaignSlug}:{})};
}

// A donor-facing reference contains no checkout session secret or customer data.
export const donationReference=(id:string)=>"FWB-"+id.slice(-14);
