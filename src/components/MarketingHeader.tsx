"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { ArrowRight } from "lucide-react";
import {
  createSupabaseBrowserClient,
  isSupabaseAuthConfigured,
} from "@/lib/supabase/client";
import { AccountAuthPill } from "@/components/AccountAuthPill";

export function MarketingHeader() {
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(() =>
    isSupabaseAuthConfigured()
  );
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (!mounted) return;
        setUser(data.user ?? null);
        setAuthLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        setAuthLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSignInGoogle = async () => {
    setAuthNotice(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setAuthNotice(
        "Supabase Auth env vars (NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_ANON_KEY) are not configured yet."
      );
      return;
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/analyzer`,
      },
    });
    if (error) {
      setAuthNotice(error.message);
    }
  };

  const handleSignOut = async () => {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
  };

  const navLinkClass = (href: string) =>
    `transition-colors ${
      pathname === href
        ? "text-[#f3f6ff] font-semibold"
        : "text-[#9aa6c4] hover:text-[#f3f6ff]"
    }`;

  return (
    <header className="no-print hero-scrim relative z-40 w-full">
      <nav
        aria-label="Primary Marketing Navigation"
        className="max-w-[1180px] mx-auto px-4 sm:px-6 py-[22px] flex items-center justify-between gap-4"
      >
        {/* Left: Mint ▲ + BENCHMARKR */}
        <Link
          href="/"
          className="inline-flex items-center gap-[9px] font-extrabold text-[17px] sm:text-[19px] tracking-[0.16em] text-[#f3f6ff] hover:opacity-95 transition-opacity shrink-0"
        >
          <span
            aria-hidden="true"
            className="text-[#5df0a8] text-[14px] -translate-y-[1px] select-none"
          >
            ▲
          </span>
          <span>BENCHMARKR</span>
        </Link>

        {/* Center: Features · Pricing · About · Launch App → */}
        <div className="hidden md:flex items-center gap-[28px] text-[14.5px] font-medium">
          <Link href="/features" className={navLinkClass("/features")}>
            Features
          </Link>
          <Link href="/pricing" className={navLinkClass("/pricing")}>
            Pricing
          </Link>
          <Link href="/about" className={navLinkClass("/about")}>
            About
          </Link>
          <Link
            href="/analyzer"
            className="inline-flex items-center gap-1.5 font-semibold text-[#5df0a8] hover:text-[#f3f6ff] transition-colors"
          >
            <span>Launch App</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Right: Google Login Pill + Mobile App link */}
        <div className="flex items-center gap-2.5">
          <Link
            href="/analyzer"
            className="md:hidden btn-ghost !py-2 !px-3 text-xs font-semibold text-[#5df0a8]"
          >
            Launch App →
          </Link>

          <AccountAuthPill
            user={user}
            authLoading={authLoading}
            onSignInGoogle={() => void handleSignInGoogle()}
            onSignOut={() => void handleSignOut()}
            reportsHref="/reports"
            radarHref="/radar"
          />
        </div>
      </nav>

      {authNotice && (
        <div className="max-w-[1180px] mx-auto px-6 pb-3">
          <div className="p-3 rounded-xl bg-[#ffd27a]/10 border border-[#ffd27a]/30 text-xs text-[#ffd27a] flex items-center justify-between gap-2">
            <span>{authNotice}</span>
            <button
              type="button"
              onClick={() => setAuthNotice(null)}
              className="text-[#f3f6ff] font-semibold hover:underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
