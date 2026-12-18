import Link from "next/link";
import { getCachedPrayerTimes } from "@/lib/cached-content";
import { fmt12From24, maghribIqamaLabel } from "@/lib/time";
import { masjid } from "@/config/masjid";

const prayers = [["fajr","Fajr"],["dhuhr","Dhuhr"],["asr","Asr"],["maghrib","Maghrib"],["isha","Isha"]] as const;

export default async function PrayerSchedule({ compact = false, hideFriday = false }: {compact?: boolean;hideFriday?:boolean}) {
  const {prayerTimes, jamaatTimes} = await getCachedPrayerTimes();
  const date = new Intl.DateTimeFormat("en-US",{timeZone:masjid.timezone,weekday:"long",month:"long",day:"numeric"}).format(new Date());
  return <section className={"prayer-schedule"+(compact?" prayer-compact":"")} aria-label="Today's prayer schedule">
    <div className="prayer-heading"><div><h2>Today's prayer times</h2><p>{date} · Central Time</p></div>{compact && <Link className="quiet-link" href="/prayer-times">Full schedule →</Link>}</div>
    <div className="prayer-table-wrap">
      <table className="prayer-table">
        <thead><tr><th scope="col">Prayer</th><th scope="col">Adhan</th><th scope="col">Iqamah</th></tr></thead>
        <tbody>{prayers.map(([key,name])=><tr key={key}><th scope="row">{name}</th><td>{prayerTimes[key]}</td><td>{key==="maghrib"?maghribIqamaLabel(jamaatTimes):fmt12From24(jamaatTimes[key])}</td></tr>)}</tbody>
      </table>
    </div>
    <p className="sunrise-label">Sunrise <strong>{prayerTimes.sunrise}</strong></p>{!hideFriday&&<div className="prayer-friday"><strong>Friday prayer</strong>{jamaatTimes.jummah.map((j,i)=><p key={i}>{jamaatTimes.jummah.length>1?"Jumu’ah "+(i+1)+" · ":""}Khutbah {fmt12From24(j.khutbah)} <span>·</span> Salah {fmt12From24(j.salah)}</p>)}</div>}
    <p className="prayer-note">Adhan times are calculated locally. {jamaatTimes.updatedAt ? "Iqamah times are maintained by the masjid." : "Please confirm the saved iqamah schedule with the masjid."}</p>
  </section>;
}
