import { getMediaPlacements } from "@/lib/media-store";
import SiteMedia from "@/components/site-media";
import CommunityWidget from "@/components/community-widget";
import { getCachedSettings } from "@/lib/cached-content";
export const dynamic = "force-dynamic";
export default async function DisplayPage() {
 const [s, media] = await Promise.all([getCachedSettings(),getMediaPlacements()]);
 return <main className="fwb-display"><div>{media.logo && <img src={media.logo.url} alt={media.logo.alt} style={{height:72,width:"auto",marginBottom:24}}/>}<p className="eyebrow light">Islamic Da’awa Center of Fort Walton Beach</p><h1>FWB Masjid</h1><SiteMedia slot="display"/>
<p className="hero-arabic" lang="ar" dir="rtl">إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَّوْقُوتًا</p><p>Prayer is prescribed for the believers at appointed times. (Qur’an 4:103)</p><p>{s.address}</p><p className="eyebrow light">Support your masjid</p><h2>fwbmasjid.org/donate</h2></div><CommunityWidget kind="prayer-timing" title="Live official prayer schedule" height={680} eager/></main>
}
