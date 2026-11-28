import { NextRequest, NextResponse } from "next/server";
import { checkWatchedCompetitors } from "@/lib/monitor";

export const maxDuration = 60;
export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * Automated weekly competitor change detection handler triggered by Vercel Schedules.
 * Strictly requires Authorization: Bearer ${process.env.CRON_SECRET}.
 */
export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = req.headers.get("authorization");

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const summary = await checkWatchedCompetitors();
    return NextResponse.json(
      {
        success: true,
        checkedAt: new Date().toISOString(),
        ...summary,
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Cron change check failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
