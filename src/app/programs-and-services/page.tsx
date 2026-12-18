import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/page-hero";
import SiteMedia from "@/components/site-media";
import { getCachedPrograms,getCachedSettings } from "@/lib/cached-content";
export const metadata:Metadata={title:"Programs & services",description:"Qur’an study, regular classes, prayer, worship and community assistance at FWB Masjid.",alternates:{canonical:"/programs-and-services"}};
export const dynamic="force-dynamic";
export default async function ProgramsPage(){
 const [items,s]=await Promise.all([getCachedPrograms(),getCachedSettings()]);
 const programs=items.filter(p=>p.active);
 return <>
  <PageHero title="Programs & services" intro="Learning, worship and community support at FWB Masjid." slot="programs"/>
  <div className="fwb-container content-section merged-community">
   <nav className="section-jump-links" aria-label="Programs page sections"><a href="#programs">Regular programs</a><a href="#services">Community services</a><a href="#contact-team">Get in touch</a></nav>
   <section id="programs" className="merged-section merged-first-section" aria-labelledby="programs-heading">
    <div className="merged-section-heading"><h2 id="programs-heading">Regular programs &amp; classes</h2><Link className="quiet-link" href="/events">Upcoming events →</Link></div>
    {programs.length>0?<div className="merged-program-list">{programs.map(p=><article className={"merged-program"+(p.image?" has-program-image":"")} key={p.id}>
     {p.image&&<img className="merged-program-image" src={p.image} alt={p.title} loading="lazy"/>}
     <div className="merged-program-copy"><h3>{p.title}</h3>{p.schedule&&<p className="merged-schedule">{p.schedule}</p>}<p>{p.description}</p>{p.note&&<p className="merged-program-note">{p.note}</p>}</div>
    </article>)}</div>:<p>No programs currently listed.</p>}
   </section>
   <section id="services" className="merged-section" aria-labelledby="services-heading">
    <div className="merged-section-heading"><h2 id="services-heading">Community services</h2></div>
    <SiteMedia slot="services" className="merged-section-media"/>
    <div className="merged-service-grid">
      <article><h3>Prayer and worship</h3><p>Daily congregational prayers and Friday Jumu’ah.</p><Link className="quiet-link" href="/prayer-times">Prayer schedule →</Link></article>
      <article><h3>Islamic education</h3><p>Find Qur’an learning and other regular programs.</p><a className="quiet-link" href="#programs">Explore our classes →</a></article>
      <article><h3>Community assistance</h3><p>Contact the masjid to ask about available support and services.</p><Link className="quiet-link" href="/contact">Contact our team →</Link></article>
    </div>
   </section>
   <section id="contact-team" className="merged-visit"><div><h2>Get in touch</h2><p>{s.address}</p><p><a className="quiet-link" href={"mailto:"+s.email}>{s.email}</a>{s.phone&&<> · <a className="quiet-link" href={"tel:"+s.phone.replace(/[^+\d]/g,"")}>{s.phone}</a></>}</p></div><Link className="fwb-button solid" href="/contact">Ask about a program or service →</Link></section>
  </div>
 </>;
}
