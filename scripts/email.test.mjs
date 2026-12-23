import {test} from "node:test";
import assert from "node:assert/strict";
import {parseContact,contactMessage,emailPayload,donationMessage,reservationMessage,staffEmail,sampleDonationMessage} from "../src/lib/email-content.ts";
const input={id:"f84dbd87-2a9b-4ad3-98fe-718390f9e3c3",name:"A <B>",email:"visitor@example.org",message:"<script>alert(1)</script>"};
test("contact validates and escapes content, with visitor as reply-to only",()=>{
  const parsed=parseContact(input);assert.ok(parsed);
  const payload=emailPayload(contactMessage(parsed,"info@fwbmasjid.org"));
  assert.deepEqual(payload.to,["info@fwbmasjid.org"]);
  assert.equal(payload.reply_to,input.email);
  assert.equal(payload.from,"FWB Masjid <notifications@fwbmasjid.org>");
  assert.ok(!payload.html.includes("<script>"));assert.ok(payload.html.includes("&lt;script&gt;"));
  assert.ok(payload.text.includes(input.message));
});
test("contact rejects bad addresses, header injection, oversized submissions and honeypot",()=>{
  for(const bad of [{email:"a@example.org\nbcc: evil@example.org"},{name:"a\nb"},{message:"a".repeat(4001)},{website:"spam"},{id:"invalid"}])
    assert.equal(parseContact({...input,...bad}),null);
  assert.equal(staffEmail("outside@example.org"),"info@fwbmasjid.org");
  assert.equal(staffEmail("admin@fwbmasjid.org"),"admin@fwbmasjid.org");
});
const receipt={paidAt:1797609600,reference:"FWB-AbcdEfGh012345",name:"A <B> & Family"};
test("one-time donation receipt confirms a verified gift with HTML and plain-text details",()=>{
  const one=donationMessage("donor@example.org",2525,"usd","once","info@fwbmasjid.org",receipt);
  assert.ok(one);const payload=emailPayload(one);
  assert.equal(payload.subject,"Donation receipt — $25.25 | FWB Masjid");
  assert.deepEqual(payload.to,["donor@example.org"]);
  assert.equal(payload.reply_to,"info@fwbmasjid.org");
  for(const detail of ["$25.25","General donation","One-time","FWB-AbcdEfGh012345","not an official tax receipt","Payment date"]){
    assert.ok(payload.text.includes(detail),detail+" missing from plain text");
    assert.ok(payload.html.includes(detail),detail+" missing from HTML");
  }
  assert.ok(payload.html.includes("A &lt;B&gt; &amp; Family"));
  assert.ok(!payload.html.includes("A <B>"));
  assert.ok(!payload.html.includes("SAMPLE RECEIPT"));
  assert.ok(!payload.html.includes("<script"));
  assert.ok(payload.html.includes("December 18, 2026"));
});
test("monthly receipt distinguishes each paid installment without claiming future payment",()=>{
  const monthly=donationMessage("donor@example.org",5000,"USD","monthly","info@fwbmasjid.org",{...receipt,name:null});
  assert.ok(monthly);const payload=emailPayload(monthly);
  assert.equal(payload.subject,"Monthly donation receipt — $50.00 | FWB Masjid");
  assert.ok(payload.html.includes("Monthly (recurring)"));
  assert.ok(payload.text.includes("not future scheduled payments"));
  assert.ok(payload.html.includes("not future scheduled payments"));
  assert.ok(!payload.html.includes("null"));
});
test("receipt rejects invalid or unconfirmed payment details and header injection",()=>{
  for(const args of [
    ["invalid",100,"usd","once","info@fwbmasjid.org",receipt],
    ["donor@example.org",0,"usd","monthly","info@fwbmasjid.org",receipt],
    ["donor@example.org",100,"eur","once","info@fwbmasjid.org",receipt],
    ["donor@example.org",100,"usd","once","bad",receipt],
    ["donor@example.org",100,"usd","once","info@fwbmasjid.org",{...receipt,paidAt:0}],
    ["donor@example.org",100,"usd","once","info@fwbmasjid.org",{...receipt,reference:"https://evil.test"}],
  ])assert.equal(donationMessage(...args),null);
});
test("Resend tests only use the simulated recipient and conspicuously marked sample receipts",()=>{
  for(const kind of ["once","monthly"]){
    const m=sampleDonationMessage(kind),payload=emailPayload(m);
    assert.deepEqual(payload.to,["delivered@resend.dev"]);
    assert.equal(payload.tags[0].value,"donation-test");
    assert.ok(payload.subject.startsWith("[SAMPLE]"));
    assert.ok(payload.html.includes("SAMPLE RECEIPT — No payment was collected"));
    assert.ok(payload.text.includes("SAMPLE RECEIPT — no payment was collected"));
  }
});
test("reservation alert contains dates and count but no guest personal data",()=>{
  const m=reservationMessage(["2027-02-20","2027-02-19"],2,"info@fwbmasjid.org");
  assert.ok(m.text.includes("2027-02-19, 2027-02-20"));assert.ok(m.text.includes("Spots per evening: 2"));
  assert.ok(m.text.includes("/admin?tab=ramadan"));
});

test("designated donation receipt never labels a campaign gift as general",()=>{
 const gift=donationMessage("donor@example.org",12500,"usd","once","info@fwbmasjid.org",{...receipt,campaignSlug:"roof-replacement"});
 for(const body of [gift.text,gift.html]){assert.ok(body.includes("Fundraiser: roof-replacement"));assert.ok(!body.includes("General donation"));}
});
