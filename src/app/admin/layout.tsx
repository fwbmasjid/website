import "./admin.css";
import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { BRAND_LOGO_REVERSE } from "@/lib/brand";
import { FWB } from "@/lib/theme";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | FWB Admin" },
  robots: { index: false, follow: false },
};

// The admin area has its own simple chrome — no public banners, menu or footer.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-shell" style={{ minHeight: "100vh", background: "#f4f7f8", fontFamily: "Manrope,Arial,Helvetica,sans-serif" }}>
      <header className="admin-header" style={{ background: FWB.primaryDark, color: "#fff", position: "sticky", top: 0, zIndex: 40 }}>
        <div className="admin-header-inner" style={{ maxWidth: 1440, margin: "0 auto", padding: "10px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <Link href="/admin" style={{ display: "flex", alignItems: "center", gap: 10, color: "#fff", textDecoration: "none" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="admin-header-logo" src={BRAND_LOGO_REVERSE} alt="FWB Masjid" style={{ height: 42, width: "auto" }} />
            <span className="admin-header-label" style={{ fontWeight: 700, fontSize: 15 }}>Admin</span>
          </Link>
          <a href="/" target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#fff", fontSize: 14, fontWeight: 600, textDecoration: "none", padding: "6px 10px", border: "1px solid rgba(255,255,255,.35)", borderRadius: 0 }}>
            View website <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </header>
      {children}
    </div>
  );
}
