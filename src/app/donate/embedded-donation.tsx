"use client";
import { useRef, useState, useEffect } from "react";
import { loadStripe, type StripeEmbeddedCheckout } from "@stripe/stripe-js";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
type Gift={amount:number;url:string};
export default function EmbeddedDonation({publishableKey,oneTime,monthly,campaignSlug}:{publishableKey:string;oneTime?:string;monthly:Gift[];campaignSlug?:string}){
  const [frequency,setFrequency]=useState<"once"|"monthly">(oneTime||campaignSlug?"once":"monthly");
  const [amount,setAmount]=useState(oneTime||campaignSlug?"50":String(monthly[0]?.amount||25));
  const [loading,setLoading]=useState(false),[mounted,setMounted]=useState(false),[error,setError]=useState("");
  const checkout=useRef<StripeEmbeddedCheckout|null>(null),target=useRef<HTMLDivElement>(null);
  useEffect(()=>()=>{checkout.current?.destroy();checkout.current=null;},[]);
  const numeric=Number(amount);
  const valid=/^\d+(\.\d{1,2})?$/.test(amount)&&numeric>=1&&numeric<=100000&&(frequency==="once"||monthly.some(m=>m.amount===numeric));
  const fallback=campaignSlug?undefined:frequency==="once"?oneTime:monthly.find(m=>m.amount===numeric)?.url;
  const selectFrequency=(next:"once"|"monthly")=>{setFrequency(next);setAmount(next==="once"?"50":String(monthly.find(m=>m.amount===50)?.amount||monthly[0]?.amount||25));setError("");};
  async function start(){
    if(!valid||loading||mounted||(!fallback&&!campaignSlug))return;
    setLoading(true);setError("");
    const requestId=crypto.randomUUID();
    try{
      const stripe=await loadStripe(publishableKey);
      if(!stripe)throw new Error("Stripe could not load.");
      if(typeof stripe.createEmbeddedCheckoutPage!=="function")throw new Error("Stripe checkout could not load.");
      // Keep the single request promise so repeated Stripe initialization cannot
      // create a second Session for the same donation attempt.
      let pending:Promise<string>|null=null;
      const instance=await stripe.createEmbeddedCheckoutPage({
        fetchClientSecret:()=>pending??=(async()=>{
          const res=await fetch("/api/donations/session",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({frequency,amount:Math.round(numeric*100),requestId,...(campaignSlug?{campaignSlug}:{})}),cache:"no-store"});
          const data=await res.json();
          if(!res.ok||typeof data.clientSecret!=="string")throw new Error(data.error||"Could not prepare checkout.");
          return data.clientSecret;
        })()
      });
      if(!target.current){instance.destroy();throw new Error("Checkout is unavailable.");}
      checkout.current=instance;instance.mount(target.current);setMounted(true);
    }catch(e){setError(e instanceof Error?e.message:"Could not load checkout.");checkout.current?.destroy();checkout.current=null;}
    finally{setLoading(false);}
  }
  function back(){checkout.current?.destroy();checkout.current=null;setMounted(false);setError("");}
  return <div>
    {!mounted&&<form onSubmit={e=>{e.preventDefault();void start();}}>
      {!!oneTime&&monthly.length>0&&<div className="frequency" aria-label="Donation frequency"><button type="button" disabled={loading} className={frequency==="once"?"selected":""} aria-pressed={frequency==="once"} onClick={()=>selectFrequency("once")}>One-time</button><button type="button" disabled={loading} className={frequency==="monthly"?"selected":""} aria-pressed={frequency==="monthly"} onClick={()=>selectFrequency("monthly")}>Monthly</button></div>}
      <div className="amount-grid">{(frequency==="once"?[25,50,100,250,500,1000]:monthly.map(m=>m.amount)).map(a=><button type="button" disabled={loading} className={numeric===a?"selected":""} aria-pressed={numeric===a} key={a} onClick={()=>setAmount(String(a))}>${a}{frequency==="monthly"&&<small> / mo</small>}</button>)}</div>
      {frequency==="once"&&<><label className="form-label" htmlFor="give-amount">Custom amount (USD)</label><div className="amount-field"><span>$</span><input disabled={loading} id="give-amount" inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)} aria-label="Donation amount"/><span>USD</span></div></>}
      {frequency==="monthly"&&<p className="small">Your selected donation will recur automatically each month. Contact the masjid to change or cancel.</p>}
      <button disabled={loading||!valid||(!fallback&&!campaignSlug)} className="fwb-button solid full" type="submit">{loading?"Preparing secure checkout…":`Continue with $${valid?numeric.toLocaleString("en-US",{maximumFractionDigits:2}):"—"}${frequency==="monthly"?"/month":""}`}<ArrowRight size={18}/></button>
      <p className="wallet-note">Apple Pay and Google Pay appear in checkout on eligible devices. Card and other available methods are also supported.</p>
    </form>}
    {mounted&&<button className="quiet-link" type="button" onClick={back}><ArrowLeft size={14} aria-hidden="true" style={{display:"inline"}}/> Back to donation options</button>}
    <div ref={target} className={mounted||loading?"embedded-checkout":"embedded-checkout hidden-checkout"} aria-live="polite"/>
    {error&&<p role="alert" className="preview-notice">{error}</p>}
    {fallback&&!mounted&&<p className="small hosted-fallback"><a href={fallback} className="quiet-link">Use Stripe’s hosted checkout instead</a></p>}
    <p className="small secure-note"><ShieldCheck size={18}/> Your payment details go directly to Stripe, not to the masjid website.</p>
  </div>;
}
