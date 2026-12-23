"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Bell, BookOpen, Calendar, Clock, HeartHandshake, ImageIcon, LayoutDashboard, LogOut, Settings, UtensilsCrossed, Users } from "lucide-react";
import type { AdminUser } from "@/lib/auth";
import { DirtyProvider, useDirtyCheck } from "./ui";
import OverviewTab from "./overview-tab";
import AnnouncementsTab from "./announcements-tab";
import EventsTab from "./events-tab";
import PrayerTab from "./prayer-tab";
import BoardTab from "./board-tab";
import ResourcesTab from "./resources-tab";
import ProgramsTab from "./programs-tab";
import SettingsTab from "./settings-tab";
import MediaTab from "./media-tab";
import DonationsTab from "./donations-tab";
import CampaignsTab from "./campaigns-tab";

const TABS = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "prayer", label: "Prayer Times", icon: Clock },
  { key: "announcements", label: "Announcements", icon: Bell },
  { key: "events", label: "Events", icon: Calendar },
  { key: "programs", label: "Programs & Services", icon: BookOpen },
  { key: "board", label: "Leadership", icon: Users },
  { key: "resources", label: "Resources", icon: UtensilsCrossed },
  { key: "donations", label: "Donations", icon: HeartHandshake },
  { key: "campaigns", label: "Fundraising Campaigns", icon: HeartHandshake },
  { key: "media", label: "Media Library", icon: ImageIcon },
  { key: "settings", label: "Site Settings", icon: Settings },
] as const;

export type TabKey = typeof TABS[number]["key"];
const isTab = (v: string | null): v is TabKey => !!v && TABS.some((t) => t.key === v);

function Dashboard({ user }: { user: AdminUser }) {
  const [tab, setTab] = useState<TabKey>("overview");
  const hasUnsaved = useDirtyCheck();

  // The tab lives in the URL (?tab=events) so refresh/back keep your place.
  useEffect(() => {
    const read = () => {
      const t = new URLSearchParams(window.location.search).get("tab");
      setTab(isTab(t) ? t : "overview");
      if (t && !isTab(t)) window.history.replaceState(null, "", "/admin");
    };
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);

  const go = useCallback((t: TabKey) => {
    if (t === tab) return;
    if (hasUnsaved() && !window.confirm("You have unsaved changes on this tab. Leave without saving?")) return;
    setTab(t);
    const url = t === "overview" ? "/admin" : `/admin?tab=${t}`;
    window.history.pushState(null, "", url);
    window.scrollTo({ top: 0 });
  }, [tab, hasUnsaved]);

  const logout = async () => {
    if (hasUnsaved() && !window.confirm("You have unsaved changes. Log out anyway?")) return;
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => {});
    window.location.href = "/admin/login";
  };

  return (
    <div className="admin-dashboard">
      <aside className="admin-sidebar">
        <nav className="admin-desktop-nav" aria-label="Dashboard sections">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button key={key} type="button" onClick={() => go(key)} aria-current={tab === key ? "page" : undefined}>
              <Icon size={18} aria-hidden="true" /> {label}
            </button>
          ))}
        </nav>
        <div className="admin-mobile-nav">
          <label htmlFor="admin-section">Section</label>
          <select id="admin-section" value={tab} onChange={(e) => go(e.target.value as TabKey)}>
            {TABS.map(({ key, label }) => <option key={key} value={key}>{label}</option>)}
          </select>
        </div>
        <div className="admin-account">
          <p className="admin-account-email" title={user.email}>{user.email}</p>
          <a href="/admin/post-designer" className="admin-account-action"><ImageIcon size={17} /> Social post designer</a>
          <button type="button" className="admin-account-action" onClick={logout}><LogOut size={17} /> Log out</button>
        </div>
      </aside>
      <main className="admin-dashboard-main" aria-label={TABS.find(t => t.key === tab)?.label}>
        {tab === "overview" && <div className="admin-greeting"><h1>Assalamu alaikum</h1><p>Manage your masjid website.</p></div>}
      {tab === "overview" && <OverviewTab go={go} />}
      {tab === "prayer" && <PrayerTab />}
      {tab === "announcements" && <AnnouncementsTab />}
      {tab === "events" && <EventsTab />}
      {tab === "programs" && <ProgramsTab />}
      {tab === "board" && <BoardTab />}
      {tab === "resources" && <ResourcesTab />}
      {tab === "settings" && <SettingsTab />}
      {tab === "donations" && <DonationsTab />}
      {tab === "campaigns" && <CampaignsTab />}
      {tab === "media" && <MediaTab />}
      </main>
    </div>
  );
}

export default function AdminDashboard({ user }: { user: AdminUser }) {
  return (
    <DirtyProvider>
      <Dashboard user={user} />
    </DirtyProvider>
  );
}
