import PageHero from "@/components/page-hero";
import type { Metadata } from "next";
import { getCachedSettings } from "@/lib/cached-content";
import { Mail, MapPin, Phone, ArrowUpRight } from "lucide-react";
export const metadata: Metadata = { title:"Contact",description:"Visit or contact FWB Masjid in Fort Walton Beach." };
export const dynamic = "force-dynamic";
export default async function ContactPage() {
 const s=await getCachedSettings();
 return <><PageHero title="Contact us" intro="Questions about prayer, programs, visiting the masjid or getting involved? Reach out to our community." slot="contact"/><div className="fwb-container fwb-section inner-page">
<div className="feature-grid"><article><MapPin/><h2>Visit</h2><p>{s.address}</p><a href={s.addressUrl} target="_blank" rel="noopener noreferrer">Get directions <ArrowUpRight size={16}/></a></article><article><Mail/><h2>Email</h2><p>{s.email}</p><a href={"mailto:"+s.email}>Send an email <ArrowUpRight size={16}/></a></article>{s.phone && <article><Phone/><h2>Call</h2><p>{s.phone}</p><a href={"tel:"+s.phone.replace(/[^+\d]/g,"")}>Call the masjid <ArrowUpRight size={16}/></a></article>}</div>
 <div className="fwb-section"><h2>Find us on the Emerald Coast</h2><iframe title="Map of FWB Masjid" src="https://www.openstreetmap.org/export/embed.html?bbox=-86.6172,30.425,-86.5972,30.443&layer=mapnik&marker=30.4340716,-86.6071968" width="100%" height="380" loading="lazy" style={{border:0,marginTop:20,borderRadius:8}}/></div>
 </div></>;
}
