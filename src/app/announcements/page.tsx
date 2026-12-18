import type { Metadata } from "next";
import PageHero from "@/components/page-hero";
import { store } from "@/lib/store";
import { todayISOInTZ } from "@/lib/time";
import { masjid } from "@/config/masjid";
export const metadata: Metadata={title:"Announcements",description:"Community notices and updates at FWB Masjid."};
export const dynamic="force-dynamic";
export default async function AnnouncementsPage(){
 const today=todayISOInTZ(masjid.timezone);
 const notices=(await store.getAnnouncements(true)).filter(a=>a.active!==false&&(!a.expiresOn||a.expiresOn>=today));
 return <><PageHero title="Announcements" slot="announcements"/><section className="fwb-container content-section"><div className="editorial-list">{notices.map(a=><article className="editorial-item" key={a.id}>{a.image&&<img className="editorial-image" src={a.image} alt={a.title} loading="lazy"/>}<div><h2 className={a.priority==="urgent"?"urgent":""}>{a.title}</h2><p style={{whiteSpace:"pre-wrap"}}>{a.body}</p></div></article>)}</div>{notices.length===0&&<p className="empty-message">No current announcements.</p>}</section></>;
}
