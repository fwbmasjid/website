import { NextRequest } from "next/server";
import { contactMessage,parseContact,staffEmail } from "@/lib/email-content";
import { rateLimit } from "@/lib/rate-limit";
import { store } from "@/lib/store";
import { sendTransactionalEmail,transactionalEmailReady } from "@/lib/transactional-email";

export const dynamic="force-dynamic";
const response=(data:unknown,status=200,extra:Record<string,string>={})=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store",...extra}});
const origins=["https://fwbmasjid.org","https://www.fwbmasjid.org"];
export async function POST(req:NextRequest){
  if(!origins.includes(req.headers.get("origin")||""))return response({error:"Invalid contact origin."},403);
  if(!req.headers.get("content-type")?.includes("application/json"))return response({error:"Invalid submitted data."},415);
  if(Number(req.headers.get("content-length")||0)>24000)return response({error:"Message is too long."},413);
  const raw=await req.text();
  if(raw.length>24000)return response({error:"Message is too long."},413);
  let body:unknown;
  try{body=JSON.parse(raw);}catch{return response({error:"Invalid submitted data."},400);}
  const input=parseContact(body);
  if(!input)return response({error:"Enter a valid name, email address and message."},400);
  if(!transactionalEmailReady())return response({error:"Messaging is temporarily unavailable. Please email the masjid directly."},503);
  try{
    const ip=req.headers.get("cf-connecting-ip")||"unknown";
    const local=await rateLimit("contact:ip:"+ip,5,3600);
    if(!local.ok)return response({error:"Too many messages. Please try again later."},429,{"Retry-After":String(local.retryAfter)});
    const daily=await rateLimit("contact:daily",50,86400);
    if(!daily.ok)return response({error:"Messaging is busy. Please email the masjid directly."},429,{"Retry-After":String(daily.retryAfter)});
    const settings=await store.getSettings(true);
    await sendTransactionalEmail(contactMessage(input,staffEmail(settings.email)),"contact/"+input.id);
    return response({success:true},201);
  }catch{
    console.warn("[contact] delivery unavailable");
    return response({error:"We couldn't deliver your message. Please retry or email the masjid directly."},503);
  }
}
