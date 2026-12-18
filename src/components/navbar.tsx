"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ChevronDown, Heart, Menu, X } from "lucide-react";
import { useMedia } from "@/lib/use-media";
const mainLinks = [["/","Home"],["/prayer-times","Prayer times"],["/ramadan","Ramadan"],["/events","Events"]];
const communityLinks = [["/about","About us"],["/services","Services"],["/programs","Programs & classes"],["/announcements","Announcements"],["/board","Leadership"],["/impact","Our impact"]];
const otherLinks = [["/resources","Resources"],["/contact","Contact"]];
export default function Navbar() {
 const path=usePathname(), [open,setOpen]=useState(false), [community,setCommunity]=useState(false);
 const media=useMedia();
 const active=(href:string)=>href==="/"?path==="/":path.startsWith(href);
 const link=([href,label]:string[]) => <Link key={href} href={href} aria-current={active(href)?"page":undefined} onClick={()=>{setOpen(false);setCommunity(false);}}>{label}</Link>;
 return <header className="site-header"><div className="fwb-container navbar-row">
 <Link href="/" aria-label="FWB Masjid home" className="brand-link" onClick={()=>setOpen(false)}>{media.logo ? <img src={media.logo.url} alt={media.logo.alt}/> : <span className="wordmark">FWB Masjid<span>Islamic Da’awa Center</span></span>}</Link>
 <nav className="new-desktop-nav" aria-label="Main">{mainLinks.map(link)}<div className="nav-dropdown" onKeyDown={e=>{if(e.key==="Escape")setCommunity(false);}}><button type="button" onClick={()=>setCommunity(!community)} aria-expanded={community} aria-controls="community-nav" className={communityLinks.some(([href])=>active(href))?"nav-active":""}>Community <ChevronDown size={14}/></button>{community&& <div className="dropdown-menu" id="community-nav">{communityLinks.map(link)}</div>}</div>{otherLinks.map(link)}</nav>
 <div className="nav-actions"><Link className="nav-donate" href="/donate" onClick={()=>setOpen(false)}>Donate</Link><button className="nav-toggle" type="button" aria-label={open?"Close menu":"Open menu"} aria-expanded={open} aria-controls="mobile-navigation" onClick={()=>setOpen(!open)}>{open?<X size={22}/>:<Menu size={22}/>}</button></div>
 </div>{open && <nav id="mobile-navigation" className="new-mobile-nav" aria-label="Mobile navigation">{[...mainLinks,...communityLinks,...otherLinks].map(link)}</nav>}</header>;
}
