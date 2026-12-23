/* eslint-disable @next/next/no-img-element -- validated same-origin photos, no paid image optimization */
import Link from "next/link";
import PageHero from "@/components/page-hero";
import CampaignProgress from "@/components/campaign-progress";
import { publicCampaigns } from "@/lib/campaign-server";
export const dynamic="force-dynamic";
export const metadata={title:"Fundraisers",description:"Support the Masjid’s community projects and fundraising campaigns."};
export default async function Fundraisers(){
 const items=await publicCampaigns();
 return <><PageHero title="Fundraisers" intro="Help care for our Masjid and community." slot="donate"/>
 <section className="fwb-container content-section">
 {!items.length?<p>No fundraisers are published yet. <Link href="/donate" className="quiet-link">Support our general fund</Link>.</p>:<div className="coastal-card-grid">{items.map(c=><article className="coastal-card program-card" key={c.slug}>
 {c.image&&<>{/* Photos are validated, same-origin uploads. */}
        <img className="program-photo" src={c.image} alt="" loading="lazy"/></>}
 <div className="program-content"><h2>{c.title}</h2><p>{c.description.slice(0,180)}{c.description.length>180?"…":""}</p><CampaignProgress campaign={c}/><Link className="fwb-button solid" href={"/fundraisers/"+c.slug}>{c.status==="closed"?"View fundraiser":"Support this fundraiser"}</Link></div></article>)}</div>}
 </section></>;
}
