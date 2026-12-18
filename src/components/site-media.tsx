import { getMediaPlacements } from "@/lib/media-store";
import { type MediaSlot } from "@/lib/media";
export default async function SiteMedia({ slot, className = "" }: {slot: MediaSlot; className?: string}) {
  const value = (await getMediaPlacements().catch(() => ({} as Awaited<ReturnType<typeof getMediaPlacements>>)))[slot];
  if (!value) return null;
  return <figure className={"site-media " + className}><img src={value.url} alt={value.alt} loading={slot === "home" ? "eager" : "lazy"} decoding="async" /></figure>;
}
