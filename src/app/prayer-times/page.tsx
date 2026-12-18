import type { Metadata } from "next";
import Link from "next/link";
import CommunityWidget from "@/components/community-widget";
import { location, communityApp } from "@/config/fwb";
export const metadata: Metadata = {title:"Prayer Times",description:"Official FWB Masjid daily Athan, Iqamah and Jumu’ah schedule."};
export default function PrayerTimesPage() { return <div className="fwb-container fwb-section inner-page">
  <p className="eyebrow">Daily worship</p><h1>Prayer times</h1><p className="intro">The masjid's published Athan, Iqamah and Jumu’ah times. Times change with the season; please use the live schedule below.</p>
  <div className="two-col"><CommunityWidget kind="prayer-timing" title="Official Salah and Jumu’ah schedule" height={625} eager/><aside className="info-panel"><h2>Join us in prayer</h2><p>All five daily prayers and Friday Jumu’ah.</p><h3>Our location</h3><p>{location.address}</p><a className="fwb-button solid" href={location.map} target="_blank" rel="noopener noreferrer">Directions ↗</a><h3>Stay updated</h3><a href={communityApp} target="_blank" rel="noopener noreferrer">ConnectMazjid mobile app ↗</a><Link href="/contact">Contact the masjid</Link></aside></div>
</div> }
