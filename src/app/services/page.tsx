import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/page-hero";
import { getCachedSettings } from "@/lib/cached-content";
export const metadata:Metadata={title:"Community services",description:"Community services and assistance at FWB Masjid."};
export const dynamic="force-dynamic";
export default async function ServicesPage(){
 const s=await getCachedSettings();
 return <><PageHero title="Community services" slot="services"/><section className="fwb-container content-section two-col"><div className="editorial-list"><article className="editorial-item"><div><h2>Prayer and worship</h2><p>Daily congregational prayers and Friday Jumu’ah.</p><Link className="quiet-link" href="/prayer-times">Prayer schedule →</Link></div></article><article className="editorial-item"><div><h2>Islamic education</h2><p>Find Qur’an learning and other regular programs.</p><Link className="quiet-link" href="/programs">Programs and classes →</Link></div></article><article className="editorial-item"><div><h2>Community assistance</h2><p>Contact the masjid to ask about available support and services.</p><Link className="quiet-link" href="/contact">Contact our team →</Link></div></article></div><aside className="plain-aside"><h2>Get in touch</h2><p>{s.address}</p><a className="quiet-link" href={"mailto:"+s.email}>{s.email}</a>{s.phone&&<p><a href={"tel:"+s.phone.replace(/[^+\d]/g,"")}>{s.phone}</a></p>}</aside></section></>;
}
