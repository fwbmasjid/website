"use client";

import { useLocalPrayerTimes } from "@/lib/use-local-prayer-times";
import React, { useState, useEffect } from "react";
import { FWB, Btn, GoldLabel, ScrollReveal } from "./ui-primitives";
import { PrayerTimes, JumuahSchedule } from "@/lib/prayer-times";
import { JamaatTimes } from "@/lib/jamaat";
import { fmt12From24, zonedParts, maghribIqamaLabel } from "@/lib/time";
import { masjid } from "@/config/masjid";

interface PrayerData {
  name: string;
  key: keyof Omit<PrayerTimes, "sunrise">;
  display: string;
  jamaat?: string;
}

function parseHM(timeStr: string): { h: number; m: number } {
  const clean = timeStr.replace(/\s?(AM|PM)/i, "").trim();
  const [h, m] = clean.split(":").map(Number);
  const isPM = /PM/i.test(timeStr);
  const isAM = /AM/i.test(timeStr);
  let hour = h || 0;
  if (isPM && hour < 12) hour += 12;
  if (isAM && hour === 12) hour = 0;
  return { h: hour, m: m || 0 };
}

function usePrayerCountdown(prayers: { name: string; display: string }[]) {
  const [state, setState] = useState({ countdown: "--:--:--", nextName: "", nextIdx: -1, curIdx: -1 });

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const zp = zonedParts(now, masjid.timezone);
      const nowMs = (zp.hour * 3600 + zp.minute * 60 + zp.second) * 1000;

      let curIdx = -1;
      for (let i = 0; i < prayers.length; i++) {
        const { h, m } = parseHM(prayers[i].display);
        if ((h * 3600 + m * 60) * 1000 <= nowMs) curIdx = i;
      }

      const nextIdx = curIdx === prayers.length - 1 ? 0 : curIdx + 1;
      const next = prayers[nextIdx];
      const { h, m } = parseHM(next.display);
      const targetMs = (h * 3600 + m * 60) * 1000;

      let diff = targetMs - nowMs;
      if (diff <= 0) diff += 24 * 3600 * 1000;

      const hh = Math.floor(diff / 3600000);
      const mm = Math.floor((diff % 3600000) / 60000);
      const ss = Math.floor((diff % 60000) / 1000);
      const pad = (n: number) => String(n).padStart(2, "0");

      setState({ countdown: `${pad(hh)}:${pad(mm)}:${pad(ss)}`, nextName: next.name, nextIdx, curIdx });
    };

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [prayers]);

  return state;
}

interface PrayerTimesClientProps {
  prayerTimes: PrayerTimes;
  jamaatTimes: JamaatTimes;
  jumuah: JumuahSchedule;
}

