import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/page-hero";
import { getCachedPrograms } from "@/lib/cached-content";
export const metadata:Metadata={title:"Programs & classes",description:"Qur’an study and community programs at FWB Masjid."};
export const dynamic="force-dynamic";
export default async function ProgramsPage(){
 const programs=(await getCachedPrograms()).filter(p=>p.active);
 return <><PageHero title="Programs & classes" intro="Regular opportunities for learning and worship." slot="programs"/><section className="fwb-container content-section"><div className="editorial-list">{programs.map(p=><article className="editorial-item" key={p.id}>{p.image&&<img className="editorial-image" src={p.image} alt={p.title} loading="lazy"/>}<div><p className="editorial-meta">{p.schedule}</p><h2>{p.title}</h2><p>{p.description}</p>{p.note&&<p className="small">{p.note}</p>}</div></article>)}</div>{programs.length===0&&<p>No programs currently listed.</p>}<div className="content-tail"><Link className="quiet-link" href="/contact">Ask about a program →</Link><Link className="quiet-link" href="/events">Upcoming events →</Link></div></section></>;
}
