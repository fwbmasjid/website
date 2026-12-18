"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { brandLogo } from "@/lib/brand";
import { useMedia } from "@/lib/use-media";
const mainLinks = [["/","Home"],["/about","About us"],["/prayer-times","Prayer times"],["/programs-and-services","Programs & services"],["/events","Events"],["/announcements","Announcements"],["/resources","Resources"],["/contact","Contact"]];
export default function Navbar() {
 const path=usePathname(), [open,setOpen]=useState(false);
 const media=useMedia(),logo=brandLogo(media.logo);
 const active=(href:string)=>href==="/"?path==="/":path.startsWith(href);
 const link=([href,label]:string[]) => <Link key={href} href={href} aria-current={active(href)?"page":undefined} onClick={()=>{setOpen(false);}}>{label}</Link>;
 return <header className="site-header"><div className="fwb-container navbar-row">
 <Link href="/" aria-label="FWB Masjid home" className="brand-link" onClick={()=>setOpen(false)}><img src={logo.url} alt={logo.alt} width={355} height={116} fetchPriority="high"/></Link>
 <nav className="new-desktop-nav" aria-label="Main">{mainLinks.map(link)}</nav>
 <div className="nav-actions"><Link className="nav-donate" href="/donate" onClick={()=>setOpen(false)}>Donate</Link><button className="nav-toggle" type="button" aria-label={open?"Close menu":"Open menu"} aria-expanded={open} aria-controls="mobile-navigation" onClick={()=>setOpen(!open)}>{open?<X size={22}/>:<Menu size={22}/>}</button></div>
 </div>{open && <nav id="mobile-navigation" className="new-mobile-nav" aria-label="Mobile navigation">{mainLinks.map(link)}</nav>}</header>;
}
