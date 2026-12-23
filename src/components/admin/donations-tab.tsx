"use client";
import { useCallback,useEffect,useState } from "react";
import { HeartHandshake, RefreshCw, ExternalLink, RadioTower, Mail, Receipt } from "lucide-react";
import { api, Button, panelStyle, TabHeader } from "./ui";
import { donationReference, type Donation, type Subscription } from "@/lib/stripe-data";
type Data={totals:{currency:string;paid:number;count:number;monthly:number}[];donations:(Donation&{refunded:number;disputed:boolean;warning:boolean})[];subscriptions:Subscription[];subscriptionCount:number;lastEvent:{type:string;received:number}|null;eventCount:number;lastSync:number|null;lastProbe:{session:string;created:number;received:number|null;event_id:string|null}|null;hasMore:boolean;config:{live:boolean;apiReady:boolean;webhookReady:boolean;embeddedReady:boolean}};
const money=(amount:number,currency="usd")=>new Intl.NumberFormat("en-US",{style:"currency",currency:currency.toUpperCase()}).format(amount/100);
const date=(v:number)=>v?new Date(v).toLocaleString("en-US",{timeZone:"America/Chicago",dateStyle:"medium",timeStyle:"short"})+" CT":"—";
export default function DonationsTab(){
 const [data,setData]=useState<Data|null>(null),[offset,setOffset]=useState(0),[err,setErr]=useState(""),[sync,setSync]=useState(false),[testing,setTesting]=useState(false),[message,setMessage]=useState(""),[emailTesting,setEmailTesting]=useState(false),[emailResult,setEmailResult]=useState(""),[emailError,setEmailError]=useState("");
 const load=useCallback(async()=>{try{setData(await api<Data>(`/api/admin/donations?offset=${offset}`));setErr("");}catch(e){setErr(e instanceof Error?e.message:"Unable to load donations.");}},[offset]);
 useEffect(()=>{void load();},[load]);
 async function reconcile(){
  setSync(true);setErr("");setMessage("Importing verified Stripe records…");
  try{
    let phase:"sessions"|"invoices"="sessions",cursor:string|null=null,matched=0;
    while(true){
      const r:{phase:"sessions"|"invoices"|"done";cursor:string|null;matched:number}=await api("/api/admin/donations","POST",{phase,cursor});
      cursor=r.cursor;matched+=r.matched;setMessage(`Reconciled ${matched} matching Stripe records…`);
      if(r.phase==="done")break;phase=r.phase;
    }
    setMessage(`Reconciliation complete. ${matched} matching records checked.`);await load();
  }catch(e){setErr(e instanceof Error?e.message:"Reconciliation interrupted. Retrying is safe.");}finally{setSync(false);}
 }
 async function testWebhook(){
  setTesting(true);setErr("");setMessage("Creating and expiring an unpaid diagnostic session…");
  try{
    const result=await api<{session:string;expired:boolean}>("/api/admin/donations","POST",{action:"test-webhook"});
    if(!result.expired)throw new Error("Diagnostic session was not expired.");
    setMessage("Stripe expired the diagnostic session. Waiting for signed delivery…");
    for(let i=0;i<12;i++){
      const fresh=await api<Data>(`/api/admin/donations?offset=${offset}`);setData(fresh);
      if(fresh.lastProbe?.session===result.session&&fresh.lastProbe.received){setMessage("Webhook verified: Stripe delivered a signed checkout.session.expired event. No funds were collected.");return;}
      await new Promise(resolve=>setTimeout(resolve,2500));
    }
    setMessage("Diagnostic session expired without a payment. Signed delivery is still pending; refresh to check again.");
  }catch(e){setErr(e instanceof Error?e.message:"Webhook diagnostic interrupted.");}
  finally{setTesting(false);}
 }
 async function testReceiptEmail(){
  setEmailTesting(true);setEmailResult("");setEmailError("");
  try{
    const result=await api<{accepted:string[]}>("/api/admin/donations/receipt","POST",{action:"test-receipts"});
    if(result.accepted.length!==2)throw new Error("Not all samples were accepted.");
    setEmailResult("Both sample receipts were accepted by Resend's test inbox. No real donor was emailed.");
  }catch(e){setEmailError(e instanceof Error?e.message:"Receipt test failed.");}
  finally{setEmailTesting(false);}
 }
 const t=data?.totals.find(t=>t.currency==="usd");
 return <div className="donations-admin">
  <TabHeader icon={<HeartHandshake className="h-6 w-6"/>} title="Donations" description="Review verified online giving, recurring subscriptions and payment activity." siteHref="/donate"/>
  {err&&<p className="preview-notice" role="alert">{err}</p>}
  {!data&&!err&&<p>Loading donations…</p>}
  {data&&<>
   <div style={panelStyle}>
    <div className="donation-admin-status"><div><strong>{data.config.live?"Live mode":"Isolated test mode"}</strong><p className="small">Stripe API: {data.config.apiReady?"configured":"not configured"} · signing secret: {data.config.webhookReady?"configured":"not configured"} · embedded checkout: {data.config.embeddedReady?"enabled":"standby"}</p><p className="small">{data.lastEvent?`Last verified webhook: ${date(data.lastEvent.received)} (${data.lastEvent.type})`:"No verified webhook delivery yet."}</p><p className="small">Last reconciliation: {data.lastSync?date(data.lastSync):"Not yet run"}</p>{data.lastProbe&&<p className="small">Last diagnostic: {data.lastProbe.received?<strong>Signed delivery verified {date(data.lastProbe.received)}</strong>:<>Pending — started {date(data.lastProbe.created)}</>}</p>}</div><a className="quiet-link" href="https://dashboard.stripe.com/acct_1QZzbMG6hl9s2xxo/payments" target="_blank" rel="noopener noreferrer">Stripe Dashboard <ExternalLink size={14} style={{display:"inline"}}/></a></div>
    <div className="donation-admin-actions"><Button onClick={load} variant="secondary" disabled={sync||testing}><RefreshCw size={16}/> Refresh</Button><Button onClick={reconcile} disabled={!data.config.apiReady||sync||testing} busy={sync}>Reconcile Stripe history</Button><Button variant="secondary" onClick={testWebhook} disabled={!data.config.apiReady||!data.config.webhookReady||sync||testing} busy={testing}><RadioTower size={16}/> Test webhook</Button></div>
    <p className="small">The webhook diagnostic expires an unpaid Stripe session and checks for its signed event. It does not charge a card or add a donation.</p>
    {message&&<p role="status" className="small">{message}</p>}
    {!data.config.apiReady&&<p className="preview-notice">Configure the restricted Stripe API key and webhook signing secret in Cloudflare to activate synchronization. Hosted donation links remain available.</p>}
   </div>
   <section style={panelStyle}>
    <h3 style={{display:"flex",alignItems:"center",gap:8}}><Receipt size={20}/> Donation receipt emails</h3>
    <p className="small">Branded receipts are sent automatically after a confirmed payment, including each successful monthly payment. Preview the templates or test delivery through Resend's simulation inbox.</p>
    <div className="donation-admin-actions">
      <a className="fwb-button secondary-button" href="/api/admin/donations/receipt?kind=once" target="_blank" rel="noopener noreferrer">Preview one-time receipt <ExternalLink size={14}/></a>
      <a className="fwb-button secondary-button" href="/api/admin/donations/receipt?kind=monthly" target="_blank" rel="noopener noreferrer">Preview monthly receipt <ExternalLink size={14}/></a>
      <Button variant="secondary" onClick={testReceiptEmail} disabled={emailTesting} busy={emailTesting}><Mail size={16}/> Test both with Resend</Button>
    </div>
    {emailResult&&<p role="status" className="small">{emailResult}</p>}
    {emailError&&<p role="alert" className="preview-notice">{emailError}</p>}
   </section>
   <div className="donation-metrics">
     <div><span>Confirmed giving · USD</span><strong>{money(t?.paid||0)}</strong><small>Gross before fees, refunds and disputes</small></div>
     <div><span>Confirmed gifts</span><strong>{t?.count||0}</strong><small>USD records in the ledger</small></div>
     <div><span>Recurring gifts received</span><strong>{money(t?.monthly||0)}</strong><small>Includes confirmed monthly payments</small></div>
   </div>
   {data.totals.filter(c=>c.currency!=="usd").map(c=><p key={c.currency}>{c.currency.toUpperCase()}: {money(c.paid,c.currency)} in confirmed gross donations ({c.count} gifts).</p>)}
   <section style={panelStyle}><h3>Donation history</h3><p className="small">Refunds and disputes are shown separately. Stripe remains the source of truth and supplies receipts. Only known FWB donation sessions are included.</p>
    {!data.donations.length?<p>No donation records received yet. This does not mean the Stripe account has received no donations.</p>:<div className="donation-table-scroll"><table className="donation-admin-table"><thead><tr><th>Received / created</th><th>Donor</th><th>Gift</th><th>Status</th><th>Amount</th><th>Refund / risk</th><th>Reference</th></tr></thead><tbody>{data.donations.map(d=><tr key={d.id}><td data-label="Date">{date(d.time*1000)}</td><td data-label="Donor">{d.donor||"Not recorded"}</td><td data-label="Gift">{d.kind==="monthly"?"Monthly":"One-time"} · {d.source}{d.campaignSlug&&<><br/><span>Fundraiser: {d.campaignSlug}</span></>}</td><td data-label="Status"><span className={"donation-state "+d.status}>{d.status}</span></td><td data-label="Amount">{money(d.amount,d.currency)}</td><td data-label="Refund / risk">{d.refunded>0?`Refunded ${money(d.refunded,d.currency)}`:"—"}{d.disputed?" · Dispute":""}{d.warning?" · Fraud warning":""}</td><td data-label="Reference"><a className="quiet-link" href={d.kind==="monthly"?`https://dashboard.stripe.com/acct_1QZzbMG6hl9s2xxo/invoices/${d.id}`:`https://dashboard.stripe.com/acct_1QZzbMG6hl9s2xxo/payments/${d.paymentIntents[0]||d.id}`} target="_blank" rel="noopener noreferrer">{donationReference(d.id)}</a></td></tr>)}</tbody></table></div>}
    <div className="donation-admin-actions"><Button variant="secondary" disabled={offset===0} onClick={()=>setOffset(Math.max(0,offset-50))}>Previous</Button><Button variant="secondary" disabled={!data.hasMore} onClick={()=>setOffset(offset+50)}>Next</Button></div>
   </section>
   <section style={panelStyle}><h3>Monthly subscriptions</h3><p className="small">{data.subscriptionCount} tracked subscriptions · up to 100 most recently updated. Manage changes or cancellations in Stripe.</p>{!data.subscriptions.length?<p>No subscriptions recorded yet.</p>:<div className="donation-table-scroll"><table className="donation-admin-table"><thead><tr><th>Reference</th><th>Monthly amount</th><th>Status</th><th>Cancellation</th></tr></thead><tbody>{data.subscriptions.map(s=><tr key={s.id}><td data-label="Reference"><a className="quiet-link" href={`https://dashboard.stripe.com/acct_1QZzbMG6hl9s2xxo/subscriptions/${s.id}`} target="_blank" rel="noopener noreferrer">{s.id.slice(0,16)}…</a></td><td data-label="Monthly amount">{money(s.amount,s.currency)}</td><td data-label="Status">{s.status}</td><td data-label="Cancellation">{s.cancelAtPeriodEnd?"At period end":"—"}</td></tr>)}</tbody></table></div>}</section>
  </>}
 </div>;
}
