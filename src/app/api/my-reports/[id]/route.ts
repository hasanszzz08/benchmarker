import { NextRequest, NextResponse } from "next/server";
import { deleteUserReport } from "@/lib/supabase";
import { getAuthenticatedUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  if (!id?.trim()) {
    return NextResponse.json({ error: "Report id is required" }, { status: 400 });
  }

  const { user, supabase } = await getAuthenticatedUser();
  if (!user || !supabase) {
    return NextResponse.json(
      { error: "Authentication required" },
      { status: 401 }
    );
  }

  const result = await deleteUserReport({
    id: id.trim(),
    userId: user.id,
    userClient: supabase,
  });

  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }

  if (!result.deleted) {
    return NextResponse.json(
      { error: "Report not found or access denied" },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true, id: id.trim() }, { status: 200 });
}
