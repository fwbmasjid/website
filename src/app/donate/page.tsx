import PageHero from "@/components/page-hero";
import { getCachedSettings } from "@/lib/cached-content";
import { stripePaymentLink } from "@/config/fwb";
import DonateClient from "./donate-client";
import type { Metadata } from "next";
import Link from "next/link";
export const metadata:Metadata={title:"Donate",description:"Support the Islamic Da’awa Center of Fort Walton Beach."};
export const dynamic="force-dynamic";
export default async function DonatePage(){
 const s=await getCachedSettings();
 const oneTime=stripePaymentLink(s.stripeOneTimeUrl);
 const monthly=[
   {amount:25, url:stripePaymentLink(s.stripeMonthly25Url)},
   {amount:50, url:stripePaymentLink(s.stripeMonthly50Url)},
   {amount:100, url:stripePaymentLink(s.stripeMonthly100Url)},
 ].flatMap(({amount,url})=>url?[{amount,url}]:[]);
 const legacyMonthly=stripePaymentLink(s.stripeMonthlyUrl);
 return <><PageHero title="Donate" intro="Support worship, education and community service at the masjid." slot="donate"/><section className="fwb-container content-section two-col"><DonateClient oneTime={oneTime} monthly={monthly} legacyMonthly={legacyMonthly}/><aside className="plain-aside"><h2>Your support matters</h2><ul className="benefits"><li>Daily operations and maintenance</li><li>Islamic education and community programs</li><li>Keeping the masjid accessible</li></ul><blockquote className="verse-block"><p className="arabic-text" dir="rtl" lang="ar">مَّن ذَا الَّذِي يُقْرِضُ اللَّهَ قَرْضًا حَسَنًا</p><p>“Who is it that would loan Allah a goodly loan?”</p><cite>Qur’an 2:245</cite></blockquote>{!oneTime&&!monthly.length&&!legacyMonthly&&<p>Online payments are not yet available. <Link className="quiet-link" href="/contact">Contact the masjid</Link> to ask about giving in person.</p>}</aside></section></>;
}
