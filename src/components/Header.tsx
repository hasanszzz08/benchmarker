"use client";

import { Crosshair, History, Sparkles, Radio } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

interface HeaderProps {
  onOpenHistory: () => void;
  savedCount: number;
  onOpenRadar?: () => void;
  watchedCount?: number;
}

export function Header({
  onOpenHistory,
  savedCount,
  onOpenRadar,
  watchedCount = 0,
}: HeaderProps) {
  return (
    <header className="no-print sticky top-0 z-40 w-full border-b border-slate-200 dark:border-slate-800/80 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/20 text-white font-bold">
            <Crosshair className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-xl tracking-tight text-slate-900 dark:text-white">
                Bench<span className="text-indigo-600 dark:text-indigo-400">Markr</span>
              </span>
              <span className="px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/60">
                SaaS
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
              Tech Competitor Intelligence &amp; Battlecards
            </p>
          </div>
        </div>

        {/* Right tools */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800">
            <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
            <span>Jina Reader + Multi-Model AI</span>
          </div>

          {/* Change Radar Button */}
          {onOpenRadar && (
            <button
              onClick={onOpenRadar}
              type="button"
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-800/80 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-all text-xs sm:text-sm font-medium shadow-sm"
            >
              <Radio className="w-4 h-4 text-emerald-500" />
              <span className="hidden sm:inline">Change Radar</span>
              {watchedCount > 0 && (
                <span className="px-1.5 py-0.2 bg-emerald-600 text-white text-[11px] font-bold rounded-full">
                  {watchedCount}
                </span>
              )}
            </button>
          )}

          {/* History Button */}
          <button
            onClick={onOpenHistory}
            type="button"
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:border-indigo-400/50 transition-all text-xs sm:text-sm font-medium shadow-sm"
          >
            <History className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <span className="hidden sm:inline">Recent Reports</span>
            {savedCount > 0 && (
              <span className="px-1.5 py-0.2 bg-indigo-600 text-white text-[11px] font-bold rounded-full">
                {savedCount}
              </span>
            )}
          </button>

          {/* Theme Toggle */}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
