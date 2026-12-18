import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import SiteMedia from "@/components/site-media";
import PrayerSchedule from "@/components/prayer-schedule";
import { getCachedSettings, getCachedPrograms } from "@/lib/cached-content";
import { DEFAULT_HERO_TEXT } from "@/lib/site-defaults";
import { store } from "@/lib/store";
import { todayISOInTZ } from "@/lib/time";
import { masjid } from "@/config/masjid";

export const dynamic = "force-dynamic";
export default async function HomePage() {
 const [settings,programs,announcements] = await Promise.all([getCachedSettings(),getCachedPrograms(),store.getAnnouncements(true)]);
 const today=todayISOInTZ(masjid.timezone);
 const notices=announcements.filter(a=>a.active!==false&&(!a.expiresOn||a.expiresOn>=today));
 return <>
   <section className="home-intro"><div className="fwb-container home-intro-grid">
     <div className="home-title">
       <p className="home-location"><MapPin size={15} aria-hidden/> Fort Walton Beach, Florida</p>
       <h1>Islamic Da’awa Center<br/><span>of Fort Walton Beach</span></h1>
       <p className="home-description">{settings.heroText||DEFAULT_HERO_TEXT}</p>
       <div className="home-actions"><Link className="fwb-button solid" href="/prayer-times">Prayer times <ArrowRight size={17}/></Link><a className="fwb-button secondary-button" href={settings.addressUrl} target="_blank" rel="noopener noreferrer">Visit the masjid</a></div>
     </div>
     <PrayerSchedule compact/>
   </div></section>
   <div className="fwb-container"><SiteMedia slot="home" className="home-photo"/></div>
   <section className="fwb-container home-section">
     <div className="home-section-header"><h2>At the masjid</h2><Link className="quiet-link" href="/programs">All programs →</Link></div>
     <div className="editorial-list">{programs.filter(p=>p.active).map(p=><article key={p.id} className="editorial-item">{p.image&&<img className="editorial-image" src={p.image} alt={p.title} loading="lazy"/>}<div><p className="editorial-meta">{p.schedule}</p><h3>{p.title}</h3><p>{p.description}</p>{p.note&&<p className="small">{p.note}</p>}</div></article>)}</div>
     <div className="simple-links"><Link href="/events">Events <ArrowRight size={17}/></Link><Link href="/ramadan">Ramadan <ArrowRight size={17}/></Link><Link href="/services">Community services <ArrowRight size={17}/></Link></div>
   </section>
   {notices.length>0&&<section className="notice-section"><div className="fwb-container home-section"><div className="home-section-header"><h2>Announcements</h2><Link className="quiet-link" href="/announcements">All announcements →</Link></div><div className="editorial-list">{notices.slice(0,3).map(a=><article className="editorial-item" key={a.id}>{a.image&&<img className="editorial-image" src={a.image} alt={a.title} loading="lazy"/>}<div><h3 className={a.priority==="urgent"?"urgent":""}>{a.title}</h3><p style={{whiteSpace:"pre-wrap"}}>{a.body}</p></div></article>)}</div></div></section>}
   <section className="fwb-container home-section community-intro"><div><h2>About our masjid</h2><p>{settings.missionText}</p><Link href="/about" className="quiet-link">Learn more about us →</Link></div><div className="visit-info"><h3>Come visit us</h3><p>{settings.address}</p><a className="quiet-link" href={settings.addressUrl} target="_blank" rel="noopener noreferrer">Get directions →</a><Link className="quiet-link" href="/contact">Contact us →</Link></div></section>
   <section className="support-strip"><div className="fwb-container"><div><h2>Support your masjid</h2><p>Help sustain prayer, education and community programs.</p></div><Link className="fwb-button light-button" href="/donate">Donate <ArrowRight size={17}/></Link></div></section>
 </>;
}
