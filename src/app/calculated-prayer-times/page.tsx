import { getCachedPrayerTimes } from "@/lib/cached-content";
import PrayerTimesClient from "@/components/prayer-times-client";
import type { Metadata } from "next";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {title:"Calculated prayer estimates",robots:{index:false,follow:false}};
export default async function Page() {
 const t=await getCachedPrayerTimes();
 return <><p className="fwb-container preview-notice">Calculated estimates and manually managed iqamah schedule for staff reference. The main Prayer Times page uses the official published schedule.</p><PrayerTimesClient prayerTimes={t.prayerTimes} jamaatTimes={t.jamaatTimes} jumuah={t.jumuah}/></>
}
