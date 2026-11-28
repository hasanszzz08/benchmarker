import { NextRequest, NextResponse } from "next/server";
import { checkWatchedCompetitors } from "@/lib/monitor";

export const maxDuration = 60;
export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * Manual "Check Now" endpoint invoked from the Change Radar dashboard widget.
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      items?: Array<{
        url: string;
        last_content_hash?: string | null;
        last_snapshot?: string | null;
      }>;
    };

    const summary = await checkWatchedCompetitors(body.items);
    return NextResponse.json(
      { success: true, ...summary },
      {
        status: 200,
        headers: { "Cache-Control": "no-store, max-age=0" },
      }
    );
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to check watched competitors.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
