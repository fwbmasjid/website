import "server-only";
import { validSlug } from "./campaign-data";
import { createHmac, timingSafeEqual } from "node:crypto";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { DurableObjectNamespace } from "@cloudflare/workers-types";
import type { DonationLedger } from "../../cloudflare/donation-ledger";
import { FWB_STRIPE_ACCOUNT, LINKS, DONATION_PRODUCT, SOURCE, isDonationSession, idOf, cents, emptyBatch, type Donation, type LedgerBatch, type Subscription, type Risk } from "./stripe-data";

export const API_VERSION="2026-12-16.endive";
type Obj = Record<string, any>; // Stripe versioned resource; deliberately narrow at ingestion.
type List = {data:Obj[];has_more:boolean};
const safeHeader = {"Cache-Control":"private, no-store"};
export const privateJson=(data:unknown,status=200)=>Response.json(data,{status,headers:safeHeader});
export function stripeConfig(){
  const key=process.env.STRIPE_API_KEY||"";
  const secret=process.env.STRIPE_WEBHOOK_SECRET||"";
  const publishable=process.env.STRIPE_PUBLISHABLE_KEY||"";
  const live=process.env.STRIPE_MODE!=="test";
  const mode=live?"live":"test";
  const apiReady=key.startsWith(`rk_${mode}_`)||key.startsWith(`sk_${mode}_`);
  return {key,secret,publishable,live,apiReady,webhookReady:secret.startsWith("whsec_"),embeddedReady:apiReady&&secret.startsWith("whsec_")&&publishable.startsWith(`pk_${mode}_`)&&process.env.STRIPE_EMBEDDED_ENABLED==="true"};
}
export function ledger(){
  const env=getCloudflareContext().env as CloudflareEnv&{DONATION_LEDGER:DurableObjectNamespace<DonationLedger>};
  if(!env.DONATION_LEDGER)throw new Error("Donation ledger unavailable");
  return env.DONATION_LEDGER.getByName(stripeConfig().live?"live":"test");
}
export class StripeClient {
  constructor(private key:string){}
  async request<T=Obj>(path:string,params:Record<string,string>={},method:"GET"|"POST"="GET",idempotencyKey?:string):Promise<T>{
    if(!path.startsWith("/")||path.includes("://"))throw new Error("Invalid Stripe resource");
    const encoded=new URLSearchParams(params);
    const response=await fetch("https://api.stripe.com/v1"+path+(method==="GET"&&encoded.size?`?${encoded}`:""),{
      method,headers:{Authorization:`Bearer ${this.key}`,"Stripe-Version":API_VERSION,...(method==="POST"?{"Content-Type":"application/x-www-form-urlencoded"}:{}),...(idempotencyKey?{"Idempotency-Key":idempotencyKey}:{})},
      ...(method==="POST"?{body:encoded.toString()}:{}),cache:"no-store",signal:AbortSignal.timeout(12000)
    });
    if(!response.ok)throw new Error(`Stripe API request failed (${response.status})`);
    return response.json() as Promise<T>;
  }
  async assertAccount(){
    if(!stripeConfig().live)return; // Isolated test account may have a different ID.
    const account=await this.request("/account");
    if(account.id!==FWB_STRIPE_ACCOUNT)throw new Error("Stripe account mismatch");
  }
}
export function stripeClient(){const config=stripeConfig();if(!config.apiReady)throw new Error("Stripe API not configured");return new StripeClient(config.key);}
export function verifyStripeSignature(raw:string,header:string,secret:string,now=Date.now()){
  const entries=header.split(",").map(v=>v.trim().split("="));
  const t=entries.find(([k])=>k==="t")?.[1];
  if(!t||!/^\d+$/.test(t)||Math.abs(now/1000-Number(t))>300)return false;
  const expected=createHmac("sha256",secret).update(`${t}.${raw}`).digest();
  return entries.filter(([k,v])=>k==="v1"&&/^[a-f0-9]{64}$/i.test(v||"")).some(([,v])=>timingSafeEqual(expected,Buffer.from(v,"hex")));
}
function maskEmail(email:unknown):string|null {
  if(typeof email!=="string"||!email.includes("@"))return null;
  const [name,domain]=email.split("@");
  return name.slice(0,1)+"•••@"+domain.slice(0,1)+"•••"+(domain.includes(".")?"."+domain.split(".").at(-1):"");
}
function validResourceId(id:unknown,prefix:string):id is string {return typeof id==="string"&&id.startsWith(prefix)&&/^[A-Za-z0-9_]+$/.test(id);}
export const isSessionId=(id:unknown):id is string=>validResourceId(id,"cs_");
const nowSeconds=()=>Math.floor(Date.now()/1000);
const ref=(id:string)=>encodeURIComponent(id);
const isLiveResource=(o:Obj)=>o.livemode===stripeConfig().live;
function sessionDonation(s:Obj,type:string,updated:number):Donation|null {
  if(!isDonationSession(s)||s.mode!=="payment"||!isSessionId(s.id)||!isLiveResource(s))return null;
  if(s.status!=="complete"&&s.status!=="expired")return null;
  const status=s.payment_status==="paid"?"paid":type==="checkout.session.async_payment_failed"?"failed":s.status==="expired"?"expired":"pending";
  return {id:s.id,kind:"once",amount:cents(s.amount_total),currency:String(s.currency||"usd"),status,time:cents(s.created),subscription:null,paymentIntents:[idOf(s.payment_intent)].filter((v):v is string=>!!v),donor:maskEmail(s.customer_details?.email),source:s.metadata?.source===SOURCE?"embedded":"hosted",updated,...(s.metadata?.source===SOURCE&&validSlug(s.metadata?.campaign_slug)?{campaignSlug:s.metadata.campaign_slug}:{})};
}
async function knownSubscription(id:string,api:StripeClient|null){
  if(await ledger().isSubscription(id))return true;
  if(!api)throw new Error("Stripe API required to resolve subscription");
  const sessions=await api.request<List>("/checkout/sessions",{subscription:id,limit:"10"});
  return sessions.data.some(s=>isDonationSession(s)&&isLiveResource(s));
}
function subscriptionRow(s:Obj,updated:number):Subscription|null {
  if(!validResourceId(s.id,"sub_")||!isLiveResource(s))return null;
  const line=s.items?.data?.[0];
  return {id:s.id,status:String(s.status||"unknown"),amount:cents(line?.price?.unit_amount)*Math.max(1,cents(line?.quantity)||1),currency:String(s.currency||line?.price?.currency||"usd"),cancelAtPeriodEnd:!!s.cancel_at_period_end,updated};
}
function subscriptionId(i:Obj){return idOf(i.parent?.subscription_details?.subscription)||idOf(i.subscription);}
async function invoiceDonation(i:Obj,api:StripeClient|null,updated:number,eventType=""):Promise<Donation|null>{
  const sub=subscriptionId(i);
  if(!sub||!validResourceId(i.id,"in_")||!isLiveResource(i))return null;
  if(!(await knownSubscription(sub,api)))return null;
  const paid=i.status==="paid"||i.paid===true;
  let ids=[idOf(i.payment_intent)].filter((v):v is string=>!!v);
  if(paid&&api&&ids.length===0){
    const payments=await api.request<List>("/invoice_payments",{invoice:i.id,limit:"100"});
    if(payments.has_more)throw new Error("Invoice payment pagination requires review");
    ids=payments.data.filter(p=>p.status==="paid"&&p.payment?.type==="payment_intent").map(p=>idOf(p.payment?.payment_intent)).filter((v):v is string=>!!v);
  }
  // No automatic inference of cash received from a manually marked paid invoice.
  const status=paid&&cents(i.amount_paid)>0&&ids.length>0?"paid":paid?"pending":i.status==="void"?"expired":eventType==="invoice.payment_failed"||i.status==="uncollectible"?"failed":"pending";
  return {id:i.id,kind:"monthly",amount:paid?cents(i.amount_paid):cents(i.amount_due),currency:String(i.currency||"usd"),status,time:cents(i.status_transitions?.paid_at)||cents(i.created),subscription:sub,paymentIntents:ids,donor:maskEmail(i.customer_email),source:i.parent?.subscription_details?.metadata?.source===SOURCE?"embedded":"hosted",updated};
}
async function chargeRisk(charge:Obj,updated:number):Promise<Risk|null>{
  const intent=idOf(charge?.payment_intent);
  if(!intent||!validResourceId(charge.id,"ch_")||!isLiveResource(charge))return null;
  return {id:charge.id,intent,refunded:cents(charge.amount_refunded),disputed:charge.disputed?cents(charge.amount):0,warning:false,updated};
}
async function ensurePaymentScope(intent:string,api:StripeClient|null,batch:LedgerBatch,updated:number){
  if(await ledger().hasPaymentIntent(intent))return true;
  if(!api)throw new Error("Stripe API required to resolve payment");
  const sessions=await api.request<List>("/checkout/sessions",{payment_intent:intent,limit:"10"});
  const session=sessions.data.find(s=>isDonationSession(s)&&isLiveResource(s));
  if(session){const row=sessionDonation(session,"checkout.session.completed",updated);if(row){batch.donations.push(row);return true;}}
  const ips=await api.request<List>("/invoice_payments",{"payment[type]":"payment_intent","payment[payment_intent]":intent,limit:"20"});
  for(const item of ips.data){
    const invoice=idOf(item.invoice);if(!invoice||!validResourceId(invoice,"in_"))continue;
    const row=await invoiceDonation(await api.request("/invoices/"+ref(invoice)),api,updated);
    if(row){batch.donations.push(row);if(row.paymentIntents.includes(intent))return true;}
  }
  return false;
}
export const EVENT_TYPES=[
 "checkout.session.completed","checkout.session.async_payment_succeeded","checkout.session.async_payment_failed","checkout.session.expired",
 "customer.subscription.created","customer.subscription.updated","customer.subscription.deleted",
 "invoice.paid","invoice.payment_failed","invoice.voided",
 "charge.refunded","charge.dispute.created","charge.dispute.updated","charge.dispute.closed","radar.early_fraud_warning.created",
] as const;
export async function ingestEvent(event:{id:string;type:string;created:number;data:{object:Obj}},api:StripeClient|null){
  const obj=event.data.object,updated=event.created*1000;
  const batch=emptyBatch();
  if(event.type.startsWith("checkout.session.")&&isDonationSession(obj)&&isLiveResource(obj)){
    if(obj.mode==="payment"){const row=sessionDonation(obj,event.type,updated);if(row)batch.donations.push(row);}
    if(obj.mode==="subscription"){
      const sid=idOf(obj.subscription);
      if(sid&&validResourceId(sid,"sub_")){
        // Session is the first-class ownership proof. Record subscription even if invoice arrives first.
        const subscription=api?await api.request("/subscriptions/"+ref(sid)):null;
        const row=subscription?subscriptionRow(subscription,updated):{id:sid,status:"pending",amount:cents(obj.amount_total),currency:String(obj.currency||"usd"),cancelAtPeriodEnd:false,updated};
        if(row)batch.subscriptions.push(row);
      }
    }
  } else if(event.type.startsWith("customer.subscription.")&&validResourceId(obj.id,"sub_")&&isLiveResource(obj)){
    if(obj.metadata?.source===SOURCE||await knownSubscription(obj.id,api)){
      const row=subscriptionRow(obj,updated);if(row)batch.subscriptions.push(row);
    }
  } else if(event.type.startsWith("invoice.")){
    const row=await invoiceDonation(obj,api,updated,event.type);if(row)batch.donations.push(row);
  } else if(event.type==="charge.refunded"||event.type.startsWith("charge.dispute.")||event.type==="radar.early_fraud_warning.created"){
    let intent=idOf(obj.payment_intent),charge=event.type==="charge.refunded"?obj:null;
    const chargeId=event.type==="charge.refunded"?obj.id:idOf(obj.charge);
    if(!intent&&chargeId&&api){charge=await api.request("/charges/"+ref(chargeId));intent=idOf(charge?.payment_intent);}
    if(intent&&await ensurePaymentScope(intent,api,batch,updated)){
      if(!charge&&chargeId&&api)charge=await api.request("/charges/"+ref(chargeId));
      const row=charge?await chargeRisk(charge,updated):null;
      if(row)batch.risks.push(row);
      if(event.type.startsWith("charge.dispute."))batch.risks.push({id:obj.id,intent,refunded:0,disputed:obj.status==="won"||obj.status==="warning_closed"?0:cents(obj.amount),warning:false,updated});
      if(event.type==="radar.early_fraud_warning.created")batch.risks.push({id:obj.id,intent,refunded:0,disputed:0,warning:true,updated});
    }
  }
  const probeSession=event.type==="checkout.session.expired"&&obj.metadata?.source==="fwb-webhook-diagnostic"&&obj.status==="expired"&&obj.payment_status==="unpaid"&&isLiveResource(obj)&&isSessionId(obj.id)?obj.id:undefined;
  return ledger().record(event.id,event.type,updated,batch,probeSession);
}
export async function reconcilePage(phase:"sessions"|"invoices",cursor:string|null){
  const api=stripeClient(); await api.assertAccount();
  const list=await api.request<List>(phase==="sessions"?"/checkout/sessions":"/invoices",{limit:"10",...(phase==="sessions"?{status:"complete"}:{}),...(cursor?{starting_after:cursor}:{})});
  let matched=0;
  // Small batches keep requests under Workers' subrequest limits.
  for(const obj of list.data){
    const batch=emptyBatch(),updated=Date.now();
    if(phase==="sessions"&&isDonationSession(obj)&&isLiveResource(obj)){
      if(obj.mode==="payment"){const row=sessionDonation(obj,"checkout.session.completed",updated);if(row)batch.donations.push(row);}
      if(obj.mode==="subscription"){
        const sid=idOf(obj.subscription);
        if(sid){const s=subscriptionRow(await api.request("/subscriptions/"+ref(sid)),updated);if(s)batch.subscriptions.push(s);}
      }
    }else if(phase==="invoices"&&isLiveResource(obj)){
      const row=await invoiceDonation(obj,api,updated);if(row)batch.donations.push(row);
    }
    // Fetch current refunds and dispute flags during historical reconciliation.
    for(const row of batch.donations)for(const pi of row.paymentIntents){
      const p=await api.request("/payment_intents/"+ref(pi),{"expand[]":"latest_charge"});
      const charge=p.latest_charge;
      if(charge&&typeof charge==="object"){const risk=await chargeRisk(charge,updated);if(risk)batch.risks.push(risk);}
    }
    if(batch.donations.length||batch.subscriptions.length){await ledger().record(null,"manual-sync",updated,batch);matched++;}
  }
  await ledger().syncProgress(Date.now());
  return {matched,phase:list.has_more?phase:phase==="sessions"?"invoices":"done",cursor:list.has_more?list.data.at(-1)?.id||null:null};
}
export async function createCheckout(input:{frequency:"once"|"monthly";amount:number;requestId:string;campaignSlug?:string},origin:string){
  const api=stripeClient(),config=stripeConfig();
  await api.assertAccount();
  const params:Record<string,string>={
    mode:input.frequency==="once"?"payment":"subscription",
    ui_mode:"embedded_page",return_url:origin+"/donate/complete?session_id={CHECKOUT_SESSION_ID}",
    redirect_on_completion:"always",submit_type:"donate",integration_identifier:"fwb-donations-njyqwdpr",
    "adaptive_pricing[enabled]":"false","automatic_tax[enabled]":"false",
    "metadata[source]":SOURCE,"metadata[frequency]":input.frequency,"line_items[0][quantity]":"1",
  };
  if(input.campaignSlug){
    if(input.frequency!=="once"||!validSlug(input.campaignSlug))throw new Error("Invalid campaign gift");
    params["metadata[campaign_slug]"]=input.campaignSlug;
    params["payment_intent_data[metadata][campaign_slug]"]=input.campaignSlug;
    params["payment_intent_data[description]"]="FWB Masjid fundraiser: "+input.campaignSlug;
  }
  if(input.frequency==="once"){
    params["line_items[0][price_data][currency]"]="usd";params["line_items[0][price_data][unit_amount]"]=String(input.amount);
    if(config.live)params["line_items[0][price_data][product]"]=DONATION_PRODUCT;
    else params["line_items[0][price_data][product_data][name]"]="FWB Masjid test donation";
    params["payment_intent_data[metadata][source]"]=SOURCE;
  }else{
    const amount=input.amount/100 as 25|50|100;
    if(config.live){
      const result=await api.request<List>("/payment_links/"+LINKS[amount].id+"/line_items",{limit:"2"});
      const price=result.data[0]?.price;
      if(result.data.length!==1||!price||price.unit_amount!==input.amount||price.currency!=="usd"||price.recurring?.interval!=="month"||price.recurring?.interval_count!==1)throw new Error("Monthly price mismatch");
      params["line_items[0][price]"]=price.id;
    }else{
      params["line_items[0][price_data][currency]"]="usd";params["line_items[0][price_data][unit_amount]"]=String(input.amount);
      params["line_items[0][price_data][product_data][name]"]="FWB Masjid test monthly donation";
      params["line_items[0][price_data][recurring][interval]"]="month";
    }
    params["subscription_data[metadata][source]"]=SOURCE;
  }
  const session=await api.request("/checkout/sessions",params,"POST","fwb-donation-"+input.requestId);
  if(!isSessionId(session.id)||!isLiveResource(session)||typeof session.client_secret!=="string")throw new Error("Stripe session invalid");
  return {clientSecret:session.client_secret};
}

