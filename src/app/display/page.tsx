import { getMediaPlacements } from "@/lib/media-store";
import SiteMedia from "@/components/site-media";
import PrayerSchedule from "@/components/prayer-schedule";
import { getCachedSettings } from "@/lib/cached-content";
export const dynamic = "force-dynamic";
export default async function DisplayPage() {
 const [s,media]=await Promise.all([getCachedSettings(),getMediaPlacements()]);
 return <main className="fwb-display"><div>{media.logo&&<img src={media.logo.url} alt={media.logo.alt} style={{height:72,width:"auto",marginBottom:24}}/>}<h1>Islamic Da’awa Center</h1><h2>Fort Walton Beach</h2><SiteMedia slot="display"/><p className="hero-arabic" lang="ar" dir="rtl">إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَّوْقُوتًا</p><p>Prayer is prescribed for the believers at appointed times. (Qur’an 4:103)</p><p>{s.address}</p><p>fwbmasjid.org</p></div><PrayerSchedule/></main>
}
