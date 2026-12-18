import ContactForm from "@/components/contact-form";
import PageHero from "@/components/page-hero";
import type { Metadata } from "next";
import { getCachedSettings } from "@/lib/cached-content";
export const metadata:Metadata={title:"Contact",description:"Visit or contact FWB Masjid in Fort Walton Beach."};
export const dynamic="force-dynamic";
export default async function ContactPage(){
 const s=await getCachedSettings();
 return <><PageHero title="Contact us" slot="contact"/><section className="fwb-container content-section two-col"><div className="contact-details"><h2>Islamic Da’awa Center of Fort Walton Beach</h2><address><p>{s.address}</p><p><a className="quiet-link" href={"mailto:"+s.email}>{s.email}</a></p>{s.phone&&<p><a className="quiet-link" href={"tel:"+s.phone.replace(/[^+\d]/g,"")}>{s.phone}</a></p>}</address><a className="fwb-button solid" href={s.addressUrl} target="_blank" rel="noopener noreferrer">Get directions →</a></div><iframe title="Map of FWB Masjid" src="https://www.openstreetmap.org/export/embed.html?bbox=-86.6172,30.425,-86.5972,30.443&layer=mapnik&marker=30.4340716,-86.6071968" width="100%" height="360" loading="lazy" style={{border:"1px solid var(--border)"}}/></section><ContactForm/></>;
}
