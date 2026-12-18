import PageHero from "@/components/page-hero";
import type { Metadata } from "next";
import Link from "next/link";
import { getCachedBoard,getCachedSettings } from "@/lib/cached-content";
export const metadata:Metadata={title:"About us",description:"Learn about the Islamic Da’awa Center of Fort Walton Beach."};
export const dynamic="force-dynamic";
export default async function AboutPage(){
 const [board,s]=await Promise.all([getCachedBoard(),getCachedSettings()]);
 return <><PageHero title="About our masjid" intro="Islamic Da’awa Center of Fort Walton Beach" slot="about"/><div className="fwb-container content-section">
 <section className="about-layout"><div><h2>Our mission</h2><p>{s.missionText}</p><Link className="quiet-link" href="/programs">Programs and classes →</Link></div><blockquote className="verse-block"><p className="arabic-text" lang="ar" dir="rtl">وَاللَّهُ يَدْعُو إِلَىٰ دَارِ السَّلَامِ</p><p>“And Allah invites to the Home of Peace.”</p><cite>Qur’an 10:25</cite></blockquote></section>
 {board.length>0&&<section className="home-section" id="leadership"><div className="home-section-header"><h2>Our leadership</h2><Link href="/board" className="quiet-link">Meet the team →</Link></div><div className="leadership-list">{board.map(person=><article key={person.id}>{person.image&&<img className="portrait" src={person.image} alt={person.name} loading="lazy"/>}<div><h3>{person.name}</h3><p>{person.role}</p>{person.biography&&<Link href="/board" className="quiet-link">Biography →</Link>}</div></article>)}</div></section>}
 {s.projectTitle&&<section className="home-section"><h2>{s.projectTitle}</h2><p>{s.projectDescription}</p>{s.projectUrl&&<a className="quiet-link" href={s.projectUrl}>Support this campaign →</a>}</section>}
 <section className="content-tail"><div><h2>Visit us</h2><p>{s.address}</p></div><a className="fwb-button solid" href={s.addressUrl} target="_blank" rel="noopener noreferrer">Directions →</a><Link className="quiet-link" href="/contact">Contact us →</Link></section>
 </div></>;
}
