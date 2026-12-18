import type { Metadata } from "next";
import PageHero from "@/components/page-hero";
import { getCachedBoard } from "@/lib/cached-content";
import Link from "next/link";
export const metadata:Metadata={title:"Leadership",description:"Leadership of the Islamic Da’awa Center of Fort Walton Beach."};
export const dynamic="force-dynamic";
export default async function BoardPage(){
 const board=await getCachedBoard();
 return <><PageHero title="Leadership" slot="board"/><section className="fwb-container content-section"><div className="leadership-list">{board.map(person=><article key={person.id}>{person.image&&<img className="portrait" src={person.image} alt={person.name} loading="lazy"/>}<div><h2>{person.name}</h2><p>{person.role}</p>{person.biography&&<p className="board-biography">{person.biography}</p>}</div></article>)}</div>{board.length===0&&<p>Leadership information will be published here.</p>}<Link className="quiet-link" href="/contact">Contact the masjid →</Link></section></>;
}
