"use client";
import { useRef,useState,type FormEvent } from "react";

export default function ContactForm(){
  const [busy,setBusy]=useState(false);
  const [status,setStatus]=useState("");
  const [sent,setSent]=useState(false);
  const attempt=useRef<{data:string;id:string}|null>(null);
  const field={width:"100%",border:"1px solid var(--border,#c3c8bc)",borderRadius:3,padding:"12px",background:"white",color:"#173f35",font:"inherit"} as const;
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(busy)return;
    const form=event.currentTarget;
    const fields=new FormData(form);
    const body={name:String(fields.get("name")||""),email:String(fields.get("email")||""),message:String(fields.get("message")||""),website:String(fields.get("website")||"")};
    const data=JSON.stringify(body);
    if(attempt.current?.data!==data)attempt.current={data,id:crypto.randomUUID()};
    setBusy(true);setStatus("");setSent(false);
    try{
      const response=await fetch("/api/contact",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...body,id:attempt.current.id})});
      const result=await response.json();
      if(!response.ok||!result.success){setStatus(result.error||"Unable to deliver your message.");return;}
      setSent(true);setStatus("Your message was sent. Jazakum Allahu khayran!");form.reset();attempt.current=null;
    }catch{setStatus("Unable to connect. Please retry or email the masjid directly.");}
    finally{setBusy(false);}
  }
  return <section className="fwb-container content-section">
    <div className="donation-form" style={{maxWidth:680,margin:"0 auto"}}>
      <h2 style={{fontSize:"1.8rem",marginBottom:12}}>Send us a message</h2>
      <p style={{marginBottom:20,color:"#536259"}}>Send an inquiry to the masjid office. We’ll reply to the email you provide.</p>
      <form onSubmit={submit} style={{display:"grid",gap:16}}>
        <label className="form-label">Name<input style={field} name="name" autoComplete="name" required maxLength={100}/></label>
        <label className="form-label">Your email<input style={field} name="email" type="email" autoComplete="email" required maxLength={254}/></label>
        <label className="form-label">Message<textarea style={field} name="message" rows={6} required minLength={3} maxLength={4000}/></label>
        <div hidden aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
        <p style={{fontSize:".85rem",color:"#536259"}}>Your details will be sent to the masjid office so staff can respond. Please do not include sensitive information.</p>
        <button type="submit" className="fwb-button solid" disabled={busy}>{busy?"Sending…":"Send message"}</button>
        {status&&<p role="status" style={{color:sent?"#17634d":"#a12626"}}>{status}</p>}
      </form>
    </div>
  </section>;
}
