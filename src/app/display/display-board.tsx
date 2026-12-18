"use client";
import { useEffect, useMemo, useState } from "react";
import { brandLogo } from "@/lib/brand";
import { masjid } from "@/config/masjid";
import { calculateAdhanForDay } from "@/lib/prayer-calculation";
import { addDays, fmt12From24, fmtDateTime12, todayISOInTZ } from "@/lib/time";
import { DISPLAY_PRAYERS, displayCountdown, isDisplaySchedule, nextDisplayAdhan } from "@/lib/display-model";
import type { JamaatTimes, JummahSlot } from "@/lib/jamaat";
import { isUploadUrl, type MediaPlacement, type MediaPlacements } from "@/lib/media";

const dateFormat=new Intl.DateTimeFormat("en-US",{timeZone:masjid.timezone,weekday:"long",month:"long",day:"numeric",year:"numeric"});
const clockFormat=new Intl.DateTimeFormat("en-US",{timeZone:masjid.timezone,hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:true});
const fmt=(d:Date)=>fmtDateTime12(d,masjid.timezone);
const label=(key:string)=>DISPLAY_PRAYERS.find(p=>p[0]===key)?.[1]||key;
function mediaForDisplay(value:unknown):MediaPlacements {
  if(!value||typeof value!=="object")return {};
  const source=value as Record<string,unknown>,result:MediaPlacements={};
  for(const slot of ["logo","display"] as const){
    const item=source[slot] as MediaPlacement|undefined;
    if(item&&isUploadUrl(item.url)&&typeof item.alt==="string")result[slot]=item;
  }
  return result;
}
function ClockValue({value,className=""}:{value:string;className?:string}){
  const match=/^(\d{1,2}:\d{2})\s(AM|PM)$/.exec(value);
  return <span className={"tv-time "+className}>{match?<><span>{match[1]}</span><small>{match[2]}</small></>:<span className="tv-time-words">{value}</span>}</span>;
}
function TimeColumn({label,value}:{label:string;value:string}){
  return <div className="tv-time-column"><span className="tv-time-label">{label}</span><ClockValue value={value}/></div>;
}
function PrayerTile({title,adhan,iqamah,sunrise,next,tomorrow}:{title:string;adhan:string;iqamah:string;sunrise?:string;next:boolean;tomorrow?:boolean}){
  return <article className={"tv-prayer-tile"+(next?" tv-next-tile":"")} data-next={next?"true":undefined}>
    <div className="tv-tile-heading"><h2>{title}</h2>{next&&<span className="tv-next-label">{tomorrow?"Tomorrow • next":"Next adhan"}</span>}</div>
    <div className="tv-time-pair"><TimeColumn label="Adhan" value={adhan}/><TimeColumn label="Iqamah" value={iqamah}/></div>
    {sunrise&&<div className="tv-sunrise">Sunrise <strong>{sunrise}</strong></div>}
  </article>;
}
function FridayTimes({slots}:{slots:JummahSlot[]}){
  if(!slots.length)return <p className="tv-unknown">Schedule unavailable</p>;
  if(slots.length===1)return <div className="tv-time-pair"><TimeColumn label="Khutbah" value={fmt12From24(slots[0].khutbah)}/><TimeColumn label="Salah" value={fmt12From24(slots[0].salah)}/></div>;
  return <div className={"tv-friday-slots"+(slots.length>2?" tv-friday-dense":"")}>
    <div className="tv-friday-line tv-friday-labels"><span>Service</span><span>Khutbah</span><span>Salah</span></div>
    {slots.map((s,i)=><div className="tv-friday-line" key={i}><span>{i+1}</span><ClockValue value={fmt12From24(s.khutbah)}/><ClockValue value={fmt12From24(s.salah)}/></div>)}
  </div>;
}
function FridayTile({slots,adhan,next=false}:{slots:JummahSlot[];adhan?:string;next?:boolean}){
  return <article className={"tv-prayer-tile tv-friday-tile"+(next?" tv-next-tile":"")} data-next={next?"true":undefined}>
    <div className="tv-tile-heading"><h2>Jumu’ah</h2>{next?<span className="tv-next-label">Next adhan</span>:<span className="tv-next-label tv-neutral-label">Friday</span>}</div>
    <FridayTimes slots={slots}/>
    {adhan&&slots.length<=2&&<div className="tv-sunrise">Dhuhr adhan <strong>{adhan}</strong></div>}
  </article>;
}

