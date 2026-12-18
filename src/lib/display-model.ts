// Pure clock/schedule logic shared by the TV display and its regression tests.
import type { JamaatTimes } from "./jamaat";
export const DISPLAY_PRAYERS = [
  ["fajr","Fajr"],["dhuhr","Dhuhr"],["asr","Asr"],["maghrib","Maghrib"],["isha","Isha"],
] as const;
export type DisplayPrayer = typeof DISPLAY_PRAYERS[number][0];
export type DailyAdhan = Record<DisplayPrayer|"sunrise",Date>;
export function nextDisplayAdhan(now:number,today:DailyAdhan,tomorrow:DailyAdhan){
  for(const [key] of DISPLAY_PRAYERS){
    if(today[key].getTime()>now)return {key,at:today[key],tomorrow:false};
  }
  return {key:"fajr" as const,at:tomorrow.fajr,tomorrow:true};
}
export function displayCountdown(ms:number){
  const total=Math.max(0,Math.ceil(ms/1000));
  const pad=(value:number)=>String(value).padStart(2,"0");
  return [Math.floor(total/3600),Math.floor(total%3600/60),total%60].map(pad).join(":");
}
const time=(value:unknown):value is string=>typeof value==="string"&&/^([01]\d|2[0-3]):[0-5]\d$/.test(value);
export function isDisplaySchedule(value:unknown):value is JamaatTimes {
  if(!value||typeof value!=="object")return false;
  const v=value as Record<string,unknown>;
  if(v.maghribAfterAdhan!==undefined&&typeof v.maghribAfterAdhan!=="boolean")return false;
  if(!DISPLAY_PRAYERS.every(([key])=>key==="maghrib"&&v.maghribAfterAdhan===true||time(v[key])))return false;
  return Array.isArray(v.jummah)&&v.jummah.length>=1&&v.jummah.length<=4&&v.jummah.every(slot=>
    !!slot&&typeof slot==="object"&&time(slot.khutbah)&&time(slot.salah)&&slot.khutbah<=slot.salah
  );
}