export default function PrayerTimesClient({ prayerTimes: initialPrayerTimes, jamaatTimes, jumuah }: PrayerTimesClientProps) {
  const prayerTimes = useLocalPrayerTimes(initialPrayerTimes);
  const prayers: PrayerData[] = React.useMemo(() => [
    { name: "Fajr",    key: "fajr",    display: prayerTimes.fajr,    jamaat: fmt12From24(jamaatTimes.fajr) },
    { name: "Dhuhr",   key: "dhuhr",   display: prayerTimes.dhuhr,   jamaat: fmt12From24(jamaatTimes.dhuhr) },
    { name: "Asr",     key: "asr",     display: prayerTimes.asr,     jamaat: fmt12From24(jamaatTimes.asr) },
    { name: "Maghrib", key: "maghrib", display: prayerTimes.maghrib, jamaat: maghribIqamaLabel(jamaatTimes, fmt12From24) },
    { name: "Isha",    key: "isha",    display: prayerTimes.isha,    jamaat: fmt12From24(jamaatTimes.isha) },
  ], [prayerTimes, jamaatTimes]);

  const { countdown, nextName, nextIdx, curIdx } = usePrayerCountdown(prayers);

  const jumuahItems = jamaatTimes.jummah.map((slot, i) => ({
    label: i === 0 ? "1st Jumuah" : "2nd Jumuah",
    khutbah: fmt12From24(slot.khutbah),
    salah: fmt12From24(slot.salah),
  }));

  return (
    <div className="page-enter" style={{ maxWidth: 1100, margin: "0 auto", padding: "52px 24px 80px" }}>
      <div style={{ marginBottom: 48 }}>
        <GoldLabel>Fort Walton Beach, Florida</GoldLabel>
        <h1 style={{ fontFamily: "Lora,Georgia,serif", fontSize: "clamp(32px,5vw,52px)", fontWeight: 600, marginBottom: 10 }}>Prayer Times</h1>
        <p style={{ fontSize: 16, color: FWB.textMuted, lineHeight: 1.7 }}>Daily prayer schedule for the Islamic Da’awa Center of Fort Walton Beach. Times are calculated automatically.</p>
      </div>

      {/* Live Countdown */}
      <ScrollReveal>
        <div style={{
          background: `linear-gradient(135deg,${FWB.primaryDark},${FWB.primary})`,
          borderRadius: 0, padding: "36px 40px", marginBottom: 36,
          display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 24,
          position: "relative", overflow: "hidden",
        }}>
          <div className="geo-bg" style={{ position: "absolute", inset: 0, opacity: 0.5 }} />
          <div style={{ position: "relative" }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".14em", textTransform: "uppercase", color: FWB.accent, fontFamily: "Manrope,Arial,Helvetica,sans-serif", marginBottom: 8 }}>Up Next</div>
            <div style={{ fontFamily: "Lora,Georgia,serif", fontSize: "clamp(24px,3vw,36px)", fontWeight: 600, color: "#fff" }}>{nextName}</div>
          </div>
          <div style={{ position: "relative", textAlign: "center" }}>
            <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: ".1em", textTransform: "uppercase", color: "rgba(255,255,255,.65)", fontFamily: "Manrope,Arial,Helvetica,sans-serif", marginBottom: 6 }}>Time Remaining</div>
            <div style={{ fontFamily: "Lora,Georgia,serif", fontSize: "clamp(40px,6vw,68px)", fontWeight: 600, color: FWB.accent, letterSpacing: ".05em", lineHeight: 1 }}>{countdown}</div>
          </div>
          <div style={{ position: "relative", textAlign: "right" }}>
            <div className="arabic-text" style={{ fontSize: 22, color: FWB.accent, marginBottom: 6 }}>حَافِظُوا عَلَى الصَّلَوَاتِ</div>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,.5)", fontFamily: "Manrope,Arial,Helvetica,sans-serif", fontStyle: "italic" }}>
              &ldquo;Guard strictly the prayers&rdquo; — Quran 2:238
            </div>
          </div>
        </div>
      </ScrollReveal>

      {/* Prayer cards */}
      <ScrollReveal delay={0.1}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 12, marginBottom: 40 }}>
          {prayers.map((p, i) => {
            const isCur = i === curIdx;
            const isNext = i === nextIdx;
            return (
              <div key={p.key} style={{
                textAlign: "center", padding: "24px 16px", borderRadius: 0,
                background: isCur ? FWB.primary : isNext ? `${FWB.primary}0e` : "#fff",
                border: `1px solid ${isCur ? FWB.primary : isNext ? FWB.primary + "44" : FWB.border}`,
                boxShadow: isCur ? "0 6px 24px rgba(27,94,32,.22)" : "var(--shadow-sm)",
                transform: isCur ? "translateY(-3px) scale(1.03)" : "none",
                transition: "all .25s", position: "relative",
              }}>
                {isCur && <div style={{ position: "absolute", top: -10, left: "50%", transform: "translateX(-50%)", background: FWB.gold, color: "#fff", fontSize: 9, fontWeight: 700, padding: "2px 10px", borderRadius: 0, fontFamily: "Manrope,Arial,Helvetica,sans-serif", letterSpacing: ".06em", whiteSpace: "nowrap" }}>CURRENT</div>}
                {isNext && !isCur && <div style={{ position: "absolute", top: -10, left: "50%", transform: "translateX(-50%)", background: FWB.bgCard2, color: FWB.primary, fontSize: 9, fontWeight: 700, padding: "2px 8px", borderRadius: 0, border: `1px solid ${FWB.primary}33`, fontFamily: "Manrope,Arial,Helvetica,sans-serif", whiteSpace: "nowrap" }}>UP NEXT</div>}

                <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: isCur ? "rgba(255,255,255,.65)" : FWB.textMuted, marginBottom: 8, fontFamily: "Manrope,Arial,Helvetica,sans-serif" }}>{p.name}</div>

                <div style={{ marginBottom: 4 }}>
                  <div style={{ fontSize: 9, fontWeight: 600, letterSpacing: ".08em", textTransform: "uppercase", color: isCur ? "rgba(255,255,255,.5)" : FWB.textMuted, fontFamily: "Manrope,Arial,Helvetica,sans-serif", marginBottom: 2 }}>Adhan</div>
                  <div style={{ fontFamily: "Lora,Georgia,serif", fontSize: 22, fontWeight: 600, color: isCur ? "#fff" : FWB.text }}>{p.display}</div>
                </div>

                {p.jamaat && (
                  <div style={{ marginTop: 8, paddingTop: 8, borderTop: `1px solid ${isCur ? "rgba(255,255,255,.2)" : FWB.border}` }}>
                    <div style={{ fontSize: 9, fontWeight: 600, letterSpacing: ".08em", textTransform: "uppercase", color: isCur ? "rgba(255,255,255,.75)" : FWB.textMuted, fontFamily: "Manrope,Arial,Helvetica,sans-serif", marginBottom: 2 }}>Jamaat</div>
                    <div style={{ fontFamily: "Lora,Georgia,serif", fontSize: 20, fontWeight: 600, color: isCur ? "#fff" : FWB.goldDark }}>{p.jamaat}</div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Sunrise card */}
          <div style={{
            textAlign: "center", padding: "24px 16px", borderRadius: 0,
            background: "#fff", border: `1px solid ${FWB.border}`,
            boxShadow: "var(--shadow-sm)",
          }}>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: FWB.textMuted, marginBottom: 8, fontFamily: "Manrope,Arial,Helvetica,sans-serif" }}>Sunrise</div>
            <div style={{ fontFamily: "Lora,Georgia,serif", fontSize: 22, fontWeight: 600, color: FWB.text }}>{prayerTimes.sunrise}</div>
          </div>
        </div>

        {/* Jumuah section */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 24, marginBottom: 48 }}>
          <div style={{ border: `1px solid ${FWB.gold}44`, borderRadius: 0, padding: 28, background: `${FWB.gold}08` }}>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: ".14em", textTransform: "uppercase", color: FWB.gold, fontFamily: "Manrope,Arial,Helvetica,sans-serif", marginBottom: 8 }}>Every Friday</div>
            <h2 style={{ fontFamily: "Lora,Georgia,serif", fontSize: 28, fontWeight: 600, marginBottom: 20 }}>Jumuah Prayer</h2>
            {jumuahItems.map((j) => (
              <div key={j.label} style={{ padding: "12px 0", borderBottom: `1px solid ${FWB.border}` }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                  <span style={{ fontSize: 14, fontWeight: 600, color: FWB.primary }}>{j.label}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: FWB.textMuted }}>
                  <span>Khutbah: <strong style={{ color: FWB.text }}>{j.khutbah}</strong></span>
                  <span>Salah: <strong style={{ color: FWB.text }}>{j.salah}</strong></span>
                </div>
              </div>
            ))}
            {jumuah.topic && jumuah.topic !== "TBA" && (
              <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: `1px solid ${FWB.border}` }}>
                <span style={{ fontSize: 13, color: FWB.textMuted }}>Topic</span>
                <span style={{ fontSize: 14, fontWeight: 500, textAlign: "right", maxWidth: "60%" }}>{jumuah.topic}</span>
              </div>
            )}
            <p style={{ fontSize: 13, color: FWB.textMuted, marginTop: 16, lineHeight: 1.7 }}>
              All are welcome. Located at{" "}
              <a href="https://www.google.com/maps/search/?api=1&query=300+South+Ave,+Fort+Walton+Beach,+FL+32547" target="_blank" rel="noopener noreferrer" style={{ color: FWB.primary, textDecoration: "underline", textUnderlineOffset: "2px" }}>
                300 South Ave, Fort Walton Beach, FL 32547
              </a>.
            </p>
          </div>

          <div style={{ border: `1px solid ${FWB.border}`, borderRadius: 0, padding: 28, background: "#fff" }}>
            <h3 style={{ fontFamily: "Lora,Georgia,serif", fontSize: 22, fontWeight: 600, marginBottom: 14 }}>Notes on Prayer Times</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {[
                "Adhan times are calculated automatically based on the sun's position in Fort Walton Beach, FL.",
                "Jamaat (congregation) times are set by the masjid administration.",
                "Please arrive a few minutes early to pray sunnah.",
                "Check the announcements banner for any changes to the schedule.",
              ].map((note, i) => (
                <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                  <span style={{ color: FWB.gold, fontWeight: 700, flexShrink: 0, marginTop: 1 }}>—</span>
                  <span style={{ fontSize: 13, color: FWB.textMuted, lineHeight: 1.65 }}>{note}</span>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 20 }}>
              <Btn variant="outline" href="/contact" size="sm">Contact the Masjid</Btn>
            </div>
          </div>
        </div>
      </ScrollReveal>

      {/* Quran verse */}
      <ScrollReveal delay={0.3}>
        <div style={{ background: FWB.bgCard, border: `1px solid ${FWB.border}`, borderRadius: 0, padding: "32px 36px", textAlign: "center" }}>
          <div className="arabic-text" style={{ fontSize: "clamp(22px,3vw,30px)", color: FWB.primary, marginBottom: 12, lineHeight: 1.8, direction: "rtl", textAlign: "right" }}>
            إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَّوقُوتًا
          </div>
          <p style={{ fontSize: 14, color: FWB.textMuted, fontStyle: "italic" }}>
            &ldquo;Indeed, prayer has been decreed upon the believers a decree of specified times.&rdquo; — Quran 4:103
          </p>
        </div>
      </ScrollReveal>
    </div>
  );
}
