import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function getSafeRedirectPath(rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return "/";
  }
  return rawNext;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const nextPath = getSafeRedirectPath(searchParams.get("next"));

  if (code) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      try {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error) {
          const forwardedHost = request.headers.get("x-forwarded-host");
          const isLocalEnv = process.env.NODE_ENV === "development";
          if (isLocalEnv) {
            return NextResponse.redirect(`${origin}${nextPath}`);
          }
          if (forwardedHost) {
            return NextResponse.redirect(`https://${forwardedHost}${nextPath}`);
          }
          return NextResponse.redirect(`${origin}${nextPath}`);
        }
      } catch (err) {
        console.error("[Auth Callback Error]:", err);
      }
    }
  }

  return NextResponse.redirect(`${origin}/?auth_error=oauth_callback_failed`);
}
