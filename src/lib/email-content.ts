// Pure validation and email payload creation. No credentials or network access.
export const STAFF_EMAIL = "info@fwbmasjid.org";
export const FROM_EMAIL = "FWB Masjid <notifications@fwbmasjid.org>";

export function validEmail(value: unknown): value is string {
  return typeof value === "string" && value.length <= 254 &&
    /^[A-Z0-9.!#$%&'*+/=?^_{|}~-]+@[A-Z0-9](?:[A-Z0-9.-]*[A-Z0-9])?\.[A-Z]{2,63}$/i.test(value) &&
    !value.includes("..");
}
export function staffEmail(value: unknown) {
  return validEmail(value) && value.toLowerCase().endsWith("@fwbmasjid.org") ? value : STAFF_EMAIL;
}
export function validRequestId(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
export type Message = {
  to:string; subject:string; text:string; replyTo?:string;
  category:"contact"|"donation"|"ramadan";
};
const escapeHtml = (s:string) => s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c] ?? c));
export function emailPayload(message:Message) {
  const body = escapeHtml(message.text).replace(/\n/g,"<br>");
  return {
    from:FROM_EMAIL,to:[message.to],subject:message.subject,text:message.text,
    html:'<!doctype html><html lang="en"><body style="margin:0;background:#f6f5ef;color:#173f35;font-family:Arial,sans-serif"><div style="max-width:580px;margin:24px auto;padding:28px;background:#fff;border:1px solid #dedfd5"><div style="font-size:13px;letter-spacing:1px;font-weight:bold;color:#206657">ISLAMIC DA’AWA CENTER OF FORT WALTON BEACH</div><h1 style="font-size:24px;line-height:1.3;margin:20px 0">'+escapeHtml(message.subject)+'</h1><div style="font-size:16px;line-height:1.65;overflow-wrap:anywhere">'+body+'</div><p style="margin-top:30px;border-top:1px solid #dedfd5;padding-top:16px;color:#52655c;font-size:13px">300 South Ave, Fort Walton Beach, FL<br><a href="https://fwbmasjid.org" style="color:#206657">fwbmasjid.org</a></p></div></body></html>',
    ...(message.replyTo ? {reply_to:message.replyTo} : {}),
    tags:[{name:"category",value:message.category}],
  };
}
export type ContactInput={id:string;name:string;email:string;message:string};
export function parseContact(value:unknown):ContactInput|null {
  if(!value||typeof value!=="object")return null;
  const b=value as Record<string,unknown>;
  const name=typeof b.name==="string"?b.name.trim():"";
  const email=typeof b.email==="string"?b.email.trim():"";
  const message=typeof b.message==="string"?b.message.trim():"";
  if(!validRequestId(b.id)||!name||name.length>100||/[\r\n\u0000-\u001f]/.test(name)||
     !validEmail(email)||message.length<3||message.length>4000||message.includes("\u0000")||
     (b.website!==undefined&&b.website!==""))return null;
  return {id:b.id,name,email,message};
}
export function contactMessage(input:ContactInput,to:string):Message {
  return {to,replyTo:input.email,category:"contact",subject:"New website inquiry",
    text:"A visitor submitted an inquiry through the masjid website.\n\nName: "+input.name+"\nEmail: "+input.email+"\n\n"+input.message+"\n\nReply directly to this email to respond."};
}
export function reservationMessage(dates:string[],spots:number,to:string):Message {
  return {to,category:"ramadan",subject:"New iftar reservation",
    text:"A new iftar reservation was confirmed.\n\nDates: "+[...dates].sort().join(", ")+"\nSpots per evening: "+spots+"\n\nReview the booking and contact details in the private Ramadan admin dashboard:\nhttps://fwbmasjid.org/admin?tab=ramadan"};
}
export function donationMessage(to:string,amount:number,currency:string,kind:"once"|"monthly",replyTo:string):Message|null {
  if(!validEmail(to)||!Number.isSafeInteger(amount)||amount<=0||currency.toLowerCase()!=="usd")return null;
  return {to,replyTo,category:"donation",subject:kind==="monthly"?"Thank you for your monthly donation":"Thank you for your donation",
    text:"Assalamu alaikum,\n\nJazakum Allahu khayran for your "+(kind==="monthly"?"monthly ":"")+"gift of "+new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(amount/100)+" to the Islamic Da’awa Center of Fort Walton Beach.\n\nYour generosity supports worship, education, and community services. May Allah reward you and your family.\n\nThis is a thank-you acknowledgment, not an official tax receipt. Any payment receipt is provided separately by our payment processor. If you have questions, please reply to this email.\n\nFWB Masjid"};
}
