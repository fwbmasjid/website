/** Only run against isolated local Worker with STRIPE_MODE=test and
 * STRIPE_WEBHOOK_SECRET=whsec_local_qa_only plus test admin credentials.
 * Never point this script at production or use a real Stripe key.
 */
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
const base="http://127.0.0.1:8792",secret="whsec_local_qa_only";
const request=(path,init={})=>fetch(base+path,init);
const post=(path,body,headers={})=>request(path,{method:"POST",headers:{"content-type":"application/json",...headers},body:JSON.stringify(body)});
const event=(id,type,object,created=Math.floor(Date.now()/1000),livemode=false)=>({id:"evt_"+id,type,created,livemode,data:{object:{...object,livemode}}});
async function deliver(e,{invalid=false,stale=false,status=200}={}){
 const raw=JSON.stringify(e),t=Math.floor(Date.now()/1000)-(stale?900:0);
 const sig=createHmac("sha256",secret).update(`${t}.${raw}`).digest("hex");
 const response=await post("/api/donations/webhook",e,{"Stripe-Signature":`t=${t},v1=${invalid?"0".repeat(64):sig}`});
 assert.equal(response.status,status,await response.clone().text());return response.json();
}
const login=await post("/api/admin/login",{username:"qa@example.invalid",password:"local-only-password"});
assert.equal(login.status,200);const cookie=login.headers.get("set-cookie").split(";")[0];
const dashboard=async()=>{const r=await request("/api/admin/donations",{headers:{cookie}});assert.equal(r.status,200);assert.match(r.headers.get("cache-control"),/no-store/);return r.json();};
assert.equal((await request("/api/admin/donations")).status,401);
assert.equal((await post("/api/admin/donations",{phase:"sessions"})).status,401);
assert.equal((await post("/api/admin/donations",{action:"test-webhook"})).status,401);
assert.equal((await post("/api/admin/donations",{action:"test-webhook"},{cookie,origin:"https://evil.invalid"})).status,403);
assert.equal((await post("/api/admin/donations",{action:"test-webhook"},{cookie,origin:base})).status,503);
assert.equal((await dashboard()).lastProbe,null);
await deliver(event("diagnostic","checkout.session.expired",{id:"cs_test_diagnostic",status:"expired",payment_status:"unpaid",mode:"payment",amount_total:100,currency:"usd",metadata:{source:"fwb-webhook-diagnostic"}}));
assert.equal((await dashboard()).donations.length,0);
assert.equal((await dashboard()).lastProbe,null);
// Receipt previews use synthetic data and require the same admin session.
const receiptPath="/api/admin/donations/receipt";
assert.equal((await request(receiptPath+"?kind=once")).status,401);
assert.equal((await post(receiptPath,{action:"test-receipts"})).status,401);
assert.equal((await post(receiptPath,{action:"test-receipts"},{cookie,origin:"https://evil.invalid"})).status,403);
assert.equal((await post(receiptPath,{action:"test-receipts"},{cookie,origin:base})).status,503);
for(const kind of ["once","monthly"]){
  const response=await request(receiptPath+"?kind="+kind,{headers:{cookie}});
  assert.equal(response.status,200);assert.match(response.headers.get("cache-control"),/no-store/);
  const html=await response.text();assert.ok(html.includes("SAMPLE RECEIPT"));assert.ok(html.includes("Payment received"));
  assert.ok(html.includes(kind==="once"?"$125.00":"$25.00"));
}
assert.equal((await request(receiptPath+"?kind=invalid",{headers:{cookie}})).status,400);
const fixture={id:"cs_test_local_qa",mode:"payment",status:"complete",payment_status:"unpaid",payment_link:"plink_1UnuRZG6hl9s2xxo5KgbTH0o",payment_intent:"pi_local_qa",amount_total:5000,currency:"usd",created:Math.floor(Date.now()/1000),customer_details:{email:"local-qa@example.invalid"}};
const pending=event("pending","checkout.session.completed",fixture);
await deliver(pending,{invalid:true,status:400});await deliver(pending,{stale:true,status:400});
await deliver({...pending,livemode:true},{status:400});
await deliver(pending);let d=await dashboard();assert.equal(d.donations[0].status,"pending");assert.equal(d.totals[0].paid,0);
const succeeded=event("succeeded","checkout.session.async_payment_succeeded",{...fixture,payment_status:"paid"},pending.created+1);
await deliver(succeeded);assert.equal((await deliver(succeeded)).duplicate,true);
await deliver(event("late","checkout.session.async_payment_failed",fixture,pending.created));
d=await dashboard();assert.equal(d.donations[0].status,"paid");assert.equal(d.totals[0].paid,5000);
assert.equal(d.donations[0].donor,"l•••@e•••.invalid");assert.ok(!JSON.stringify(d).includes("local-qa@example.invalid"));
await deliver(event("other","checkout.session.completed",{...fixture,id:"cs_test_other",payment_link:"plink_unrelated",payment_status:"paid"}));
assert.equal((await dashboard()).donations.length,1);
const sub={id:"sub_localqa",metadata:{source:"fwbmasjid-website"},status:"active",currency:"usd",items:{data:[{price:{unit_amount:2500,currency:"usd"},quantity:1}]}};
await deliver(event("sub_created","customer.subscription.created",sub));
const invoice={id:"in_localqa",status:"paid",currency:"usd",amount_paid:2500,amount_due:2500,created:pending.created,subscription:sub.id,payment_intent:"pi_monthlyqa",customer_email:"test-donor@example.invalid"};
await deliver(event("monthly","invoice.paid",invoice));
await deliver(event("monthly_repeat","invoice.paid",invoice));
d=await dashboard();assert.equal(d.totals[0].paid,7500);assert.equal(d.totals[0].monthly,2500);assert.equal(d.subscriptions[0].status,"active");
await deliver(event("refund","charge.refunded",{id:"ch_localqa",payment_intent:"pi_local_qa",amount:5000,amount_refunded:1000,disputed:false}));
d=await dashboard();assert.equal(d.donations.find(g=>g.id===fixture.id).refunded,1000);assert.equal(d.totals[0].paid,7500);
await deliver(event("dispute","charge.dispute.created",{id:"dp_localqa",payment_intent:"pi_local_qa",charge:"ch_localqa",amount:5000,status:"needs_response"}));
assert.equal((await dashboard()).donations.find(g=>g.id===fixture.id).disputed,true);
await deliver(event("dispute_won","charge.dispute.closed",{id:"dp_localqa",payment_intent:"pi_local_qa",charge:"ch_localqa",amount:5000,status:"won"},pending.created+2));
assert.equal((await dashboard()).donations.find(g=>g.id===fixture.id).disputed,false);
await deliver(event("warning","radar.early_fraud_warning.created",{id:"issfr_localqa",payment_intent:"pi_local_qa",charge:"ch_localqa"}));
assert.equal((await dashboard()).donations.find(g=>g.id===fixture.id).warning,true);
await deliver(event("sub_deleted","customer.subscription.deleted",{...sub,status:"canceled"},pending.created+3));
assert.equal((await dashboard()).subscriptions[0].status,"canceled");
assert.equal((await post("/api/donations/session",{frequency:"once",amount:5000,requestId:crypto.randomUUID()},{origin:"https://evil.invalid"})).status,403);
assert.equal((await post("/api/donations/session",{frequency:"once",amount:5000,requestId:crypto.randomUUID()},{origin:"https://fwbmasjid.org"})).status,503);
const page=await request("/donate");assert.match(page.headers.get("content-security-policy"),/https:\/\/js.stripe.com/);
assert.ok((await page.text()).includes("https://donate.stripe.com/00wfZhfvHb1lh2lcDyfAc00"));
assert.equal((await request("/donate/complete")).status,200);
console.log("PASS: diagnostic exclusion, admin probe protections, signed webhook, replay rejection, duplicate suppression, async success, late events, unrelated payment exclusion, subscription and invoice, refunds/disputes/fraud, privacy, admin authentication, hosted fallback, CSP.");
