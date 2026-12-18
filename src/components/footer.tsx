"use client";
import Link from "next/link";
import {useMedia} from "@/lib/use-media";
import {useSettings} from "@/lib/use-settings";
export default function Footer(){
 const s=useSettings(),media=useMedia();
 const address=s?.address||"300 South Ave, Fort Walton Beach, FL 32547", email=s?.email||"info@fwbmasjid.org", phone=s?.phone||"(850) 664-0373";
 return <footer className="site-footer"><div className="fwb-container"><div className="footer-grid"><div><Link href="/" className="footer-brand">{media.logo?<img src={media.logo.url} alt={media.logo.alt}/>:<>FWB Masjid<span>Islamic Da’awa Center of Fort Walton Beach</span></>}</Link><address><a href={s?.addressUrl||"https://www.google.com/maps/search/?api=1&query=300+South+Ave,+Fort+Walton+Beach,+FL+32547"} target="_blank" rel="noopener noreferrer">{address}</a><a href={"mailto:"+email}>{email}</a><a href={"tel:"+phone.replace(/[^+\d]/g,"")}>{phone}</a></address></div>
 <div><h2>Visit</h2>{[["/prayer-times","Prayer times"],["/ramadan","Ramadan"],["/events","Events"],["/contact","Contact"]].map(([url,label])=><Link key={url} href={url}>{label}</Link>)}</div>
 <div><h2>Community</h2>{[["/about","About us"],["/programs","Programs"],["/services","Services"],["/announcements","Announcements"],["/board","Leadership"],["/impact","Our impact"]].map(([url,label])=><Link key={url} href={url}>{label}</Link>)}</div>
 <div><h2>Resources</h2><Link href="/resources">Islamic resources</Link><Link href="/donate">Donate</Link>{s?.facebookUrl&&<a href={s.facebookUrl} target="_blank" rel="noopener noreferrer">Facebook</a>}{s?.instagramUrl&&<a href={s.instagramUrl} target="_blank" rel="noopener noreferrer">Instagram</a>}</div></div>
 <div className="footer-bottom"><span>© {new Date().getFullYear()} Islamic Da’awa Center of Fort Walton Beach</span><div><Link href="/privacy">Privacy</Link><Link href="/sitemap.xml">Sitemap</Link><Link href="/admin">Admin</Link></div></div></div></footer>;
}
