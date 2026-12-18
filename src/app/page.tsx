import SiteMedia from "@/components/site-media";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, BookOpen, MapPin, Heart, Clock, Users, CircleArrowRight } from "lucide-react";
import CommunityWidget from "@/components/community-widget";
import { getCachedSettings, getCachedPrograms } from "@/lib/cached-content";
import { DEFAULT_HERO_TEXT } from "@/lib/site-defaults";
import { communityApp } from "@/config/fwb";

export const dynamic = "force-dynamic";
export default async function HomePage() {
  const [settings, programs] = await Promise.all([getCachedSettings(),getCachedPrograms()]);
  return <>
    <section className="fwb-hero">
      <div className="fwb-container hero-grid">
        <div className="hero-copy">
          <p className="eyebrow light"><MapPin size={16} aria-hidden/> Fort Walton Beach, Florida</p>
          <p dir="rtl" lang="ar" className="hero-arabic">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
          <h1>Islamic Da’awa<br/>Center of <em>Fort<br className="hero-break"/> Walton Beach.</em></h1>
          <p className="hero-description">{settings.heroText || DEFAULT_HERO_TEXT}</p>
          <div className="hero-actions">
            <Link className="fwb-button gold" href="/prayer-times">Prayer times <Clock size={18}/></Link>
            <a className="fwb-button outline" href={settings.addressUrl} target="_blank" rel="noopener noreferrer">Visit the masjid <ArrowUpRight size={18}/></a>
          </div>
          <div className="hero-note"><Heart size={17} aria-hidden/> Everyone is welcome at FWB Masjid.</div>
        </div>
        <div className="hero-prayer">
          <div className="schedule-head"><div><p className="eyebrow">At the masjid</p><h2>Today's Salah</h2></div><Clock size={26} aria-hidden/></div>
          <CommunityWidget kind="prayer-timing" title="Official Salah schedule" height={570} eager/>
        </div>
      </div>
    </section>
    <div className="fwb-container quick-links">
      <Link href="/prayer-times"><Clock/><div><strong>Prayer times</strong><span>Daily salah & Jumu’ah</span></div><CircleArrowRight/></Link>
      <Link href="/ramadan"><CalendarDays/><div><strong>Ramadan</strong><span>Taraweeh & iftar</span></div><CircleArrowRight/></Link>
      <Link href="/programs"><Users/><div><strong>Get involved</strong><span>Programs & events</span></div><CircleArrowRight/></Link>
      <Link href="/donate"><Heart/><div><strong>Support the masjid</strong><span>Make a donation</span></div><CircleArrowRight/></Link>
    </div>
    <section className="fwb-container fwb-section">
      <SiteMedia slot="home"/>
      <div className="section-intro"><div><p className="eyebrow">Faith in community</p><h2>Rooted in worship.<br/>Open to everyone.</h2></div><p>{settings.missionText}</p></div>
      <div className="feature-grid">
        <article><BookOpen/><h3>Learn together</h3><p>Join Qur’an learning, community programs and opportunities to grow in your faith.</p><Link href="/programs">Explore programs <ArrowUpRight size={16}/></Link></article>
        <article><Users/><h3>Community services</h3><p>Find support, meet neighbors, and become part of masjid life.</p><Link href="/services">Explore services <ArrowUpRight size={16}/></Link></article>
        <article><MapPin/><h3>Visit us</h3><p>{settings.address}</p><a href={settings.addressUrl} target="_blank" rel="noopener noreferrer">Get directions <ArrowUpRight size={16}/></a></article>
      </div>
    </section>
    <section className="fwb-band"><div className="fwb-container fwb-section">
      <div className="section-intro"><div><p className="eyebrow">Community life</p><h2>What's happening</h2></div><Link className="fwb-button solid" href="/events">View all events <ArrowUpRight size={18}/></Link></div>
      <div className="feature-grid event-grid">{programs.filter(p=>p.active).map(p=><article key={p.id}>{p.image && <img src={p.image} alt={p.title} className="item-photo" loading="lazy"/>}<p className="eyebrow">{p.schedule}</p><h3>{p.title}</h3><p>{p.description}</p>{p.note && <p className="small">{p.note}</p>}</article>)}</div>
      <div className="notice-panel" id="announcements"><div><p className="eyebrow">Stay connected</p><h3>Announcements</h3><p>Latest updates from the masjid.</p><Link href="/announcements" className="text-link">View all announcements →</Link></div><CommunityWidget kind="announcement" title="Community announcements" height={360}/></div>
      <p className="small">Get the latest schedule and updates with <a href={communityApp} target="_blank" rel="noopener noreferrer">ConnectMazjid ↗</a>.</p>
    </div></section>
    <section className="fwb-container fwb-section donation-callout"><div><p className="eyebrow light">Sadaqah Jariyah</p><h2>Help sustain our masjid.</h2><p>Support worship, education, the upkeep of our masjid, and community service. May Allah accept your generosity.</p></div><Link className="fwb-button gold" href="/donate">Give today <Heart size={18}/></Link></section>
    <section className="fwb-container fwb-section"><div className="section-intro"><div><p className="eyebrow">Visit FWB Masjid</p><h2>Our doors are open.</h2></div><p>Find us at {settings.address}. Check the official prayer schedule before visiting.</p></div><a className="fwb-button solid" href={settings.addressUrl} target="_blank" rel="noopener noreferrer">Navigate to the masjid <ArrowUpRight size={18}/></a><Link className="text-link" href="/board">Meet our leadership →</Link></section>
  </>;
}
