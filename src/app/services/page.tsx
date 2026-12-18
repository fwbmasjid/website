import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/page-hero";
import CommunityWidget from "@/components/community-widget";
import { BookOpen, HandHeart, Users } from "lucide-react";
export const metadata: Metadata = {title:"Community services",description:"Explore the services available through the Islamic Da’awa Center of Fort Walton Beach."};
export const dynamic = "force-dynamic";
export default function ServicesPage() {return <>
  <PageHero title="Community services" intro="Find support, education and ways to connect with your local Muslim community." slot="services"/>
  <section className="fwb-container fwb-section"><div className="feature-grid">
    <article><BookOpen/><h3>Islamic learning</h3><p>Discover Qur’an study and community education.</p><Link href="/programs">Explore programs →</Link></article>
    <article><Users/><h3>Community connection</h3><p>Get involved in masjid life and upcoming gatherings.</p><Link href="/events">View events →</Link></article>
    <article><HandHeart/><h3>How can we help?</h3><p>Contact our team to ask about available assistance or services.</p><Link href="/contact">Get in touch →</Link></article>
  </div><div className="section-intro" style={{marginTop:40}}><h2>Available services</h2><p>The masjid’s official service directory and contact information.</p></div><CommunityWidget kind="services" title="Masjid services directory" height={520}/></section>
</>;}
