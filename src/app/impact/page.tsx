import PageHero from "@/components/page-hero";
import type { Metadata } from "next";
import Link from "next/link";
import {getCachedImpact} from "@/lib/cached-content";
export const metadata:Metadata={title:"Our Impact",description:"Community programs and published updates from FWB Masjid."};
export const dynamic="force-dynamic";
export default async function ImpactPage(){
 const items=await getCachedImpact();
 return <><PageHero title="Our impact" slot="impact"/><section className="fwb-container content-section"><div className="editorial-list">{items.map(i=><article className="editorial-item" key={i.id}>{i.image&&<img src={i.image} alt={i.title} className="editorial-image" loading="lazy"/>}<div>{i.count&&<p className="impact-count">{i.count}</p>}<h2>{i.title}</h2><p style={{whiteSpace:"pre-wrap"}}>{i.description}</p></div></article>)}</div>{items.length===0&&<p>Community impact updates will appear here when published.</p>}<div className="content-tail"><Link href="/donate" className="fwb-button solid">Support the masjid</Link></div></section></>;
}
