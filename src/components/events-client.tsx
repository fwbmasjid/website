"use client";
import {useState} from "react";
import Link from "next/link";
import {parseLocalDate} from "@/lib/utils";
import {fmt12From24} from "@/lib/time";
export interface EventItem {image?:string;id:string;title:string;description:string;date:string;time?:string;endTime?:string;location?:string;category:string;featured:boolean;recurring?:boolean}
function timeLabel(s?:string){return !s?"":/AM|PM/i.test(s)?s:fmt12From24(s)}
export default function EventsClient({events}:{events:EventItem[]}){
 const [filter,setFilter]=useState("all");
 const categories=["all",...new Set(events.map(e=>e.category))];
 const filtered=events.filter(e=>filter==="all"||filter===e.category);
 return <section className="fwb-container content-section"><nav className="event-filters" aria-label="Filter events">{categories.map(c=><button key={c} type="button" aria-pressed={c===filter} onClick={()=>setFilter(c)}>{c==="all"?"All events":c==="jumuah"?"Jumu’ah":c}</button>)}</nav>
 <div className="editorial-list">{filtered.map(e=>{const d=parseLocalDate(e.date);return <article className="event-row" key={e.id}><time className="event-date" dateTime={e.date}><strong>{d.getDate()}</strong><span>{d.toLocaleDateString("en-US",{month:"short"})}</span></time>{e.image&&<img src={e.image} alt={e.title} className="editorial-image" loading="lazy"/>}<div><h2>{e.title}</h2><p className="editorial-meta">{d.toLocaleDateString("en-US",{weekday:"long"})}{e.time?" · "+timeLabel(e.time):""}{e.endTime?" – "+timeLabel(e.endTime):""}{e.recurring?" · Weekly":""}</p><p>{e.description}</p>{e.location&&<p className="small">{e.location}</p>}</div></article>})}</div>{filtered.length===0&&<p className="empty-message">No upcoming events in this category.</p>}<div className="content-tail"><Link className="quiet-link" href="/contact">Suggest an event →</Link></div></section>;
}
