import PageHero from "@/components/page-hero";
import SiteMedia from "@/components/site-media";
import type { Metadata } from "next";
import Link from "next/link";
import { getCachedBoard,getCachedSettings } from "@/lib/cached-content";
export const metadata:Metadata={title:"About us & leadership",description:"Our mission, imam and leadership at the Islamic Da’awa Center of Fort Walton Beach.",alternates:{canonical:"/about"}};
export const dynamic="force-dynamic";
export default async function AboutPage(){
 const [board,s]=await Promise.all([getCachedBoard(),getCachedSettings()]);
 return <>
  <PageHero title="About us" intro="Islamic Da’awa Center of Fort Walton Beach" slot="about"/>
  <div className="fwb-container content-section merged-community">
   <nav className="section-jump-links" aria-label="About page sections"><a href="#mission">Our mission</a><a href="#leadership">Leadership</a><a href="#visit">Visit us</a></nav>
   <section id="mission" className="merged-mission" aria-labelledby="mission-heading">
    <div><h2 id="mission-heading">Our mission</h2><p>{s.missionText}</p><Link className="quiet-link" href="/programs-and-services">Explore programs &amp; services →</Link></div>
    <blockquote className="verse-block"><p className="arabic-text" lang="ar" dir="rtl">وَاللَّهُ يَدْعُو إِلَىٰ دَارِ السَّلَامِ</p><p>“And Allah invites to the Home of Peace.”</p><cite>Qur’an 10:25</cite></blockquote>
   </section>
   <section id="leadership" className="merged-section" aria-labelledby="leadership-heading">
    <div className="merged-section-heading"><h2 id="leadership-heading">Our leadership</h2><Link href="/contact" className="quiet-link">Contact the masjid →</Link></div>
    <SiteMedia slot="board" className="merged-section-media"/>
    {board.length>0?<div className="merged-leadership">{board.map(person=><article className={"merged-person"+(person.biography?" merged-person-feature":"")+(person.image?" has-portrait":"")} key={person.id}>
     {person.image&&<img className="merged-portrait" src={person.image} alt={person.name} loading="lazy"/>}
     <div className="merged-person-copy"><p className="merged-role">{person.role}</p><h3>{person.name}</h3>{person.biography&&<p className="merged-biography">{person.biography}</p>}</div>
    </article>)}</div>:<p>Leadership information will be published here.</p>}
   </section>
   {s.projectTitle&&<section className="merged-section"><h2>{s.projectTitle}</h2><p>{s.projectDescription}</p>{s.projectUrl&&<a className="quiet-link" href={s.projectUrl}>Support this campaign →</a>}</section>}
   <section className="merged-visit" id="visit"><div><h2>Visit us</h2><p>{s.address}</p></div><div className="merged-actions"><a className="fwb-button solid" href={s.addressUrl} target="_blank" rel="noopener noreferrer">Get directions →</a><Link className="quiet-link" href="/contact">Contact us →</Link></div></section>
  </div>
 </>;
}
