import {test} from "node:test";
import assert from "node:assert/strict";
import {DISPLAY_PRAYERS,displayCountdown,isDisplaySchedule,nextDisplayAdhan} from "../src/lib/display-model.ts";
const daily=day=>Object.fromEntries([["fajr","05:36"],["sunrise","06:38"],["dhuhr","11:44"],["asr","14:30"],["maghrib","16:49"],["isha","18:00"]].map(([key,time])=>[key,new Date(day+"T"+time+":00-06:00")]));
test("next adhan skips sunrise, advances exactly at the adhan and uses tomorrow's real Fajr",()=>{
 const today=daily("2026-12-18"),tomorrow=daily("2026-12-19");
 assert.equal(nextDisplayAdhan(new Date("2026-12-18T04:00:00-06:00").getTime(),today,tomorrow).key,"fajr");
 assert.equal(nextDisplayAdhan(today.fajr.getTime(),today,tomorrow).key,"dhuhr");
 const next=nextDisplayAdhan(today.isha.getTime(),today,tomorrow);
 assert.equal(next.key,"fajr");assert.equal(next.tomorrow,true);assert.equal(next.at,tomorrow.fajr);
 assert.equal(DISPLAY_PRAYERS.length,5);
});
test("fixed-width countdown rounds up, including rollover",()=>{
 assert.equal(displayCountdown(0),"00:00:00");assert.equal(displayCountdown(1),"00:00:01");
 assert.equal(displayCountdown(3_661_000),"01:01:01");assert.equal(displayCountdown(-10),"00:00:00");
});
test("validate mosque admin schedule including after-adhan Maghrib and four Jummah services",()=>{
 const j={fajr:"05:36",dhuhr:"12:00",asr:"15:00",maghrib:"17:03",isha:"20:30",jummah:[{khutbah:"13:00",salah:"13:30"}]};
 assert.ok(isDisplaySchedule(j));assert.ok(isDisplaySchedule({...j,maghrib:"",maghribAfterAdhan:true}));
 assert.ok(isDisplaySchedule({...j,jummah:Array.from({length:4},()=>j.jummah[0])}));
 for(const bad of [{...j,maghrib:""},{...j,isha:"24:00"},{...j,jummah:[]},{...j,jummah:[{khutbah:"14:00",salah:"13:00"}]},null])assert.equal(isDisplaySchedule(bad),false);
});
