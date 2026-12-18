import PageHero from "@/components/page-hero";
import type { Metadata } from "next";
import Link from "next/link";
import CommunityWidget from "@/components/community-widget";
import { location, communityApp } from "@/config/fwb";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {title:"Prayer Times",description:"Official FWB Masjid daily Athan, Iqamah and Jumu’ah schedule."};
export default function PrayerTimesPage() { return <><PageHero title="Prayer times" intro="The masjid’s published Athan, Iqamah and Jumu’ah times. Times change with the season; use the live schedule below." slot="prayer"/><div className="fwb-container fwb-section inner-page">
<div className="two-col"><CommunityWidget kind="prayer-timing" title="Official Salah and Jumu’ah schedule" height={625} eager/><aside className="info-panel"><h2>Join us in prayer</h2><p>Find the published congregational schedule; contact the masjid to confirm building access.</p><h3>Our location</h3><p>{location.address}</p><a className="fwb-button solid" href={location.map} target="_blank" rel="noopener noreferrer">Directions ↗</a><h3>Stay updated</h3><a href={communityApp} target="_blank" rel="noopener noreferrer">ConnectMazjid mobile app ↗</a><Link href="/contact">Contact the masjid</Link></aside></div>
</div></> }
