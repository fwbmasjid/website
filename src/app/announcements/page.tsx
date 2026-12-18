import type { Metadata } from "next";
import PageHero from "@/components/page-hero";
import CommunityWidget from "@/components/community-widget";
import { store } from "@/lib/store";
import { todayISOInTZ } from "@/lib/time";
import { masjid } from "@/config/masjid";
export const metadata: Metadata = {title:"Announcements",description:"Latest community notices and updates at FWB Masjid."};
export const dynamic = "force-dynamic";
export default async function AnnouncementsPage() {
 const today = todayISOInTZ(masjid.timezone);
 const notices=(await store.getAnnouncements(true)).filter(a=>a.active!==false && (!a.expiresOn || a.expiresOn>=today));
 return <><PageHero title="Announcements" intro="Stay informed about the latest news, prayer schedule changes and community activities." slot="announcements"/>
 <section className="fwb-container fwb-section">
 {notices.length>0 && <><div className="section-intro"><h2>Community notices</h2></div><div className="feature-grid event-grid">{notices.map(a=><article key={a.id}>{a.image&&<img className="item-photo" src={a.image} alt={a.title} loading="lazy"/>}{a.priority==="urgent"&&<p className="urgent">Important notice</p>}<h3>{a.title}</h3><p style={{whiteSpace:"pre-wrap"}}>{a.body}</p></article>)}</div></>}
 <div className="section-intro" style={{marginTop:32}}><h2>Official updates</h2></div><CommunityWidget kind="announcement" title="Official announcements" height={500}/>
 </section></>;
}
