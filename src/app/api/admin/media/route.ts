import { NextRequest, NextResponse } from "next/server";
import { getAdminUser } from "@/lib/auth";
import { unauthorized, serverError } from "@/lib/admin-routes";
import { getMediaPlacements, listMedia, setMediaPlacement } from "@/lib/media-store";
import { isUploadUrl, isMediaSlot } from "@/lib/media";

export const dynamic = "force-dynamic";
export async function GET(req: NextRequest) {
  if (!getAdminUser(req)) return unauthorized();
  try {
    return NextResponse.json({ assets: await listMedia(), placements: await getMediaPlacements() }, { headers: { "Cache-Control": "private, no-store" } });
  } catch(e) { return serverError("load the media library", e); }
}

export async function POST(req: NextRequest) {
  if (!getAdminUser(req)) return unauthorized();
  const body = await req.json().catch(() => null);
  if (!body || !isMediaSlot(body.slot) || (body.url !== "" && !isUploadUrl(body.url)) || typeof body.alt !== "string" || body.alt.length > 300) {
    return NextResponse.json({ error: "Choose an uploaded image and enter a description (up to 300 characters)." }, { status: 400 });
  }
  if (body.url && !body.alt.trim()) return NextResponse.json({ error: "Describe the image for screen reader users." }, { status: 400 });
  try {
    const placements = await setMediaPlacement(body.slot, { url: body.url, alt: body.alt.trim() });
    return NextResponse.json({ placements });
  } catch(e) { return serverError("save this placement", e); }
}
