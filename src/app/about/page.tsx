import SiteMedia from "@/components/site-media";
import React from "react";
import CommunityWidget from "@/components/community-widget";
import { Metadata } from "next";
import { Btn, GoldLabel, SectionHead, Card, ScrollReveal } from "@/components/ui-primitives";
import { FWB } from "@/lib/theme";
import { getCachedBoard, getCachedPrograms, getCachedSettings } from "@/lib/cached-content";

export const metadata: Metadata = {
  title: "About Us",
  description: "Learn about the mission, leadership, programs, and community services at the Islamic Da’awa Center of Fort Walton Beach.",
};

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const [board, programs, settings] = await Promise.all([
    getCachedBoard(),
    getCachedPrograms(),
    getCachedSettings(),
  ]);

  const activePrograms = programs.filter((p) => p.active);

  return (
    <div className="page-enter">
      {/* Page hero */}
      <div style={{ background: `linear-gradient(160deg,${FWB.primaryDark},${FWB.primary})`, padding: "64px 24px 56px", position: "relative", overflow: "hidden" }}>
        <div className="geo-bg" style={{ position: "absolute", inset: 0, opacity: 0.55 }} />
        <div style={{ maxWidth: 800, margin: "0 auto", position: "relative" }}>
          <GoldLabel>Islamic Da’awa Center of Fort Walton Beach</GoldLabel>
          <h1 style={{ fontFamily: "Georgia,serif", fontSize: "clamp(34px,5vw,56px)", fontWeight: 600, color: "#fff", marginBottom: 14 }}>About FWB Masjid</h1>
          <p style={{ fontSize: "clamp(15px,1.6vw,18px)", color: "rgba(255,255,255,.75)", lineHeight: 1.8, maxWidth: 560 }}>
            Serving the Muslim community of Fort Walton Beach, Florida with faith, education, and community.
          </p>
        </div>
      </div>

      <div style={{ maxWidth: 900, margin: "0 auto", padding: "60px 24px 80px" }}>
<SiteMedia slot="about"/>
        {/* Mission */}
        <section style={{ marginBottom: 60 }}>
          <ScrollReveal>
            <div style={{ border: `1px solid ${FWB.gold}44`, borderRadius: 8, padding: "36px 40px", background: `${FWB.gold}07`, position: "relative", overflow: "hidden" }}>
              <div className="geo-bg" style={{ position: "absolute", inset: 0, opacity: 0.6 }} />
              <div style={{ position: "relative" }}>
                <div className="arabic-text" style={{ fontSize: "clamp(20px,2.5vw,28px)", color: FWB.primary, marginBottom: 10, direction: "rtl", textAlign: "right", lineHeight: 1.8 }}>
                  وَاللَّهُ يَدْعُو إِلَىٰ دَارِ السَّلَامِ
                </div>
                <p style={{ fontSize: 13, color: FWB.textMuted, fontStyle: "italic", textAlign: "right", marginBottom: 24 }}>
                  "And Allah invites to the Home of Peace" — Surah Yunus, Verse 25
                </p>
                <h2 style={{ fontFamily: "Georgia,serif", fontSize: 28, fontWeight: 600, marginBottom: 12 }}>Our Mission</h2>
                <p style={{ fontSize: 15, color: FWB.textMuted, lineHeight: 1.8 }}>
                  {settings.missionText}
                </p>
              </div>
            </div>
          </ScrollReveal>
        </section>

        {/* Board */}
        {board.length > 0 && <section style={{ marginBottom: 60 }}>
          <ScrollReveal delay={0.2}>
            <SectionHead label="Leadership" title="Our leadership" />
            <div style={{ border: `1px solid ${FWB.border}`, borderRadius: 8, overflow: "hidden" }}>
              {board.map((member, i) => (
                <div
                  key={member.id}
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 12,
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "16px 24px",
                    background: i % 2 === 0 ? "#fff" : FWB.bgCard,
                    borderBottom: i < board.length - 1 ? `1px solid ${FWB.border}` : "none",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    <div style={{ width: 38, height: 38, borderRadius: "50%", background: `${FWB.primary}18`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 700, color: FWB.primary, fontFamily: "Georgia,serif", flexShrink: 0 }}>
                      {member.image ? <img src={member.image} alt={member.name} style={{width:"100%",height:"100%",objectFit:"cover",borderRadius:"50%"}}/> : member.name === "Vacant" ? "—" : member.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                    </div>
                    <span style={{ fontFamily: "Georgia,serif", fontSize: 18, fontWeight: 600, color: member.name === "Vacant" ? FWB.textMuted : FWB.text, fontStyle: member.name === "Vacant" ? "italic" : "normal" }}>
                      {member.name}
                    </span>
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 600, letterSpacing: ".06em", textTransform: "uppercase", color: FWB.primary, fontFamily: "Arial,Helvetica,sans-serif", background: `${FWB.primary}10`, padding: "4px 12px", borderRadius: 20, whiteSpace: "nowrap" }}>
                    {member.role}
                  </span>
                </div>
              ))}
            </div>
          </ScrollReveal>
        </section>}

        {/* Programs / Initiatives */}
        {activePrograms.length > 0 && (
          <section style={{ marginBottom: 60 }}>
            <ScrollReveal delay={0.1}>
              <SectionHead label="Programs" title="Our Initiatives" />
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 16 }}>
                {activePrograms.map((item) => (
                  <Card key={item.id} hover style={{ position: "relative" }}>
                    {item.image && <img src={item.image} alt={item.title} className="item-photo" loading="lazy"/>}
                    <div style={{ display: "flex", gap: 12, alignItems: "flex-start", marginBottom: 10 }}>
                      <span style={{ fontSize: 24, flexShrink: 0 }}>{item.icon}</span>
                      <div>
                        <h3 style={{ fontFamily: "Georgia,serif", fontSize: 19, fontWeight: 600, marginBottom: 2 }}>{item.title}</h3>
                        <div style={{ fontSize: 11, color: FWB.primary, fontWeight: 600, fontFamily: "Arial,Helvetica,sans-serif" }}>{item.schedule}</div>
                      </div>
                    </div>
                    <p style={{ fontSize: 13, color: FWB.textMuted, lineHeight: 1.65, marginBottom: item.note ? 10 : 0 }}>{item.description}</p>
                    {item.note && (
                      <div style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11, fontWeight: 600, color: FWB.gold, fontFamily: "Arial,Helvetica,sans-serif" }}>
                        <span>★</span> {item.note}
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            </ScrollReveal>
          </section>
        )}

        <section id="leadership" style={{ marginBottom: 60 }}>
          <SectionHead label="Community" title="Meet our masjid leadership" />
          <CommunityWidget kind="boardmembers" title="Masjid leadership" height={520} />
        </section>
        {settings.projectTitle && <section style={{ marginBottom: 60 }}><SectionHead title={settings.projectTitle} /><p>{settings.projectDescription}</p>{settings.projectUrl && <Btn variant="gold" href={settings.projectUrl}>Support this campaign</Btn>}</section>}
        {/* Location */}
        <section>
          <ScrollReveal delay={0.3}>
            <SectionHead label="Visit Us" title="Location & Hours" />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 16, marginBottom: 16 }}>
              <Card>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: FWB.primary, fontFamily: "Arial,Helvetica,sans-serif", marginBottom: 10 }}>📍 Address</div>
                <a href={settings.addressUrl || "#"} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "none" }}>
                  <p style={{ fontSize: 14, color: FWB.primary, lineHeight: 1.7, textDecoration: "underline", textUnderlineOffset: "3px" }}>
                    {settings.address}
                  </p>
                </a>
              </Card>
              <Card>
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: FWB.primary, fontFamily: "Arial,Helvetica,sans-serif", marginBottom: 10 }}>🕌 Open For Prayers</div>
                <p style={{ fontSize: 13, color: FWB.textMuted, lineHeight: 1.7 }}>Check the official prayer times and contact the masjid if you need information about building access or special events.</p>
              </Card>
            </div>
            <div style={{ borderRadius: 8, overflow: "hidden", border: `1px solid ${FWB.border}`, height: 280 }}>
              <iframe
                src="https://www.openstreetmap.org/export/embed.html?bbox=-86.6172,30.425,-86.5972,30.443&layer=mapnik&marker=30.4340716,-86.6071968"
                width="100%" height="100%" style={{ border: 0 }} loading="lazy" title="FWB Location"
              />
            </div>
          </ScrollReveal>
        </section>
      </div>
    </div>
  );
}
