import { getMediaPlacements } from "@/lib/media-store";
import { getCachedSettings, getCachedJamaat } from "@/lib/cached-content";
import DisplayBoard from "./display-board";

export const dynamic = "force-dynamic";
export default async function DisplayPage() {
  const [settings,media,jamaat]=await Promise.all([getCachedSettings(),getMediaPlacements(),getCachedJamaat()]);
  return <DisplayBoard initialNow={Date.now()} initialJamaat={jamaat} initialMedia={media} address={settings.address}/>;
}
