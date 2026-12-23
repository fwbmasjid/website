import PageHero from "@/components/page-hero";
import { getCachedSettings } from "@/lib/cached-content";
import { stripePaymentLink } from "@/config/fwb";
import DonateClient from "./donate-client";
import EmbeddedDonation from "./embedded-donation";
import { stripeConfig } from "@/lib/stripe-server";
import { LINKS } from "@/lib/stripe-data";
import type { Metadata } from "next";
import Link from "next/link";
import { activeCampaigns } from "@/lib/campaign-server";
import CampaignProgress from "@/components/campaign-progress";
export const metadata:Metadata={title:"Donate",description:"Support the Islamic Da’awa Center of Fort Walton Beach."};
export const dynamic="force-dynamic";
export default async function DonatePage(){
 const [s,campaigns]=await Promise.all([getCachedSettings(),activeCampaigns()]);
 const oneTime=stripePaymentLink(s.stripeOneTimeUrl);
 const monthly=[
   {amount:25, url:stripePaymentLink(s.stripeMonthly25Url)},
   {amount:50, url:stripePaymentLink(s.stripeMonthly50Url)},
   {amount:100, url:stripePaymentLink(s.stripeMonthly100Url)},
 ].flatMap(({amount,url})=>url?[{amount,url}]:[]);
 const legacyMonthly=stripePaymentLink(s.stripeMonthlyUrl);
 const cfg=stripeConfig();
 const embeddedOne=oneTime===LINKS.once.url?oneTime:undefined;
 const embeddedMonthly=monthly.filter(m=>LINKS[m.amount as 25|50|100]?.url===m.url);
 const useEmbedded=cfg.embeddedReady&&(!!embeddedOne||embeddedMonthly.length>0);
 return <><PageHero title="Donate" intro="Support worship, education and community service at the masjid." slot="donate"/><section className="fwb-container content-section two-col">{useEmbedded?<div className="donation-form"><div className="donation-title"><h2>Make a donation</h2></div><EmbeddedDonation publishableKey={cfg.publishable} oneTime={embeddedOne} monthly={embeddedMonthly}/>{((oneTime&&!embeddedOne)||monthly.length!==embeddedMonthly.length||legacyMonthly)&&<DonateClient oneTime={embeddedOne?undefined:oneTime} monthly={monthly.filter(m=>!embeddedMonthly.includes(m))} legacyMonthly={legacyMonthly}/>}</div>:<DonateClient oneTime={oneTime} monthly={monthly} legacyMonthly={legacyMonthly}/>}<aside className="plain-aside">{campaigns.length>0&&<section><h2>Current fundraisers</h2>{campaigns.map(c=><article key={c.slug}><h3>{c.title}</h3><CampaignProgress campaign={c}/><Link className="fwb-button solid" href={"/fundraisers/"+c.slug}>Support this fundraiser</Link></article>)}</section>}<h2>Your support matters</h2><ul className="benefits"><li>Daily operations and maintenance</li><li>Islamic education and community programs</li><li>Keeping the masjid accessible</li></ul><blockquote className="verse-block"><p className="arabic-text" dir="rtl" lang="ar">مَّن ذَا الَّذِي يُقْرِضُ اللَّهَ قَرْضًا حَسَنًا</p><p>“Who is it that would loan Allah a goodly loan?”</p><cite>Qur’an 2:245</cite></blockquote>{!oneTime&&!monthly.length&&!legacyMonthly&&<p>Online payments are not yet available. <Link className="quiet-link" href="/contact">Contact the masjid</Link> to ask about giving in person.</p>}</aside></section></>;
}
