import PageHero from "@/components/page-hero";
import { getCachedSettings } from "@/lib/cached-content";
import { stripePaymentLink } from "@/config/fwb";
import DonateClient from "./donate-client";
import CommunityWidget from "@/components/community-widget";
import type { Metadata } from "next";
export const metadata: Metadata = {title:"Donate",description:"Support the Islamic Da’awa Center of Fort Walton Beach."};
export const dynamic = "force-dynamic";
export default async function DonatePage() {
  const settings = await getCachedSettings();
  return <><PageHero title="Give with purpose." intro="Your generosity helps sustain the masjid and the community we serve. Every contribution matters. May Allah accept your giving." slot="donate"/><div className="fwb-container fwb-section inner-page">
    <div className="two-col"><DonateClient oneTime={stripePaymentLink(settings.stripeOneTimeUrl)} monthly={stripePaymentLink(settings.stripeMonthlyUrl)}/><aside className="info-panel"><p className="hero-arabic dark" dir="rtl" lang="ar">مَّن ذَا الَّذِي يُقْرِضُ اللَّهَ قَرْضًا حَسَنًا</p><h2>Support your masjid</h2><p>“Who is it that would loan Allah a goodly loan?” — Qur’an 2:245</p><ul className="benefits"><li>Daily operations and maintenance</li><li>Islamic education and community programs</li><li>Keeping our masjid welcoming and accessible</li></ul><p>Do not enter card, bank or payment details into the preview. Use the currently available secure donation portal below.</p></aside></div>
    <section className="fwb-section" id="current-donation"><p className="eyebrow">Available now</p><h2>Make a real donation</h2><p className="intro">Use the masjid’s existing ConnectMazjid donation portal while Stripe is being configured.</p><CommunityWidget kind="donations" title="Current donation portal" height={650}/></section>
  </div></>;
}
