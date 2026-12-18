import type { Metadata } from "next";
import PageHero from "@/components/page-hero";
import CommunityWidget from "@/components/community-widget";
import { getCachedBoard } from "@/lib/cached-content";
export const metadata: Metadata = {title:"Our leadership",description:"Meet the leadership serving the Islamic Da’awa Center of Fort Walton Beach."};
export const dynamic = "force-dynamic";
export default async function BoardPage(){const board = await getCachedBoard();return <>
<PageHero title="Our leadership" intro="Meet the people who serve our masjid and support the community." slot="board"/>
<section className="fwb-container fwb-section">
  {board.length > 0 && <><div className="section-intro"><h2>Masjid team</h2></div><div className="leadership-grid">{board.map(person=><article key={person.id}>{person.image ? <img className="portrait" src={person.image} alt={person.name} loading="lazy"/> : <div className="portrait placeholder" aria-hidden>{person.name.split(/\s+/).map(w=>w[0]).slice(0,2).join("")}</div>}<h3>{person.name}</h3><p>{person.role}</p></article>)}</div></>}
  <div className="section-intro" style={{marginTop:40}}><h2>Official leadership directory</h2></div>
  <CommunityWidget kind="boardmembers" title="Official board members" height={520}/>
</section></>;}
