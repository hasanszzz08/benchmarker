import { NextResponse } from "next/server";
import { listUserReports } from "@/lib/supabase";
import { getAuthenticatedUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const NO_CACHE = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
};

export async function GET() {
  const { user, supabase } = await getAuthenticatedUser();

  if (!user || !supabase) {
    return NextResponse.json(
      { error: "Authentication required" },
      { status: 401, headers: NO_CACHE }
    );
  }

  const reports = await listUserReports({
    userId: user.id,
    userClient: supabase,
  });

  return NextResponse.json({ reports }, { status: 200, headers: NO_CACHE });
}
