import Link from "next/link";
import { ArrowRight, MapPin, Clock, HeartHandshake, CalendarDays, Users, Navigation } from "lucide-react";
import SiteMedia from "@/components/site-media";
import PrayerSchedule from "@/components/prayer-schedule";
import { getCachedSettings, getCachedPrograms, getCachedJamaat, getCachedEvents } from "@/lib/cached-content";
import { DEFAULT_HERO_TEXT } from "@/lib/site-defaults";
import { store } from "@/lib/store";
import { activeCampaigns } from "@/lib/campaign-server";
import CampaignProgress from "@/components/campaign-progress";
import { todayISOInTZ, fmt12From24 } from "@/lib/time";
import { masjid } from "@/config/masjid";

export const dynamic = "force-dynamic";
export default async function HomePage() {
 const [settings,programs,announcements,jamaat,events,campaigns] = await Promise.all([getCachedSettings(),getCachedPrograms(),store.getAnnouncements(true),getCachedJamaat(),getCachedEvents(),activeCampaigns()]);
 const today=todayISOInTZ(masjid.timezone);
 const notices=announcements.filter(a=>a.active!==false&&(!a.expiresOn||a.expiresOn>=today));
 const upcoming=events.filter(e=>e.date>=today).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,3);
 return <>
   <section className="coastal-hero">
    <div className="coastal-hero-art" aria-hidden="true"/>
    <div className="fwb-container coastal-hero-inner">
     <p className="arabic-text coastal-greeting" lang="ar" dir="rtl">السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ</p>
     <h1>Fort Walton Beach<br/><span>Masjid &amp; Islamic Center</span></h1>
     <p>{settings.heroText||DEFAULT_HERO_TEXT}</p>
     <div className="home-actions"><Link className="fwb-button coastal-gold" href="/prayer-times"><Clock size={18}/> Prayer times</Link><Link className="fwb-button coastal-outline" href="/donate"><HeartHandshake size={19}/> Donate now</Link></div>
    </div>
   </section>
   <section className="fwb-container coastal-bento" aria-label="Prayer times and giving">
     <PrayerSchedule compact hideFriday/>
     <div className="coastal-middle">
       <SiteMedia slot="home" className="coastal-photo"/>
       <article className="coastal-card friday-card"><CalendarDays size={25} aria-hidden="true"/><h2>Jumu’ah prayer</h2>
       {jamaat.jummah.map((j,i)=><div className="friday-time" key={i}><span>{jamaat.jummah.length>1?`Jumu’ah ${i+1} · `:""}Khutbah</span><strong>{fmt12From24(j.khutbah)}</strong><span>Salah {fmt12From24(j.salah)}</span></div>)}
       <a className="quiet-link" href={settings.addressUrl} target="_blank" rel="noopener noreferrer"><MapPin size={15}/> {settings.jumuahLocation||settings.address}</a></article>
     </div>
     <article className="coastal-card coastal-give"><HeartHandshake size={28} aria-hidden="true"/><h2>Support the masjid</h2><p>Help sustain daily prayer, education and community services.</p>
       <div className="coastal-verse"><p className="arabic-text" dir="rtl" lang="ar">مَّن ذَا الَّذِي يُقْرِضُ اللَّهَ قَرْضًا حَسَنًا</p><p>“Who is it that would loan Allah a goodly loan?”</p><small>Qur’an 2:245</small></div>
       <Link className="fwb-button solid full" href="/donate">Make a donation <ArrowRight size={17}/></Link>
     </article>
   </section>
   {campaigns.length>0&&<section className="fwb-container home-section"><div className="home-section-header"><h2>Support a Masjid project</h2><Link className="quiet-link" href="/fundraisers">All fundraisers <ArrowRight size={16}/></Link></div><div className="coastal-card-grid">{campaigns.map(c=><article className="coastal-card program-card" key={c.slug}><div className="program-content"><h3>{c.title}</h3><CampaignProgress campaign={c}/><Link className="fwb-button solid" href={"/fundraisers/"+c.slug}>Donate to this project</Link></div></article>)}</div></section>}
   <section className="coastal-programs"><div className="fwb-container home-section">
     <div className="home-section-header"><h2>Programs, school &amp; events</h2><Link className="quiet-link" href="/programs-and-services">Programs &amp; services <ArrowRight size={16}/></Link></div>
     <div className="coastal-card-grid">{programs.filter(p=>p.active).map(p=><article key={p.id} className="coastal-card program-card">{p.image?<img className="program-photo" src={p.image} alt={p.title} loading="lazy"/>:null}<div className="program-content"><p className="editorial-meta">{p.schedule}</p><h3>{p.title}</h3><p>{p.description}</p>{p.note&&<p className="small">{p.note}</p>}</div></article>)}</div>
     {upcoming.length>0&&<div className="coastal-events"><h3>Upcoming events</h3>{upcoming.map(e=><Link href="/events" key={e.id} className="coastal-event"><CalendarDays size={19}/><span><strong>{e.title}</strong><small>{e.date}</small></span><ArrowRight size={17}/></Link>)}</div>}
     <div className="simple-links"><Link href="/events">Events <ArrowRight size={17}/></Link><Link href="/programs-and-services#services">Community services <ArrowRight size={17}/></Link></div>
   </div></section>
   {notices.length>0&&<section className="notice-section"><div className="fwb-container home-section"><div className="home-section-header"><h2>Announcements</h2><Link className="quiet-link" href="/announcements">All announcements <ArrowRight size={16}/></Link></div><div className="coastal-card-grid">{notices.slice(0,3).map(a=><article className="coastal-card program-card" key={a.id}>{a.image&&<img className="program-photo" src={a.image} alt={a.title} loading="lazy"/>}<div className="program-content"><h3 className={a.priority==="urgent"?"urgent":""}>{a.title}</h3><p style={{whiteSpace:"pre-wrap"}}>{a.body}</p></div></article>)}</div></div></section>}
   <section className="fwb-container coastal-community home-section"><article className="coastal-card community-card"><Users size={25}/><h2>About our masjid</h2><p>{settings.missionText}</p><Link href="/about" className="quiet-link">Learn more about us <ArrowRight size={16}/></Link><Link href="/about#leadership" className="quiet-link">Meet our leadership <ArrowRight size={16}/></Link></article><article className="coastal-card visit-card"><MapPin size={26}/><h2>Visit FWB Masjid</h2><p>{settings.address}</p><a className="fwb-button solid" href={settings.addressUrl} target="_blank" rel="noopener noreferrer"><Navigation size={17}/> Get directions</a><Link className="quiet-link" href="/contact">Contact us <ArrowRight size={16}/></Link></article></section>
 </>;
}
