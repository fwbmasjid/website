import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/page-hero";
import CommunityWidget from "@/components/community-widget";
import { getCachedPrograms } from "@/lib/cached-content";
export const metadata: Metadata = {title:"Programs & classes",description:"Explore Islamic education, Qur’an study and community programs at FWB Masjid."};
export const dynamic = "force-dynamic";
export default async function ProgramsPage() {
  const programs = (await getCachedPrograms()).filter(p=>p.active);
  return <><PageHero title="Programs & classes" intro="Learn, grow in faith, and connect with our community through regular programs." slot="programs"/>
  <section className="fwb-container fwb-section">
    {programs.length>0 && <><div className="section-intro"><h2>Regular programs</h2></div><div className="feature-grid event-grid">{programs.map(p=><article key={p.id}>{p.image && <img className="item-photo" src={p.image} alt={p.title} loading="lazy"/>}<p className="eyebrow">{p.schedule}</p><h3>{p.title}</h3><p>{p.description}</p>{p.note&&<p className="small">{p.note}</p>}</article>)}</div></>}
    <div className="section-intro" style={{marginTop:40}}><h2>Official program listings</h2><p>Live listings and registration information from the masjid.</p></div>
    <CommunityWidget kind="programs" title="Official program listings" height={520}/>
    <div className="section-intro" style={{marginTop:32}}><p>Questions about a program? We’re happy to help.</p><Link href="/contact" className="fwb-button solid">Contact us</Link></div>
  </section></>;
}
