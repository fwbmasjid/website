"use client";
import { useEffect } from "react";
import { reportDirectDonation } from "@/lib/direct-google-tag";

// The server renders this only after verifying a completed live Stripe donation.
export default function DonationConversion({reference,value,currency}:{reference:string;value:number;currency:string}){
  useEffect(()=>{
    const report=()=>reportDirectDonation(reference,value,currency);
    document.addEventListener("zarazConsentAPIReady",report);
    document.addEventListener("zarazConsentChoicesUpdated",report);
    report();
    return ()=>{
      document.removeEventListener("zarazConsentAPIReady",report);
      document.removeEventListener("zarazConsentChoicesUpdated",report);
    };
  },[reference,value,currency]);
  return null;
}
