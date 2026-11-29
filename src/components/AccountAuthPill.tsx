"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { ChevronDown, Cloud, History, LogOut, Radio } from "lucide-react";

interface AccountAuthPillProps {
  user: User | null;
  authLoading?: boolean;
  onSignInGoogle: () => void;
  onSignOut: () => void;
  cloudCount?: number;
  watchedCount?: number;
  reportsHref?: string;
  radarHref?: string;
  onSelectReports?: () => void;
  onSelectRadar?: () => void;
}

export function GoogleMarkSvg() {
  return (
    <svg aria-hidden="true" className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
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

export function AccountAuthPill({
  user,
  authLoading = false,
  onSignInGoogle,
  onSignOut,
  cloudCount = 0,
  watchedCount = 0,
  reportsHref = "/reports",
  radarHref = "/radar",
  onSelectReports,
  onSelectRadar,
}: AccountAuthPillProps) {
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

  if (authLoading) {
    return (
      <div className="h-9 w-28 rounded-full bg-white/5 border border-[var(--line)] animate-pulse" />
    );
  }

  if (!user) {
    return (
      <button
        type="button"
        onClick={onSignInGoogle}
        className="btn-ghost inline-flex items-center gap-2 !px-3.5 !py-2 text-xs sm:text-sm font-semibold hover:!border-[#5df0a8]/50"
      >
        <GoogleMarkSvg />
        <span>Sign in with Google</span>
      </button>
    );
  }

  const displayName =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined) ||
    user.email?.split("@")[0] ||
    "Account";
  const avatarUrl =
    (user.user_metadata?.avatar_url as string | undefined) ||
    (user.user_metadata?.picture as string | undefined) ||
    "";
  const initials = displayName
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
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

          {onSelectReports ? (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                onSelectReports();
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-[#f3f6ff] hover:bg-white/10 transition-colors"
            >
              <span className="flex items-center gap-2">
                <History className="w-3.5 h-3.5 text-[#5df0a8]" />
                My Cloud Reports
              </span>
              {cloudCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#5df0a8]/15 text-[#5df0a8] text-[10px] font-bold">
                  {cloudCount}
                </span>
              )}
            </button>
          ) : (
            <Link
              href={reportsHref}
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-[#f3f6ff] hover:bg-white/10 transition-colors"
            >
              <span className="flex items-center gap-2">
                <History className="w-3.5 h-3.5 text-[#5df0a8]" />
                My Cloud Reports
              </span>
              {cloudCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#5df0a8]/15 text-[#5df0a8] text-[10px] font-bold">
                  {cloudCount}
                </span>
              )}
            </Link>
          )}

          {onSelectRadar ? (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                onSelectRadar();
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
          ) : (
            <Link
              href={radarHref}
              role="menuitem"
              onClick={() => setMenuOpen(false)}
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
            </Link>
          )}

          <div className="my-1.5 border-t border-[var(--line)]" />

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false);
              onSignOut();
            }}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-300 hover:bg-rose-500/15 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      )}
    </div>
  );
}
