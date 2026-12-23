"use client";
import { useEffect } from "react";

// First-party event only: no external analytics script, account identifiers,
// donor details or campaign name are sent. A consent-aware tag integration can
// subscribe after the organization has configured its Google Ads conversion.
export default function DonationConversion({reference,value,currency}:{reference:string;value:number;currency:string}){
  useEffect(()=>{
    window.dispatchEvent(new CustomEvent("fwb:donation-confirmed",{detail:{transaction_id:reference,value,currency}}));
  },[reference,value,currency]);
  return null;
}
