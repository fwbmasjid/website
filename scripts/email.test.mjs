import {test} from "node:test";
import assert from "node:assert/strict";
import {parseContact,contactMessage,emailPayload,donationMessage,reservationMessage,staffEmail} from "../src/lib/email-content.ts";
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
test("donation acknowledges confirmed dollar amount without claiming tax receipt",()=>{
  const one=donationMessage("donor@example.org",2525,"usd","once","info@fwbmasjid.org");
  assert.ok(one);assert.ok(one.text.includes("$25.25"));assert.ok(one.text.includes("not an official tax receipt"));
  assert.equal(donationMessage("invalid",100,"usd","once","info@fwbmasjid.org"),null);
  assert.equal(donationMessage("donor@example.org",0,"usd","monthly","info@fwbmasjid.org"),null);
});
test("reservation alert contains dates and count but no guest personal data",()=>{
  const m=reservationMessage(["2027-02-20","2027-02-19"],2,"info@fwbmasjid.org");
  assert.ok(m.text.includes("2027-02-19, 2027-02-20"));assert.ok(m.text.includes("Spots per evening: 2"));
  assert.ok(m.text.includes("/admin?tab=ramadan"));
});
