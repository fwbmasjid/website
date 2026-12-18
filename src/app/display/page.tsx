import CommunityWidget from "@/components/community-widget";
import { getCachedSettings } from "@/lib/cached-content";
export const dynamic = "force-dynamic";
export default async function DisplayPage() {
 const s = await getCachedSettings();
 return <main className="fwb-display"><div><p className="eyebrow light">Islamic Da’awa Center of Fort Walton Beach</p><h1>FWB Masjid</h1><p className="hero-arabic" lang="ar" dir="rtl">إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَّوْقُوتًا</p><p>Prayer is prescribed for the believers at appointed times. (Qur’an 4:103)</p><p>{s.address}</p><p className="eyebrow light">Support your masjid</p><h2>fwbmasjid.org/donate</h2></div><CommunityWidget kind="prayer-timing" title="Live official prayer schedule" height={680} eager/></main>
}
