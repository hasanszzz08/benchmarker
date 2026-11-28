import { NextRequest, NextResponse } from "next/server";
import { normalizeUrl, scrapeUrl } from "@/lib/scraper";
import { computeContentHash } from "@/lib/monitor";
import {
  listWatchedCompetitors,
  removeWatchedCompetitor,
  upsertWatchedCompetitor,
} from "@/lib/supabase";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const NO_CACHE = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
};

export async function GET() {
  const { configured, competitors } = await listWatchedCompetitors();
  return NextResponse.json(
    { configured, competitors },
    { status: 200, headers: NO_CACHE }
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      url?: string;
      alertEmail?: string;
    };
    const cleanUrl = normalizeUrl(body.url || "");
    if (!cleanUrl) {
      return NextResponse.json(
        { error: "Valid competitor URL is required." },
        { status: 400, headers: NO_CACHE }
      );
    }

    const scraped = await scrapeUrl(cleanUrl, 8000);
    const snapshot = scraped.success ? scraped.content : null;
    const hash = snapshot ? computeContentHash(snapshot) : null;

    const { configured, item } = await upsertWatchedCompetitor({
      url: cleanUrl,
      lastContentHash: hash,
      lastSnapshot: snapshot,
      lastChangeSummary: scraped.success
        ? "Initial snapshot captured and monitoring active."
        : "Watch enabled (initial page scrape blocked; will retry on check).",
      alertEmail: body.alertEmail?.trim() || null,
    });

    return NextResponse.json(
      {
        success: true,
        configured,
        storedIn: configured ? "supabase" : "local",
        item,
      },
      { status: 200, headers: NO_CACHE }
    );
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to watch competitor.";
    return NextResponse.json(
      { error: message },
      { status: 500, headers: NO_CACHE }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const urlParam = req.nextUrl.searchParams.get("url");
    let rawUrl = urlParam || "";
    if (!rawUrl) {
      const body = (await req.json().catch(() => ({}))) as { url?: string };
      rawUrl = body.url || "";
    }
    const cleanUrl = normalizeUrl(rawUrl);
    if (!cleanUrl) {
      return NextResponse.json(
        { error: "Competitor URL is required." },
        { status: 400, headers: NO_CACHE }
      );
    }

    await removeWatchedCompetitor(cleanUrl);
    return NextResponse.json(
      { success: true, url: cleanUrl },
      { status: 200, headers: NO_CACHE }
    );
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to remove watched competitor.";
    return NextResponse.json(
      { error: message },
      { status: 500, headers: NO_CACHE }
    );
  }
}
