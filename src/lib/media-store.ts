import { BRAND_LOGO } from "./brand";
import { remoteRead, remoteWrite, remoteReadFile } from "./remote-storage";
import { cloudflareStorage } from "./cloudflare-storage";
import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import { isUploadUrl, type MediaAsset, type MediaPlacements, type MediaSlot } from "./media";

const bundledMedia=["logo.png","imam-youssef-fdilat.jpg"];
export async function getMediaPlacements(): Promise<MediaPlacements> {
  return remoteRead<MediaPlacements>("media_placements", {});
}

export async function setMediaPlacement(slot: MediaSlot, placement: { url: string; alt: string }) {
  if (placement.url && !isUploadUrl(placement.url)) throw new Error("Invalid image URL");
  if (placement.url && placement.url!==BRAND_LOGO && !bundledMedia.some(name=>placement.url==="/uploads/"+name) && !(await remoteReadFile(placement.url.split("/").at(-1)!))) {
    throw new Error("The selected photo does not exist.");
  }
  const placements = await getMediaPlacements();
  // Clearing a placement is intentionally non-destructive.
  if (placement.url) placements[slot] = placement;
  else delete placements[slot];
  await remoteWrite("media_placements", placements);
  return placements;
}

export async function listMedia(): Promise<MediaAsset[]> {
  const assets = new Map<string, MediaAsset>();
  assets.set("fwb-logo.svg",{name:"fwb-logo.svg",url:BRAND_LOGO});
  // Retain all previously uploaded files, independent of the pages using them.
  const storage = cloudflareStorage();
  if (storage?.listUploads) {
    for (const file of await storage.listUploads()) {
      const name = file.key.slice("uploads/".length);
      const url = "/api/media/" + name;
      if (isUploadUrl(url)) assets.set(name, { name, url, size: file.size, uploaded: file.uploaded.toISOString() });
    }
  }
  // Local development and committed legacy images.
  try {
    const dir = join(process.cwd(), "public", "uploads");
    for (const name of await readdir(dir)) {
      const url = "/uploads/" + name;
      if (isUploadUrl(url) && !assets.has(name)) {
        const file = await stat(join(dir, name));
        assets.set(name, { name, url, size: file.size });
      }
    }
  } catch {}
  for(const name of bundledMedia) if(!assets.has(name)) assets.set(name,{name,url:"/uploads/"+name});
  // A fallback-period media assignment remains reusable even if it lives in DO storage.
  for (const placement of Object.values(await getMediaPlacements())) {
    if (!placement?.url || !isUploadUrl(placement.url)) continue;
    const name = placement.url.split("/").at(-1)!;
    if (!assets.has(name)) assets.set(name, { name, url: placement.url });
  }
  return [...assets.values()].sort((a,b) => (b.uploaded ?? "").localeCompare(a.uploaded ?? "") || a.name.localeCompare(b.name));
}
