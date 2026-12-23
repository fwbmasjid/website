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
  category:"contact"|"donation"|"ramadan"|"donation-test";
  html?:string;
};
const escapeHtml = (s:string) => s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c] ?? c));
export function emailPayload(message:Message) {
  const body = escapeHtml(message.text).replace(/\n/g,"<br>");
  return {
    from:FROM_EMAIL,to:[message.to],subject:message.subject,text:message.text,
    html:message.html||'<!doctype html><html lang="en"><body style="margin:0;background:#f0f5f8;color:#17384f;font-family:Arial,sans-serif"><div style="max-width:580px;margin:24px auto;padding:28px;background:#fff;border:1px solid #d2dfe6"><div style="font-size:13px;letter-spacing:1px;font-weight:bold;color:#087849">ISLAMIC DA’AWA CENTER OF FORT WALTON BEACH</div><h1 style="font-size:24px;line-height:1.3;margin:20px 0">'+escapeHtml(message.subject)+'</h1><div style="font-size:16px;line-height:1.65;overflow-wrap:anywhere">'+body+'</div><p style="margin-top:30px;border-top:1px solid #d2dfe6;padding-top:16px;color:#526776;font-size:13px">300 South Ave, Fort Walton Beach, FL<br><a href="https://fwbmasjid.org" style="color:#087849">fwbmasjid.org</a></p></div></body></html>',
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
export type DonationReceipt = {
  campaignSlug?:string;
  paidAt:number; // Unix seconds from the verified Stripe payment event.
  reference:string;
  name?:unknown;
  sample?:boolean;
};
const receiptName=(value:unknown)=>typeof value==="string"
  ?value.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g," ").replace(/\s+/g," ").trim().slice(0,100)
  :"";

export function donationMessage(to:string,amount:number,currency:string,kind:"once"|"monthly",replyTo:string,receipt:DonationReceipt):Message|null {
  if(!validEmail(to)||!validEmail(replyTo)||!Number.isSafeInteger(amount)||amount<=0||currency.toLowerCase()!=="usd"||
     (kind!=="once"&&kind!=="monthly")||!receipt||!Number.isSafeInteger(receipt.paidAt)||receipt.paidAt<=0||receipt.paidAt>253402300799||
     !/^FWB-[A-Za-z0-9_-]{6,28}$/.test(receipt.reference))return null;
  const monthly=kind==="monthly";
  const money=new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(amount/100);
  const paidDate=new Intl.DateTimeFormat("en-US",{dateStyle:"long",timeZone:"America/Chicago"}).format(new Date(receipt.paidAt*1000));
  const name=receiptName(receipt.name), greeting="Assalamu alaikum"+(name?", "+name:"")+".";
  const subject=(receipt.sample?"[SAMPLE] ":"")+(monthly?"Monthly donation receipt":"Donation receipt")+" — "+money+" | FWB Masjid";
  const frequency=monthly?"Monthly (recurring)":"One-time";
  const designation=receipt.campaignSlug&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(receipt.campaignSlug)&&receipt.campaignSlug.length<=80?"Fundraiser: "+receipt.campaignSlug:"General donation";
  const gratitude=designation!=="General donation"?"Your generosity helps support this designated Masjid project.":monthly
    ?"Your ongoing commitment helps keep the masjid a welcoming place of worship, learning and service throughout the year."
    :"Your generosity helps sustain daily prayers, Islamic education and service to our community.";
  const monthlyNote=monthly?"This acknowledges the monthly payment shown above, not future scheduled payments. To ask about your recurring gift, reply to this email.":"";
  const notice="This acknowledges your confirmed payment and is not an official tax receipt. Stripe may provide a separate payment receipt.";
  const sampleNotice=receipt.sample?"SAMPLE RECEIPT — no payment was collected.\n\n":"";
  const text=sampleNotice+"ISLAMIC DA’AWA CENTER OF FORT WALTON BEACH\n\n"+greeting+"\n\nJazakum Allahu khayran. Thank you for your "+(monthly?"monthly ":"")+"donation to FWB Masjid. "+gratitude+"\n\nPAYMENT RECEIVED\nAmount: "+money+" USD\nDonation type: "+frequency+"\nDesignation: "+designation+"\nPayment date: "+paidDate+" (Central Time)\nReference: "+receipt.reference+"\n\nMay Allah accept your giving, bless your family and reward you abundantly.\n\n"+(monthlyNote?monthlyNote+"\n\n":"")+"Questions? Reply to this email or contact "+replyTo+".\n\n"+notice+"\n\nFWB Masjid | Islamic Da’awa Center of Fort Walton Beach\n300 South Ave, Fort Walton Beach, FL 32547\nhttps://fwbmasjid.org";
  const e=escapeHtml;
  const row=(label:string,value:string,last=false)=>`<tr><td valign="top" style="padding:12px 0;${last?"":"border-bottom:1px solid #e4f3ed;"}font-size:13px;line-height:20px;color:#526776;">${e(label)}</td><td align="right" valign="top" style="padding:12px 0 12px 12px;${last?"":"border-bottom:1px solid #e4f3ed;"}font-size:14px;line-height:20px;font-weight:bold;color:#285676;overflow-wrap:anywhere;word-break:break-word;">${e(value)}</td></tr>`;
  const html=`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${e(subject)}</title>
<style>
@media only screen and (max-width:600px){ .outer-pad{padding:12px 8px!important}.inner-pad{padding:24px 20px!important}.header-pad{padding:24px 20px!important}.receipt-title{font-size:32px!important;line-height:36px!important}.receipt-amount{font-size:42px!important;line-height:46px!important}.detail-pad{padding:18px 16px!important} }
</style></head>
<body style="margin:0;padding:0;background-color:#f0f5f8;color:#192b3a;font-family:Arial,Helvetica,sans-serif;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
<div style="display:none!important;max-height:0;max-width:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:#f0f5f8;">${e(receipt.sample?"Sample receipt — no payment collected.":money+" received. May Allah accept your "+(monthly?"monthly support":"generosity")+".")}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#f0f5f8" style="width:100%;background-color:#f0f5f8;"><tr><td class="outer-pad" align="center" style="padding:32px 16px;">
<!--[if mso]><table role="presentation" width="600" align="center"><tr><td><![endif]-->
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#ffffff" style="width:100%;max-width:600px;background-color:#ffffff;border:1px solid #d2dfe6;">
<tr><td height="4" bgcolor="#08aa65" style="height:4px;line-height:4px;font-size:1px;">&nbsp;</td></tr>
<tr><td class="header-pad" bgcolor="#17384f" style="padding:26px 34px;background-color:#17384f;color:#ffffff;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr><td valign="middle">
<div style="color:#ffffff;font-family:Georgia,'Times New Roman',serif;font-size:25px;line-height:31px;font-weight:bold;">FWB Masjid</div>
<div style="font-size:12px;line-height:18px;color:#d7e8f0;">Islamic Da’awa Center of Fort Walton Beach</div>
</td><td align="right" valign="middle" width="55" style="padding-left:8px;color:#a7eac9;font-size:22px;line-height:28px;font-family:Georgia,'Times New Roman',serif;">&#10022;</td></tr></table>
</td></tr>
${receipt.sample?'<tr><td style="background:#fff0cf;color:#6e4616;padding:12px 20px;font-size:13px;line-height:19px;text-align:center;font-weight:bold;">SAMPLE RECEIPT — No payment was collected</td></tr>':""}
<tr><td class="inner-pad" style="padding:34px 34px 0;">
<p style="margin:0 0 9px;font-size:12px;line-height:18px;font-weight:bold;color:#607685;letter-spacing:1.5px;text-transform:uppercase;">${monthly?"Monthly giving":"Donation receipt"}</p>
<h1 class="receipt-title" style="margin:0;color:#17384f;font-family:Georgia,'Times New Roman',serif;font-size:38px;line-height:43px;letter-spacing:-0.6px;font-weight:normal;">${monthly?"Thank you for your continued support.":"Thank you for your generosity."}</h1>
<p style="margin:23px 0 9px;font-size:16px;line-height:24px;font-weight:bold;color:#285676;">${e(greeting)}</p>
<p style="margin:0;font-size:15px;line-height:25px;color:#354e60;">Jazakum Allahu khayran for your ${monthly?"monthly ":""}gift to FWB Masjid. ${e(gratitude)}</p>
</td></tr>
<tr><td class="inner-pad" style="padding:26px 34px 0;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#f1f8f6" style="background:#f1f8f6;border:1px solid #d6e4eb;">
<tr><td class="detail-pad" style="padding:22px 24px 14px;border-top:3px solid #17384f;">
<div style="font-size:12px;font-weight:bold;color:#087849;letter-spacing:1.15px;text-transform:uppercase;line-height:18px;">&#10003;&nbsp; Payment received</div>
<div style="padding:6px 0 0;font-family:Georgia,'Times New Roman',serif;color:#17384f;font-size:50px;line-height:56px;font-weight:normal;" class="receipt-amount">${e(money)} <span style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:20px;letter-spacing:0;font-weight:bold;color:#526776;">USD</span></div>
<div style="padding-top:4px;font-size:13px;line-height:20px;color:#526776;">${monthly?"Thank you for this monthly contribution.":"Your one-time gift has been confirmed."}</div>
</td></tr>
<tr><td class="detail-pad" style="padding:0 24px 12px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;border-top:1px solid #d6e4eb;">
${row("Donation type",frequency)}${row("Designation",designation)}${row("Payment date",paidDate+" (CT)")}${row("Reference",receipt.reference,true)}
</table></td></tr></table>
</td></tr>
<tr><td class="inner-pad" style="padding:26px 34px 0;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#f5faf8" style="border-left:3px solid #08aa65;background-color:#f5faf8;"><tr><td align="center" style="padding:23px 20px;">
<div lang="ar" dir="rtl" style="font-family:Arial,Tahoma,sans-serif;font-size:23px;line-height:34px;color:#17384f;">جَزَاكُمُ اللَّهُ خَيْرًا</div>
<p style="font-family:Georgia,'Times New Roman',serif;margin:10px 0 0;font-size:17px;line-height:25px;color:#17384f;font-style:italic;">May Allah accept your giving, bless your family and reward you abundantly.</p>
</td></tr></table>
${monthly?`<p style="margin:20px 0 0;font-size:13px;line-height:21px;color:#526776;">${e(monthlyNote)}</p>`:""}
<p style="margin:22px 0 0;font-size:14px;line-height:23px;color:#354e60;">Questions about your donation? Reply to this email or write to <a href="mailto:${e(replyTo)}" style="color:#087849;text-decoration:underline;font-weight:bold;">${e(replyTo)}</a>.</p>
<p style="margin:21px 0 0;padding-top:15px;border-top:1px solid #d6e4eb;font-size:12px;line-height:20px;color:#607685;">${e(notice)}</p>
</td></tr>
<tr><td class="inner-pad" style="padding:25px 34px 30px;color:#17384f;">
<p style="margin:0;font-size:14px;line-height:22px;">With gratitude,<br><strong>FWB Masjid</strong></p>
</td></tr>
<tr><td class="header-pad" bgcolor="#17384f" style="background-color:#17384f;padding:22px 34px;color:#d7e8f0;">
<p style="margin:0 0 4px;font-size:13px;line-height:20px;font-weight:bold;color:#ffffff;">Islamic Da’awa Center of Fort Walton Beach</p>
<p style="margin:0 0 9px;font-size:12px;line-height:19px;color:#d7e8f0;">300 South Ave, Fort Walton Beach, FL 32547</p>
<a href="https://fwbmasjid.org/" style="font-size:12px;line-height:19px;color:#a7eac9;text-decoration:underline;">fwbmasjid.org</a>
</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table></body></html>`;
  return {to,replyTo,category:receipt.sample?"donation-test":"donation",subject,text,html};
}

export function sampleDonationMessage(kind:"once"|"monthly"):Message {
  const message=donationMessage("delivered@resend.dev",kind==="monthly"?2500:12500,"usd",kind,STAFF_EMAIL,{
    paidAt:1797609600,reference:"FWB-SAMPLE-000001",name:"Sample Donor",sample:true,
  });
  if(!message)throw new Error("Receipt sample unavailable");
  return message;
}
