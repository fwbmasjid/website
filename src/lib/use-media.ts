"use client";
import { useEffect, useState } from "react";
import type { MediaPlacements } from "./media";
let request: Promise<MediaPlacements> | null = null;
export function useMedia() {
  const [placements, setPlacements] = useState<MediaPlacements>({});
  useEffect(() => {
    let active = true;
    request ??= fetch("/api/media/placements", {cache:"no-store"}).then(r => {
      if (!r.ok) throw new Error("Media unavailable");
      return r.json();
    }).then(d => d.placements);
    request.then(d => { if (active) setPlacements(d ?? {}); }).catch(() => { request = null; });
    return () => {active = false;};
  }, []);
  return placements;
}
