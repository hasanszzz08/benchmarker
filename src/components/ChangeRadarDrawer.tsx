"use client";

import { useState } from "react";
import { WatchedCompetitor } from "@/types";
import {
  X,
  Radio,
  RefreshCw,
  Trash2,
  ExternalLink,
  Plus,
  Clock,
  Sparkles,
  AlertCircle,
  Cloud,
  HardDrive,
} from "lucide-react";

interface ChangeRadarDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  watchedList: WatchedCompetitor[];
  supabaseConfigured: boolean;
  onAddWatch: (url: string) => Promise<void>;
  onRemoveWatch: (url: string) => Promise<void>;
  onCheckNow: () => Promise<void>;
  isChecking: boolean;
  lastCheckSummary: string | null;
}

export function ChangeRadarDrawer({
  isOpen,
  onClose,
  watchedList,
  supabaseConfigured,
  onAddWatch,
  onRemoveWatch,
  onCheckNow,
  isChecking,
  lastCheckSummary,
}: ChangeRadarDrawerProps) {
  const [newUrl, setNewUrl] = useState("");
  const [adding, setAdding] = useState(false);

  if (!isOpen) return null;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUrl.trim()) return;
    setAdding(true);
    try {
      await onAddWatch(newUrl.trim());
      setNewUrl("");
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity"
      />

      {/* Slide-over panel */}
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl h-full flex flex-col z-10">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Radio className="w-5 h-5 text-emerald-500 animate-pulse" />
              <h3 className="font-bold text-slate-900 dark:text-white text-base">
                Live Change Radar
              </h3>
              <span className="px-2 py-0.5 text-xs font-bold bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-full">
                {watchedList.length}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
              {supabaseConfigured ? (
                <>
                  <Cloud className="w-3 h-3 text-emerald-500" />
                  <span>Supabase Synced · Weekly Cron Active (Mon 9am UTC)</span>
                </>
              ) : (
                <>
                  <HardDrive className="w-3 h-3 text-amber-500" />
                  <span>Local Fallback Mode (Set Supabase keys for cloud &amp; cron)</span>
                </>
              )}
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Manual Add + Check Now Bar */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-3">
          <form onSubmit={handleAdd} className="flex items-center gap-2">
            <input
              type="text"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              disabled={adding || isChecking}
              placeholder="https://competitor.com"
              className="flex-1 px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={adding || !newUrl.trim()}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-800 dark:bg-slate-700 hover:bg-slate-700 text-xs font-bold text-white disabled:opacity-50 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{adding ? "Adding..." : "Watch"}</span>
            </button>
          </form>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Compares live Jina snapshots &amp; summarizes shifts with AI.
            </span>
            <button
              type="button"
              disabled={isChecking || watchedList.length === 0}
              onClick={onCheckNow}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white shadow-sm disabled:opacity-50 transition-all shrink-0"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isChecking ? "animate-spin" : ""}`}
              />
              <span>{isChecking ? "Scanning..." : "Check Now"}</span>
            </button>
          </div>

          {lastCheckSummary && (
            <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 text-[11px] text-indigo-800 dark:text-indigo-200 flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
              <span>{lastCheckSummary}</span>
            </div>
          )}
        </div>

        {/* Watched Competitors List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {watchedList.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center p-6 text-slate-400">
              <Radio className="w-10 h-10 stroke-1 text-slate-300 dark:text-slate-700 mb-2" />
              <p className="font-semibold text-sm text-slate-600 dark:text-slate-300">
                No watched competitors yet
              </p>
              <p className="text-xs text-slate-400 mt-1 max-w-xs">
                Click &ldquo;Watch for Changes&rdquo; on any competitor card in a report or add a URL above to track pricing and positioning changes.
              </p>
            </div>
          ) : (
            watchedList.map((item) => {
              const checkedLabel = item.last_checked_at
                ? new Date(item.last_checked_at).toLocaleString("en-US", {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "Pending initial scan";

              return (
                <div
                  key={item.url}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 hover:text-indigo-500 flex items-center gap-1.5 truncate"
                    >
                      <span className="truncate">{item.url}</span>
                      <ExternalLink className="w-3 h-3 shrink-0 text-slate-400" />
                    </a>

                    <button
                      type="button"
                      onClick={() => onRemoveWatch(item.url)}
                      className="p-1 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors shrink-0"
                      title="Stop watching"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {checkedLabel}
                    </span>
                    {item.last_content_hash && (
                      <code className="font-mono text-[10px] bg-slate-200/70 dark:bg-slate-800 px-1.5 py-0.2 rounded">
                        #{item.last_content_hash.slice(0, 8)}
                      </code>
                    )}
                  </div>

                  {item.last_change_summary && (
                    <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 leading-relaxed flex items-start gap-2">
                      <AlertCircle className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                      <span>{item.last_change_summary}</span>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
