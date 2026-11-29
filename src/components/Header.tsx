"use client";

import { History, Radio } from "lucide-react";

interface HeaderProps {
  onOpenHistory: () => void;
  savedCount: number;
  onOpenRadar?: () => void;
  watchedCount?: number;
  onNavigateAnalyzer?: () => void;
  onNavigateAnalytics?: () => void;
}

export function Header({
  onOpenHistory,
  savedCount,
  onOpenRadar,
  watchedCount = 0,
  onNavigateAnalyzer,
  onNavigateAnalytics,
}: HeaderProps) {
  const scrollToId = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <header className="no-print relative z-40 w-full">
      <nav
        aria-label="Primary"
        className="max-w-[1180px] mx-auto px-6 py-[22px] flex items-center justify-between gap-4"
      >
        {/* Left: Mint Triangle + BENCHMARKR */}
        <a
          href="#top"
          className="inline-flex items-center gap-[9px] font-extrabold text-[19px] tracking-[0.16em] text-[#f3f6ff] hover:opacity-95 transition-opacity"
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
        <div className="hidden md:flex items-center gap-[30px] text-[14.5px] font-medium text-[#9aa6c4]">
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

        {/* Right: Ghost Actions */}
        <div className="flex items-center gap-2.5">
          {onOpenRadar && (
            <button
              type="button"
              onClick={onOpenRadar}
              aria-label="Open Change Radar"
              className="md:hidden btn-ghost inline-flex items-center gap-1.5 text-xs font-semibold"
            >
              <Radio className="w-3.5 h-3.5 text-[#5df0a8]" />
              <span>Radar</span>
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
            className="btn-ghost inline-flex items-center gap-2 text-xs sm:text-sm font-semibold"
          >
            <History className="w-4 h-4 text-[#5df0a8]" />
            <span>Recent Reports</span>
            {savedCount > 0 && (
              <span className="px-1.5 py-0.5 bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018] text-[11px] font-extrabold rounded-full leading-none">
                {savedCount}
              </span>
            )}
          </button>
        </div>
      </nav>
    </header>
  );
}
