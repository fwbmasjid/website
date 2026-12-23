/* eslint-disable @next/next/no-img-element -- validated same-origin photos, no paid image optimization */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { publicCampaigns } from "@/lib/campaign-server";
import { money, validSlug } from "@/lib/campaign-data";
import { stripeConfig } from "@/lib/stripe-server";
import { store } from "@/lib/store";
import { LINKS } from "@/lib/stripe-data";
import EmbeddedDonation from "../../donate/embedded-donation";
import CampaignProgress from "@/components/campaign-progress";

export const dynamic="force-dynamic";
type Props={params:Promise<{slug:string}>};
async function find(slug:string) {
  if(!validSlug(slug))return undefined;
  return (await publicCampaigns()).find(c=>c.slug===slug);
}
export async function generateMetadata({params}:Props):Promise<Metadata> {
  const c=await find((await params).slug);
  if(!c)return {title:"Fundraiser not found",robots:{index:false,follow:false}};
  return {title:c.title,description:c.description.slice(0,160),alternates:{canonical:"/fundraisers/"+c.slug},openGraph:{title:c.title,description:c.description.slice(0,160),url:"/fundraisers/"+c.slug,...(c.image?{images:[c.image]}:{})}};
}
export default async function CampaignPage({params}:Props) {
  const c=await find((await params).slug);
  if(!c)notFound();
  const cfg=stripeConfig(),settings=await store.getSettings();
  const accepting=c.status==="published"&&cfg.embeddedReady&&settings.stripeOneTimeUrl===LINKS.once.url;
  return <section className="fwb-container content-section">
    <Link href="/fundraisers" className="quiet-link">All fundraisers</Link>
    <h1 style={{margin:"14px 0 22px"}}>{c.title}</h1>
    <div className="two-col">
      <article>
        {c.image&&<>{/* Photos are validated, same-origin uploads. */}
        <img src={c.image} alt={c.title} style={{width:"100%",maxHeight:420,objectFit:"cover",marginBottom:24}}/></>}
        <p style={{whiteSpace:"pre-wrap",lineHeight:1.8}}>{c.description}</p>
        <p className="small">Islamic Da’awa Center of Fort Walton Beach · 300 South Ave, Fort Walton Beach, FL</p>
      </article>
      <aside className="donation-form">
        <CampaignProgress campaign={c}/>
        {accepting?<><h2>Give to this fundraiser</h2><EmbeddedDonation publishableKey={cfg.publishable} monthly={[]} campaignSlug={c.slug}/></>:<p>{c.status==="closed"?"This fundraiser is closed. Thank you for your support!":"Online giving is temporarily unavailable."} <Link href="/contact" className="quiet-link">Contact the masjid</Link> for assistance.</p>}
        <p className="small">Goal: {money(c.goal)}. Progress includes verified online and recorded cash/check gifts, less refunds and excluded disputed payments, before processing fees.</p>
      </aside>
    </div>
  </section>;
}
