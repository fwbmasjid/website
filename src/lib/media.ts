import { BRAND_LOGO } from "./brand";

// Shared placement names and validation. Media files are immutable; changing a
// placement never deletes the underlying upload.
export const MEDIA_SLOTS = {
  logo: "Site logo (official SVG by default)",
  home: "Home — welcome photo",
  about: "About — masjid photo",
  prayer: "Prayer times",
  ramadan: "Ramadan (archive)",
  events: "Events",
  services: "Community services section",
  programs: "Programs & services header",
  announcements: "Announcements",
  board: "About — leadership section",
  resources: "Islamic resources",
  contact: "Contact",
  impact: "Impact (archive)",
  donate: "Donate",
  display: "TV display",
} as const;
export type MediaSlot = keyof typeof MEDIA_SLOTS;
export type MediaPlacement = { url: string; alt: string };
export type MediaPlacements = Partial<Record<MediaSlot, MediaPlacement>>;
export type MediaAsset = { url: string; name: string; size?: number; uploaded?: string };
export const isMediaSlot = (slot: unknown): slot is MediaSlot => typeof slot === "string" && Object.hasOwn(MEDIA_SLOTS, slot);
export function isUploadUrl(url: unknown): url is string {
  return typeof url === "string" && (url === BRAND_LOGO || /^\/(?:api\/media|uploads)\/[a-zA-Z0-9-]+\.(?:png|jpe?g|webp|gif)$/.test(url));
}
