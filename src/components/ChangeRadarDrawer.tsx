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
        className="fixed inset-0 bg-[#04060f]/75 backdrop-blur-sm transition-opacity"
      />

      {/* Slide-over panel */}
      <div className="relative w-full max-w-lg bg-[#060a18]/92 backdrop-blur-xl border-l border-[var(--line-strong)] shadow-2xl h-full flex flex-col z-10 text-[#f3f6ff]">
        {/* Header */}
        <div className="p-5 border-b border-[var(--line)] flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Radio className="w-5 h-5 text-[#5df0a8] animate-pulse" />
              <h3 className="font-bold text-[#f3f6ff] text-base">
                Live Change Radar
              </h3>
              <span className="px-2 py-0.5 text-xs font-bold bg-[#5df0a8]/15 text-[#5df0a8] border border-[#5df0a8]/30 rounded-full">
                {watchedList.length}
              </span>
            </div>
            <p className="text-[11px] text-[#9aa6c4] mt-1 flex items-center gap-1.5">
              {supabaseConfigured ? (
                <>
                  <Cloud className="w-3 h-3 text-[#5df0a8]" />
                  <span>Supabase Synced · Weekly Cron Active (Mon 9am UTC)</span>
                </>
              ) : (
                <>
                  <HardDrive className="w-3 h-3 text-[#ffd27a]" />
                  <span>Local Fallback Mode (Set Supabase keys for cloud &amp; cron)</span>
                </>
              )}
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#9aa6c4] hover:text-[#f3f6ff] hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Manual Add + Check Now Bar */}
        <div className="p-4 border-b border-[var(--line)] bg-[#040a1e]/55 space-y-3">
          <form onSubmit={handleAdd} className="flex items-center gap-2">
            <input
              type="text"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              disabled={adding || isChecking}
              placeholder="https://competitor.com"
              className="flex-1 px-3.5 py-2 text-xs bg-[#04060f]/80 border border-[var(--line-strong)] rounded-xl text-[#f3f6ff] placeholder-[#6b7796] focus:outline-none focus:ring-2 focus:ring-[#5df0a8]/70"
            />
            <button
              type="submit"
              disabled={adding || !newUrl.trim()}
              className="btn-ghost inline-flex items-center gap-1 !py-2 !px-3.5 text-xs font-bold disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5 text-[#5df0a8]" />
              <span>{adding ? "Adding..." : "Watch"}</span>
            </button>
          </form>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#9aa6c4]">
              Compares live Jina snapshots &amp; summarizes shifts with AI.
            </span>
            <button
              type="button"
              disabled={isChecking || watchedList.length === 0}
              onClick={onCheckNow}
              className="btn btn-primary !py-1.5 !px-4 text-xs font-bold shrink-0"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isChecking ? "animate-spin" : ""}`}
              />
              <span>{isChecking ? "Scanning..." : "Check Now"}</span>
            </button>
          </div>

          {lastCheckSummary && (
            <div className="p-2.5 rounded-xl bg-[#5df0a8]/10 border border-[#5df0a8]/25 text-[11px] text-[#5df0a8] flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>{lastCheckSummary}</span>
            </div>
          )}
        </div>

        {/* Watched Competitors List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {watchedList.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center p-6 text-[#9aa6c4]">
              <Radio className="w-10 h-10 stroke-1 text-[#6b7796] mb-2" />
              <p className="font-semibold text-sm text-[#f3f6ff]">
                No watched competitors yet
              </p>
              <p className="text-xs text-[#6b7796] mt-1 max-w-xs">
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
                  className="p-4 rounded-xl border border-[var(--line)] bg-[#040a1e]/60 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs sm:text-sm font-bold text-[#f3f6ff] hover:text-[#5df0a8] flex items-center gap-1.5 truncate"
                    >
                      <span className="truncate">{item.url}</span>
                      <ExternalLink className="w-3 h-3 shrink-0 text-[#6b7796]" />
                    </a>

                    <button
                      type="button"
                      onClick={() => onRemoveWatch(item.url)}
                      className="p-1 text-[#9aa6c4] hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition-colors shrink-0"
                      title="Stop watching"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-3 text-[11px] text-[#9aa6c4]">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#5df0a8]" />
                      {checkedLabel}
                    </span>
                    {item.last_content_hash && (
                      <code className="font-mono text-[10px] bg-white/10 text-[#9aa6c4] px-1.5 py-0.5 rounded">
                        #{item.last_content_hash.slice(0, 8)}
                      </code>
                    )}
                  </div>

                  {item.last_change_summary && (
                    <div className="p-2.5 rounded-lg bg-[#060a18]/80 border border-[var(--line)] text-xs text-[#9aa6c4] leading-relaxed flex items-start gap-2">
                      <AlertCircle className="w-3.5 h-3.5 text-[#5df0a8] shrink-0 mt-0.5" />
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