export default function DisplayBoard({initialNow,initialJamaat,initialMedia,address}:{initialNow:number;initialJamaat:JamaatTimes;initialMedia:MediaPlacements;address:string}){
  const [nowMs,setNowMs]=useState(initialNow);
  const [jamaat,setJamaat]=useState<JamaatTimes|null>(()=>isDisplaySchedule(initialJamaat)?initialJamaat:null);
  const [media,setMedia]=useState(()=>mediaForDisplay(initialMedia));
  const [stale,setStale]=useState(false);

  useEffect(()=>{
    const tick=()=>setNowMs(Date.now());
    tick();
    const timer=window.setInterval(tick,1000);
    document.addEventListener("visibilitychange",tick);
    return ()=>{window.clearInterval(timer);document.removeEventListener("visibilitychange",tick);};
  },[]);

  useEffect(()=>{
    let active=true,inFlight=false,controller:AbortController|null=null;
    const refresh=async()=>{
      if(!active||inFlight||document.hidden)return;
      if(navigator.onLine===false){setStale(true);return;}
      inFlight=true;controller=new AbortController();
      const timeout=window.setTimeout(()=>controller?.abort(),12000);
      const load=async(path:string)=>{
        const r=await fetch(path,{cache:"no-store",signal:controller!.signal});
        if(!r.ok)throw new Error("Schedule unavailable");return r.json();
      };
      try{
        const [schedule,placements]=await Promise.allSettled([load("/api/jamaat"),load("/api/media/placements")]);
        if(!active)return;
        if(schedule.status==="fulfilled"&&isDisplaySchedule(schedule.value?.data)){
          setJamaat(schedule.value.data);setStale(false);
        }else setStale(true);
        if(placements.status==="fulfilled"&&placements.value?.placements&&typeof placements.value.placements==="object")setMedia(mediaForDisplay(placements.value.placements));
      }finally{window.clearTimeout(timeout);inFlight=false;controller=null;}
    };
    const resume=()=>{if(!document.hidden)void refresh();};
    const offline=()=>setStale(true);
    const interval=window.setInterval(refresh,60_000);
    window.addEventListener("online",resume);window.addEventListener("offline",offline);document.addEventListener("visibilitychange",resume);
    void refresh();
    return ()=>{active=false;controller?.abort();window.clearInterval(interval);window.removeEventListener("online",resume);window.removeEventListener("offline",offline);document.removeEventListener("visibilitychange",resume);};
  },[]);

  const now=new Date(nowMs);
  const dayKey=todayISOInTZ(masjid.timezone,now);
  const {today,tomorrow,friday}=useMemo(()=>{
    const [y,m,d]=dayKey.split("-").map(Number),day=new Date(y,m-1,d);
    return {today:calculateAdhanForDay(day),tomorrow:calculateAdhanForDay(addDays(day,1)),friday:day.getDay()===5};
  },[dayKey]);
  const next=nextDisplayAdhan(nowMs,today,tomorrow);
  const countdown=displayCountdown(next.at.getTime()-nowMs);
  const clock=clockFormat.formatToParts(now),part=(key:string)=>clock.find(p=>p.type===key)?.value||"";
  const nextName=friday&&next.key==="dhuhr"?"Jumu’ah (Dhuhr)":label(next.key);
  const slots=jamaat?.jummah||[];
  const showMedia=!!media.display,logo=brandLogo(media.logo,"mark");
  return <main className="tv-display" aria-label="Masjid prayer times display">
    <header className="tv-header">
      <div className="tv-brand"><img className="tv-logo" src={logo.url} alt="" width={116} height={116}/><div><h1>FWB Masjid</h1><p>Islamic Da’awa Center · Fort Walton Beach</p><time dateTime={dayKey}>{dateFormat.format(now)}</time></div></div>
      <section className="tv-countdown" aria-label="Next adhan">
        <div className="tv-countdown-label"><strong>Next adhan</strong><span>{nextName}{next.tomorrow?" · Tomorrow":""}</span></div>
        <div className="tv-countdown-value">{countdown}</div>
      </section>
      <div className="tv-clock"><span className="tv-clock-label">Central Time</span><time dateTime={now.toISOString()} className="tv-clock-value"><span>{part("hour")}:{part("minute")}</span><small>:{part("second")}</small><span className="tv-clock-period">{part("dayPeriod")}</span></time></div>
    </header>
    <section className="tv-prayer-grid" aria-label="Daily adhan and iqamah schedule">
      {DISPLAY_PRAYERS.map(([key,title])=>{
        const isNext=next.key===key,day=isNext&&next.tomorrow?tomorrow:today;
        if(friday&&key==="dhuhr")return <FridayTile key={key} slots={slots} adhan={fmt(today.dhuhr)} next={isNext}/>;
        return <PrayerTile key={key} title={title} adhan={fmt(day[key])} iqamah={!jamaat?"—":key==="maghrib"&&jamaat.maghribAfterAdhan?"After Adhan":fmt12From24(jamaat[key])} sunrise={key==="fajr"?fmt(day.sunrise):undefined} next={isNext} tomorrow={isNext&&next.tomorrow}/>;
      })}
      {showMedia?<article className="tv-prayer-tile tv-media-tile"><img src={media.display!.url} alt={media.display!.alt}/><div className="tv-media-caption">fwbmasjid.org</div></article>:!friday?<FridayTile slots={slots}/>:<article className="tv-prayer-tile tv-community-tile"><h2>Support your masjid</h2><p>Keep our masjid open for worship, education and community service.</p><strong>fwbmasjid.org/donate</strong></article>}
    </section>
    <footer className="tv-footer">
      <div className="tv-verse"><span lang="ar" dir="rtl" className="arabic-text">إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَّوْقُوتًا</span><p>Prayer is prescribed for the believers at appointed times. <cite>Qur’an 4:103</cite></p></div>
      <div className="tv-address">{showMedia&&!friday&&slots.length>0?<p className="tv-footer-friday">Friday: {slots.map((s,i)=><span key={i}>{slots.length>1?i+1+". ":""}Khutbah {fmt12From24(s.khutbah)} · Salah {fmt12From24(s.salah)}{i<slots.length-1?" | ":""}</span>)}</p>:null}<p>{address}</p><strong>fwbmasjid.org</strong>{(stale||!jamaat)&&<p className="tv-status">{jamaat?"Showing last saved iqamah times":"Iqamah schedule unavailable"}</p>}</div>
    </footer>
  </main>;
}
