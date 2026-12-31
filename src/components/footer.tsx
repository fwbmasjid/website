"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {brandLogo,isCustomLogo} from "@/lib/brand";
import {useMedia} from "@/lib/use-media";
import {useSettings} from "@/lib/use-settings";
type ZarazWindow = Window & {zaraz?:{consent?:{APIReady?:boolean;modal:boolean}}};
function MeasurementPreferences(){
 const [ready,setReady]=useState(false);
 useEffect(()=>{
  const sync=()=>setReady((window as ZarazWindow).zaraz?.consent?.APIReady===true);
  document.addEventListener("zarazConsentAPIReady",sync);
  sync();
  return ()=>document.removeEventListener("zarazConsentAPIReady",sync);
 },[]);
 if(!ready)return null;
 return <button type="button" style={{background:"none",border:0,padding:0,color:"inherit",font:"inherit",cursor:"pointer",textDecoration:"underline"}} onClick={()=>{const c=(window as ZarazWindow).zaraz?.consent;if(c?.APIReady)c.modal=true;}}>Measurement preferences</button>;
}
export default function Footer(){
 const s=useSettings(),media=useMedia(),logo=brandLogo(media.logo,"reverse");
 const address=s?.address||"300 South Ave, Fort Walton Beach, FL 32547", email=s?.email||"info@fwbmasjid.org", phone=s?.phone||"(850) 664-0373";
 return <footer className="site-footer"><div className="fwb-container"><div className="footer-grid"><div><Link href="/" className="footer-brand"><img src={logo.url} alt={logo.alt} className={isCustomLogo(media.logo)?"custom-brand-logo":undefined} width={355} height={116}/><span>Islamic Da’awa Center of Fort Walton Beach</span></Link><address><a href={s?.addressUrl||"https://www.google.com/maps/search/?api=1&query=300+South+Ave,+Fort+Walton+Beach,+FL+32547"} target="_blank" rel="noopener noreferrer">{address}</a><a href={"mailto:"+email}>{email}</a><a href={"tel:"+phone.replace(/[^+\d]/g,"")}>{phone}</a></address></div>
 <div><h2>Visit</h2>{[["/prayer-times","Prayer times"],["/events","Events"],["/contact","Contact"]].map(([url,label])=><Link key={url} href={url}>{label}</Link>)}</div>
 <div><h2>Community</h2>{[["/about","About us"],["/programs-and-services","Programs & services"],["/announcements","Announcements"]].map(([url,label])=><Link key={url} href={url}>{label}</Link>)}</div>
 <div><h2>Resources</h2><Link href="/resources">Islamic resources</Link><Link href="/donate">Donate</Link>{s?.facebookUrl&&<a href={s.facebookUrl} target="_blank" rel="noopener noreferrer">Facebook</a>}{s?.instagramUrl&&<a href={s.instagramUrl} target="_blank" rel="noopener noreferrer">Instagram</a>}</div></div>
 <div className="footer-bottom"><span>© {new Date().getFullYear()} Islamic Da’awa Center of Fort Walton Beach</span><div><Link href="/privacy">Privacy</Link><MeasurementPreferences/><Link href="/sitemap.xml">Sitemap</Link><a href="/admin">Admin</a></div></div></div></footer>;
}
