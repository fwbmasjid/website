import { NextResponse } from "next/server";
import { getMediaPlacements } from "@/lib/media-store";
export const dynamic = "force-dynamic";
export async function GET() {
  return NextResponse.json({ placements: await getMediaPlacements() }, { headers: {"Cache-Control": "public, max-age=0, must-revalidate"} });
}
