"use client";
import { useState } from "react";
import { Heart, ShieldCheck, ArrowRight } from "lucide-react";
export default function DonateClient({oneTime, monthly}:{oneTime?: string;monthly?:string}) {
  const [frequency,setFrequency] = useState<"once"|"monthly">("once");
  const [amount,setAmount] = useState("50");
  const [preview,setPreview] = useState(false);
  const link = frequency === "once" ? oneTime : monthly;
  const numeric = Number(amount);
  const valid = Number.isFinite(numeric) && numeric >= 1 && numeric <= 100000 && /^\d+(\.\d{1,2})?$/.test(amount);
  return <div className="donation-form">
    <div className="donation-title"><Heart size={25}/><h2>{link ? "Make a donation":"Donation form preview"}</h2></div>
    {!link && <div role="status" className="preview-notice">Preview only — Stripe checkout is not connected. No payment will be charged.</div>}
    <div className="frequency" aria-label="Donation frequency">{(["once","monthly"] as const).map(f=><button type="button" aria-pressed={frequency===f} className={frequency===f?"selected":""} key={f} onClick={()=>{setFrequency(f);setPreview(false)}}>{f==="once"?"One-time":"Monthly"}</button>)}</div>
    {link ? <div><p>Choose your donation amount securely on Stripe's hosted checkout.</p><a className="fwb-button solid full" href={link}>Continue to Stripe <ArrowRight size={18}/></a></div> : <form onSubmit={e=>{e.preventDefault(); if(valid)setPreview(true)}}>
      <label className="form-label" htmlFor="donationAmount">Donation amount (USD)</label>
      <div className="amount-grid">{["25","50","100","250","500","1000"].map(a=><button type="button" aria-pressed={amount===a} className={amount===a?"selected":""} key={a} onClick={()=>{setAmount(a);setPreview(false)}}>${a}</button>)}</div>
      <div className="amount-field"><span>$</span><input id="donationAmount" type="text" inputMode="decimal" autoComplete="off" value={amount} onChange={e=>{setAmount(e.target.value);setPreview(false)}} required aria-describedby="amountHelp"/><span>USD</span></div>
      <p className="small" id="amountHelp">Choose an amount between $1 and $100,000.</p>
      <button className="fwb-button solid full" type="submit" disabled={!valid}>Preview {valid ? new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(numeric):"donation"}{frequency==="monthly"?" / month":""} <ArrowRight size={18}/></button>
      {preview && <p role="status" className="preview-notice">Preview confirmed. No money was collected, no transaction was created and no recurring payment was started. Use the current donation portal to give today.</p>}
    </form>}
    <p className="small secure-note"><ShieldCheck size={17}/> FWB Masjid never requests card details in this form.</p>
    {!link && <a href="#current-donation" className="current-link">Go to the available donation portal ↓</a>}
  </div>;
}
