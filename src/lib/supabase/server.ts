import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { cookies } from "next/headers";

export function isSupabaseServerAuthConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
  );
}

/**
 * Creates a request-scoped Supabase SSR client wired to Next.js cookies().
 * Returns null cleanly when public Supabase auth env vars are missing.
 */
export async function createSupabaseServerClient(): Promise<SupabaseClient | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !anonKey) {
    return null;
  }

  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a Server Component where setting cookies is a no-op;
          // middleware handles refreshing session cookies on response.
        }
      },
    },
  });
}

/**
 * Safely returns the verified Supabase User (and server client) for the current request.
 * Never throws when env vars are missing or cookies are invalid.
 */
export async function getAuthenticatedUser(): Promise<{
  user: User | null;
  supabase: SupabaseClient | null;
}> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { user: null, supabase: null };
  }

  try {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user) {
      return { user: null, supabase };
    }
    return { user, supabase };
  } catch {
    return { user: null, supabase };
  }
}
