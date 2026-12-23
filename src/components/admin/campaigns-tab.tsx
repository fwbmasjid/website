"use client";
import { useCallback, useEffect, useState } from "react";
import { HeartHandshake } from "lucide-react";
import { type Campaign, type CampaignSummary, type OfflineGift, dollarsToCents, money } from "@/lib/campaign-data";
import { api, Field, inputStyle, TabHeader, useDirty } from "./ui";
import ImageUpload from "./image-upload";

const route="/api/admin/campaigns";
const blank:Campaign={slug:"",title:"",description:"",goal:0,image:"",status:"draft",updated:0};
export default function CampaignsTab(){
 const [items,setItems]=useState<CampaignSummary[]>([]);
 const [selected,setSelected]=useState<string|null>(null),[form,setForm]=useState<Campaign>(blank);
 const [goal,setGoal]=useState(""),[dirty,setDirty]=useState(false),[busy,setBusy]=useState(false),[loaded,setLoaded]=useState(false);
 const [error,setError]=useState(""),[notice,setNotice]=useState("");
 const [offline,setOffline]=useState<OfflineGift[]>([]),[amount,setAmount]=useState(""),[method,setMethod]=useState<"cash"|"check">("cash"),[date,setDate]=useState(""),[reference,setReference]=useState("");
 const [giftId,setGiftId]=useState("");
 const [isNew,setIsNew]=useState(false);
 useDirty("campaigns",dirty||!!amount||!!reference);
 const load=useCallback(async(slug?:string)=>{
   const data=await api<{campaigns:CampaignSummary[];offline?:OfflineGift[]}>(route+(slug?"?slug="+encodeURIComponent(slug):""));
   setItems(data.campaigns);setOffline(data.offline??[]);setLoaded(true);return data.campaigns;
 },[]);
 useEffect(()=>{
   let mounted=true;
   void api<{campaigns:CampaignSummary[]}>(route).then(data=>{if(mounted){setItems(data.campaigns);setLoaded(true);}}).catch(e=>{if(mounted)setError(e.message);});
   return ()=>{mounted=false;};
 },[]);
 function edit(c:CampaignSummary){
   if((dirty||amount||reference)&&!window.confirm("Discard unsaved changes?"))return;
   setSelected(c.slug);setForm(c);setGoal(String(c.goal/100));setDirty(false);setIsNew(false);setError("");setNotice("");setAmount("");setReference("");setGiftId("");setOffline([]);setBusy(true);
   void load(c.slug).catch(e=>setError(e.message)).finally(()=>setBusy(false));
 }
 function create(){
   if((dirty||amount||reference)&&!window.confirm("Discard unsaved changes?"))return;
   setSelected("");setForm(blank);setGoal("");setDirty(false);setIsNew(true);setError("");setNotice("");setAmount("");setReference("");setGiftId("");setOffline([]);
 }
 const change=(data:Partial<Campaign>)=>{setForm(old=>({...old,...data}));setDirty(true);};
 async function save(){
   const cents=dollarsToCents(goal);
   if(cents===null){setError("Enter a valid dollar goal.");return;}
   if(form.status==="published"&&(isNew||current?.status!=="published")&&!window.confirm("Publish this fundraiser to the public website and accept designated donations?"))return;
   setBusy(true);setError("");setNotice("");
   try{
     await api(route,"POST",{action:"save",campaign:{...form,goal:cents},expected:isNew?null:form.updated});
     const updated=(await load(form.slug)).find(c=>c.slug===form.slug);
     if(updated){setForm(updated);setGoal(String(updated.goal/100));setSelected(updated.slug);setIsNew(false);}
     setDirty(false);setNotice("Campaign saved.");
   }catch(e){setError(e instanceof Error?e.message:"Unable to save.");}finally{setBusy(false);}
 }
 async function record(){
   const cents=dollarsToCents(amount);
   if(cents===null||!date||!reference.trim()){setError("Enter the cleared amount, date and accounting reference.");return;}
   if(!window.confirm("Confirm this cash/check gift has already been received and verified, and is not an online gift."))return;
   const id=giftId||crypto.randomUUID();setGiftId(id);
   setBusy(true);setError("");setNotice("");
   try{
     await api(route,"POST",{action:"record",gift:{id,slug:form.slug,amount:cents,method,date,reference}});
     await load(form.slug);setAmount("");setReference("");setGiftId("");setNotice("Offline donation recorded.");
   }catch(e){setError(e instanceof Error?e.message:"Unable to record.");}finally{setBusy(false);}
 }
 async function voidGift(id:string){
   if(!window.confirm("Void this record? It will remain in the audit history but no longer count toward progress."))return;
   setBusy(true);setError("");setNotice("");
   try{await api(route,"POST",{action:"void",id});await load(form.slug);setNotice("Record voided.");}
   catch(e){setError(e instanceof Error?e.message:"Unable to void.");}finally{setBusy(false);}
 }
 const current=items.find(c=>c.slug===selected);
 return <div>
  <TabHeader icon={<HeartHandshake size={25}/>} title="Fundraising Campaigns" description="Create campaign pages, track verified gifts, and manage cash and check records." siteHref="/fundraisers"/>
  {error&&<p role="alert" className="preview-notice">{error}</p>}{notice&&<p role="status">{notice}</p>}
  <button className="fwb-button solid" disabled={busy} onClick={create}>New campaign</button>
  {!loaded&&!error&&<p>Loading campaigns…</p>}
  <div style={{display:"grid",gap:12,marginBlock:20}}>{items.map(c=><article key={c.slug} className="donation-form" style={{padding:16}}>
    <strong>{c.title}</strong> · {c.status}<p>{money(c.online+c.offline)} of {money(c.goal)} — {money(c.online)} online, {money(c.offline)} cash/check</p>
    <button type="button" className="fwb-button secondary-button" disabled={busy} onClick={()=>edit(c)}>Edit campaign</button>
    {c.status!=="draft"&&<a className="quiet-link" style={{marginLeft:12}} href={"/fundraisers/"+c.slug} target="_blank" rel="noreferrer">View public page</a>}
  </article>)}</div>
  {selected!==null&&<section className="donation-form">
    <h3>{isNew?"New campaign":"Edit campaign"}</h3>
    <form onSubmit={e=>{e.preventDefault();void save();}}>
      <fieldset disabled={busy} style={{border:0,padding:0,margin:0,minWidth:0}}>
      <Field label="Title" htmlFor="campaign-title"><input required maxLength={150} id="campaign-title" style={inputStyle} value={form.title} onChange={e=>change({title:e.target.value})}/></Field>
      <Field label="Page address (slug)" htmlFor="campaign-slug" hint="Permanent once saved; lowercase words separated by hyphens."><input required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={80} disabled={!isNew} id="campaign-slug" style={inputStyle} value={form.slug} onChange={e=>change({slug:e.target.value})}/></Field>
      <Field label="Description" htmlFor="campaign-description"><textarea required maxLength={5000} rows={6} id="campaign-description" style={inputStyle} value={form.description} onChange={e=>change({description:e.target.value})}/></Field>
      <Field label="Goal (USD)" htmlFor="campaign-goal"><input required inputMode="decimal" id="campaign-goal" style={inputStyle} value={goal} onChange={e=>{setGoal(e.target.value);setDirty(true);}}/></Field>
      <Field label="Campaign photo"><ImageUpload value={form.image} onChange={image=>change({image})}/></Field>
      <Field label="Status" htmlFor="campaign-status" hint="Drafts are private. Published campaigns accept gifts; closed campaigns remain visible but stop new checkout sessions."><select id="campaign-status" style={inputStyle} value={form.status} onChange={e=>change({status:e.target.value as Campaign["status"]})}><option value="draft">Draft</option><option value="published">Published</option><option value="closed">Closed</option></select></Field>
      <button className="fwb-button solid" type="submit">{busy?"Saving…":"Save campaign"}</button>
      </fieldset>
    </form>
    {!isNew&&current&&<section style={{marginTop:24}}>
      <h3>Verified cash and checks</h3><p className="small">Only record funds actually received and cleared. Use a unique accounting reference, not a donor name or bank account number. Do not re-enter Stripe gifts here.</p>
      <form onSubmit={e=>{e.preventDefault();void record();}}>
        <fieldset disabled={busy} style={{border:0,padding:0,margin:0,minWidth:0}}>
        <Field label="Amount (USD)" htmlFor="offline-amount"><input required inputMode="decimal" id="offline-amount" style={inputStyle} value={amount} onChange={e=>{setAmount(e.target.value);}}/></Field>
        <Field label="Method" htmlFor="offline-method"><select id="offline-method" style={inputStyle} value={method} onChange={e=>setMethod(e.target.value as "cash"|"check")}><option value="cash">Cash</option><option value="check">Check</option></select></Field>
        <Field label="Date received / cleared" htmlFor="offline-date"><input required type="date" id="offline-date" style={inputStyle} value={date} onChange={e=>setDate(e.target.value)}/></Field>
        <Field label="Accounting reference" htmlFor="offline-reference"><input required maxLength={150} id="offline-reference" style={inputStyle} value={reference} onChange={e=>setReference(e.target.value)}/></Field>
        <button type="submit" className="fwb-button solid">Record verified gift</button>
        </fieldset>
      </form>
      <div style={{marginTop:20}}>{offline.map(g=><article key={g.id} style={{borderTop:"1px solid #ccc",paddingBlock:10}}>
        <strong>{money(g.amount)} · {g.method} · {g.date}</strong><p>{g.reference} · Recorded by {g.recordedBy}</p>
        {g.voidedAt?<p>Voided by {g.voidedBy}</p>:<button type="button" className="fwb-button secondary-button" disabled={busy} onClick={()=>voidGift(g.id)}>Void record</button>}
      </article>)}</div>
    </section>}
  </section>}
 </div>;
}
