"use client";

import { useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import {
  ChevronDown,
  Cloud,
  History,
  LogOut,
  Radio,
} from "lucide-react";

interface HeaderProps {
  onOpenHistory: () => void;
  savedCount: number;
  onOpenRadar?: () => void;
  watchedCount?: number;
  onNavigateAnalyzer?: () => void;
  onNavigateAnalytics?: () => void;
  user?: User | null;
  authLoading?: boolean;
  onSignInGoogle?: () => void;
  onSignOut?: () => void;
}

function GoogleIcon() {
  return (
    <svg
      aria-hidden="true"
      className="w-4 h-4 shrink-0"
      viewBox="0 0 24 24"
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function Header({
  onOpenHistory,
  savedCount,
  onOpenRadar,
  watchedCount = 0,
  onNavigateAnalyzer,
  onNavigateAnalytics,
  user = null,
  authLoading = false,
  onSignInGoogle,
  onSignOut,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setAvatarError(false);
  }, [user?.id]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const scrollToId = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ||
    (user?.user_metadata?.name as string | undefined) ||
    user?.email?.split("@")[0] ||
    "Account";
  const avatarUrl =
    (user?.user_metadata?.avatar_url as string | undefined) ||
    (user?.user_metadata?.picture as string | undefined) ||
    "";
  const initials = displayName
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <header className="no-print relative z-40 w-full">
      <nav
        aria-label="Primary"
        className="max-w-[1180px] mx-auto px-4 sm:px-6 py-[22px] flex items-center justify-between gap-3"
      >
        {/* Left: Mint Triangle + BENCHMARKR */}
        <a
          href="#top"
          className="inline-flex items-center gap-[9px] font-extrabold text-[17px] sm:text-[19px] tracking-[0.16em] text-[#f3f6ff] hover:opacity-95 transition-opacity shrink-0"
        >
          <span
            aria-hidden="true"
            className="text-[#5df0a8] text-[14px] -translate-y-[1px] select-none"
          >
            ▲
          </span>
          <span>BENCHMARKR</span>
        </a>

        {/* Center Nav Links */}
        <div className="hidden lg:flex items-center gap-[28px] text-[14.5px] font-medium text-[#9aa6c4]">
          <a
            href="#analyzer"
            onClick={(e) => {
              if (onNavigateAnalyzer) {
                e.preventDefault();
                onNavigateAnalyzer();
              }
            }}
            className="hover:text-[#f3f6ff] transition-colors"
          >
            Analyzer
          </a>
          <a
            href="#features"
            onClick={(e) => {
              e.preventDefault();
              scrollToId("features");
            }}
            className="hover:text-[#f3f6ff] transition-colors"
          >
            Features
          </a>
          <a
            href="#analytics-showcase"
            onClick={(e) => {
              if (onNavigateAnalytics) {
                e.preventDefault();
                onNavigateAnalytics();
              } else {
                e.preventDefault();
                scrollToId("analytics-showcase");
              }
            }}
            className="hover:text-[#f3f6ff] transition-colors"
          >
            Analytics
          </a>
          {onOpenRadar && (
            <button
              type="button"
              onClick={onOpenRadar}
              className="inline-flex items-center gap-1.5 hover:text-[#5df0a8] transition-colors cursor-pointer"
            >
              <Radio className="w-3.5 h-3.5 text-[#5df0a8]" />
              <span>Change Radar</span>
              {watchedCount > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-[#5df0a8]/15 text-[#5df0a8] border border-[#5df0a8]/30 leading-none">
                  {watchedCount}
                </span>
              )}
            </button>
          )}
        </div>

        {/* Right: Reports + Google Auth */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {onOpenRadar && (
            <button
              type="button"
              onClick={onOpenRadar}
              aria-label="Open Change Radar"
              className="lg:hidden btn-ghost inline-flex items-center gap-1.5 !px-3 !py-2 text-xs font-semibold"
            >
              <Radio className="w-3.5 h-3.5 text-[#5df0a8]" />
              <span className="hidden sm:inline">Radar</span>
              {watchedCount > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-[#5df0a8] text-[#032018] leading-none">
                  {watchedCount}
                </span>
              )}
            </button>
          )}

          <button
            onClick={onOpenHistory}
            type="button"
            className="btn-ghost inline-flex items-center gap-2 !px-3.5 !py-2 text-xs sm:text-sm font-semibold"
          >
            <History className="w-4 h-4 text-[#5df0a8]" />
            <span className="hidden sm:inline">
              {user ? "Cloud Reports" : "Recent Reports"}
            </span>
            {savedCount > 0 && (
              <span className="px-1.5 py-0.5 bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018] text-[11px] font-extrabold rounded-full leading-none">
                {savedCount}
              </span>
            )}
          </button>

          {/* Auth Account Pill or Sign in with Google */}
          {authLoading ? (
            <div className="h-9 w-28 rounded-full bg-white/5 border border-[var(--line)] animate-pulse" />
          ) : user ? (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="btn-ghost inline-flex items-center gap-2 !pl-1.5 !pr-3 !py-1.5 text-xs sm:text-sm font-semibold"
              >
                {avatarUrl && !avatarError ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarError(true)}
                    className="w-6 h-6 rounded-full object-cover border border-[#5df0a8]/50"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018] text-[11px] font-black flex items-center justify-center">
                    {initials || "U"}
                  </span>
                )}
                <span className="hidden sm:inline max-w-[120px] truncate text-[#f3f6ff]">
                  {displayName}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#9aa6c4] transition-transform ${
                    menuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2.5 w-64 rounded-2xl bg-[#060a18]/95 backdrop-blur-xl border border-[var(--line-strong)] shadow-2xl p-2 z-50"
                >
                  <div className="px-3 py-2.5 border-b border-[var(--line)] mb-1.5">
                    <p className="text-xs font-bold text-[#f3f6ff] truncate">
                      {displayName}
                    </p>
                    {user.email && (
                      <p className="text-[11px] text-[#9aa6c4] truncate mt-0.5">
                        {user.email}
                      </p>
                    )}
                    <span className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5df0a8]/12 text-[#5df0a8] border border-[#5df0a8]/25">
                      <Cloud className="w-2.5 h-2.5" />
                      Cloud Sync Active
                    </span>
                  </div>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenHistory();
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-[#f3f6ff] hover:bg-white/10 transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <Cloud className="w-3.5 h-3.5 text-[#5df0a8]" />
                      My Cloud Reports
                    </span>
                    {savedCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#5df0a8]/15 text-[#5df0a8] text-[10px] font-bold">
                        {savedCount}
                      </span>
                    )}
                  </button>

                  {onOpenRadar && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenRadar();
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-[#f3f6ff] hover:bg-white/10 transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <Radio className="w-3.5 h-3.5 text-[#3a6cff]" />
                        Watched Competitors
                      </span>
                      {watchedCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-[#3a6cff]/20 text-[#9fc4ff] text-[10px] font-bold">
                          {watchedCount}
                        </span>
                      )}
                    </button>
                  )}

                  <div className="my-1.5 border-t border-[var(--line)]" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onSignOut?.();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-300 hover:bg-rose-500/15 transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            onSignInGoogle && (
              <button
                type="button"
                onClick={onSignInGoogle}
                className="btn-ghost inline-flex items-center gap-2 !px-3.5 !py-2 text-xs sm:text-sm font-semibold hover:!border-[#5df0a8]/50"
              >
                <GoogleIcon />
                <span>Sign in with Google</span>
              </button>
            )
          )}
        </div>
      </nav>
    </header>
  );
}