// A production transport check with no payment details, customer or confirmation.
// The session secret/URL is never returned; the unpayable expired session is
// identified separately from giving so it cannot affect the donation ledger.
export async function runWebhookProbe(){
  const api=stripeClient(),cfg=stripeConfig();
  if(!cfg.webhookReady)throw new Error("Webhook not configured");
  await api.assertAccount();
  const params:Record<string,string>={
    mode:"payment",ui_mode:"embedded_page",
    return_url:"https://fwbmasjid.org/donate/complete?session_id={CHECKOUT_SESSION_ID}",
    redirect_on_completion:"always",submit_type:"donate",
    integration_identifier:"fwb-webhook-probe-pkjvnqym",
    "metadata[source]":"fwb-webhook-diagnostic",
    "adaptive_pricing[enabled]":"false","automatic_tax[enabled]":"false",
    "line_items[0][quantity]":"1","line_items[0][price_data][currency]":"usd",
    "line_items[0][price_data][unit_amount]":"100",
    expires_at:String(nowSeconds()+31*60)
  };
  if(cfg.live)params["line_items[0][price_data][product]"]=DONATION_PRODUCT;
  else params["line_items[0][price_data][product_data][name]"]="FWB diagnostic (never payable)";
  const session=await api.request("/checkout/sessions",params,"POST","fwb-probe-"+crypto.randomUUID());
  if(!isSessionId(session.id)||!isLiveResource(session)||session.status!=="open"||session.payment_status!=="unpaid")throw new Error("Unexpected diagnostic session");
  await ledger().registerProbe(session.id,Date.now());
  const expired=await api.request("/checkout/sessions/"+ref(session.id)+"/expire",{},"POST","fwb-expire-"+session.id);
  if(expired.status!=="expired"||expired.payment_status!=="unpaid")throw new Error("Diagnostic session not expired");
  return {session:session.id,expired:true};
}
