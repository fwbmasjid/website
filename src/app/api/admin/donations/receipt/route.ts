import { NextRequest } from "next/server";
import { getAdminUser } from "@/lib/auth";
import { emailPayload,sampleDonationMessage } from "@/lib/email-content";
import { rateLimit } from "@/lib/rate-limit";
import { sendTransactionalEmail,transactionalEmailReady } from "@/lib/transactional-email";

export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
const json=(value:unknown,status=200)=>Response.json(value,{status,headers});
export async function GET(req:NextRequest){
  if(!getAdminUser(req))return json({error:"Unauthorized."},401);
  const kind=req.nextUrl.searchParams.get("kind");
  if(kind!=="once"&&kind!=="monthly")return json({error:"Choose a receipt type."},400);
  const sample=emailPayload(sampleDonationMessage(kind));
  return new Response(sample.html,{headers:{...headers,"Content-Type":"text/html; charset=utf-8","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"}});
}
export async function POST(req:NextRequest){
  if(!getAdminUser(req))return json({error:"Unauthorized."},401);
  if(req.headers.get("origin")!==req.nextUrl.origin)return json({error:"Invalid origin."},403);
  if(!transactionalEmailReady())return json({error:"Resend is not configured."},503);
  const body=await req.json().catch(()=>null);
  if(body?.action!=="test-receipts")return json({error:"Invalid request."},400);
  const limit=await rateLimit("resend-receipt-test",1,60);
  if(!limit.ok)return json({error:"Please wait one minute before testing again."},429);
  // Only Resend's designated simulation address is used; no donor or admin
  // address is accepted from the client and nothing is written to donations.
  const batch=crypto.randomUUID();
  const kinds=["once","monthly"] as const;
  const accepted:string[]=[];
  for(const kind of kinds){
    try{
      await sendTransactionalEmail(sampleDonationMessage(kind),"receipt-test/"+batch+"/"+kind);
      accepted.push(kind);
    }catch{
      return json({error:"Resend did not accept every sample. Check the Resend dashboard.",accepted},502);
    }
  }
  return json({accepted});
}
