import PageHero from "@/components/page-hero";
import type { Metadata } from "next";
import Link from "next/link";
import PrayerSchedule from "@/components/prayer-schedule";
import { getCachedSettings } from "@/lib/cached-content";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {title:"Prayer Times",description:"Daily Adhan, Iqamah and Jumu’ah schedule for FWB Masjid."};
export default async function PrayerTimesPage() {
 const settings=await getCachedSettings();
 return <><PageHero title="Prayer times" intro="Daily prayers and Friday Jumu’ah in Fort Walton Beach." slot="prayer"/><section className="fwb-container content-section two-col"><PrayerSchedule/><aside className="plain-aside"><h2>Visit for prayer</h2><p>{settings.address}</p><a className="fwb-button solid" href={settings.addressUrl} target="_blank" rel="noopener noreferrer">Get directions →</a><h3>Questions about prayer times?</h3><p>For changes to the congregational schedule or building access, contact the masjid.</p><Link className="quiet-link" href="/contact">Contact us →</Link></aside></section></>;
}
