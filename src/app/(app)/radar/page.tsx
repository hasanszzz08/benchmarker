"use client";

import { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Clock,
  Cloud,
  ExternalLink,
  HardDrive,
  Plus,
  Radio,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useReportWorkspace } from "@/context/ReportContext";

export default function ChangeRadarPage() {
  const {
    activeReport,
    user,
    authLoading,
    signInWithGoogle,
    watchedList,
    watchedUrls,
    supabaseConfigured,
    watchingBusyUrl,
    isCheckingRadar,
    lastCheckSummary,
    addWatch,
    removeWatch,
    checkRadarNow,
  } = useReportWorkspace();

  const [newUrl, setNewUrl] = useState("");
  const [adding, setAdding] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUrl.trim()) return;
    setAdding(true);
    try {
      await addWatch(newUrl.trim());
      setNewUrl("");
    } finally {
      setAdding(false);
    }
  };

  const unwatchedFromActive = (activeReport?.competitors || []).filter(
    (c) => c.url && !watchedUrls.has(c.url)
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="glass-panel p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="eyebrow !mb-1">Automated Surveillance</span>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#f3f6ff] flex items-center gap-2.5">
            <Radio className="w-5 h-5 text-[#5df0a8] animate-pulse" />
            <span>Live Change Radar</span>
            <span className="px-2.5 py-0.5 text-xs font-bold bg-[#5df0a8]/15 text-[#5df0a8] border border-[#5df0a8]/30 rounded-full">
              {watchedList.length}
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-[#9aa6c4] mt-1 flex items-center gap-1.5">
            {supabaseConfigured ? (
              <>
                <Cloud className="w-3.5 h-3.5 text-[#5df0a8]" />
                <span>
                  Supabase RLS Cloud Sync Active · Weekly Cron Runs Mondays at 9am UTC
                </span>
              </>
            ) : (
              <>
                <HardDrive className="w-3.5 h-3.5 text-[#ffd27a]" />
                <span>
                  Guest Local Storage Mode · Sign in with Google for weekly cloud cron alerts
                </span>
              </>
            )}
          </p>
        </div>

        <button
          type="button"
          disabled={isCheckingRadar || watchedList.length === 0}
          onClick={() => void checkRadarNow()}
          className="btn btn-primary !py-2.5 !px-5 text-xs sm:text-sm font-bold"
        >
          <RefreshCw
            className={`w-4 h-4 ${isCheckingRadar ? "animate-spin" : ""}`}
          />
          <span>{isCheckingRadar ? "Scanning Live URLs..." : "Check Now"}</span>
        </button>
      </div>

      {/* Guest prompt if logged out */}
      {!authLoading && !user && (
        <div className="glass-panel px-4 py-3 flex flex-wrap items-center justify-between gap-3 border-[var(--line-strong)]">
          <p className="text-xs sm:text-sm text-[#9aa6c4]">
            Sign in with Google to save reports to your cloud account &amp; enable Weekly Change Radar.
          </p>
          <button
            type="button"
            onClick={() => void signInWithGoogle("/radar")}
            className="btn-ghost inline-flex items-center gap-2 !py-1.5 !px-3.5 text-xs font-bold !border-[#5df0a8]/35 text-[#5df0a8] shrink-0"
          >
            <span>Sign in with Google</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Add URL Card */}
      <div className="glass-panel-strong p-5 sm:p-6 space-y-4">
        <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={newUrl}
            onChange={(e) => setNewUrl(e.target.value)}
            disabled={adding || isCheckingRadar}
            placeholder="https://competitor.com/pricing"
            className="flex-1 px-4 py-3 text-sm bg-[#040a1e]/75 border border-[var(--line-strong)] rounded-xl text-[#f3f6ff] placeholder-[#6b7796] focus:outline-none focus:ring-2 focus:ring-[#5df0a8]/70"
          />
          <button
            type="submit"
            disabled={adding || !newUrl.trim()}
            className="btn btn-outline !py-3 !px-5 text-xs sm:text-sm font-bold shrink-0"
          >
            <Plus className="w-4 h-4 text-[#5df0a8]" />
            <span>{adding ? "Capturing Baseline..." : "Add to Radar"}</span>
          </button>
        </form>

        {/* Quick suggestions from active report */}
        {unwatchedFromActive.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--line)]">
            <span className="text-[11px] font-semibold text-[#9aa6c4]">
              Quick-add from active report ({activeReport?.user_product.name}):
            </span>
            {unwatchedFromActive.map((comp) => (
              <button
                key={comp.url}
                type="button"
                disabled={watchingBusyUrl === comp.url}
                onClick={() => void addWatch(comp.url)}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-[#5df0a8]/10 text-[#5df0a8] border border-[#5df0a8]/25 hover:bg-[#5df0a8]/20 transition-colors disabled:opacity-50"
              >
                <Plus className="w-3 h-3" />
                <span>Watch {comp.name}</span>
              </button>
            ))}
          </div>
        )}

        {lastCheckSummary && (
          <div className="p-3 rounded-xl bg-[#5df0a8]/10 border border-[#5df0a8]/25 text-xs text-[#5df0a8] flex items-center gap-2">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>{lastCheckSummary}</span>
          </div>
        )}
      </div>

      {/* Watched Competitors Grid */}
      {watchedList.length === 0 ? (
        <div className="glass-panel p-12 text-center space-y-2">
          <Radio className="w-10 h-10 stroke-1 text-[#6b7796] mx-auto" />
          <h2 className="text-base font-bold text-[#f3f6ff]">
            No competitors being watched yet
          </h2>
          <p className="text-xs text-[#9aa6c4] max-w-md mx-auto">
            Add any competitor pricing or homepage URL above to monitor content SHA-256 hashes and receive AI-summarized messaging shift alerts.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {watchedList.map((item) => {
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
                className="glass-panel p-5 flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-bold text-[#f3f6ff] hover:text-[#5df0a8] flex items-center gap-1.5 truncate"
                    >
                      <span className="truncate">{item.url}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#6b7796]" />
                    </a>

                    <button
                      type="button"
                      disabled={watchingBusyUrl === item.url}
                      onClick={() => void removeWatch(item.url)}
                      className="p-1.5 text-[#9aa6c4] hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition-colors shrink-0 disabled:opacity-50"
                      title="Stop watching"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-3 text-[11px] text-[#9aa6c4] mt-2">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#5df0a8]" />
                      {checkedLabel}
                    </span>
                    {item.last_content_hash && (
                      <code className="font-mono text-[10px] bg-white/10 text-[#9aa6c4] px-2 py-0.5 rounded-full">
                        #{item.last_content_hash.slice(0, 8)}
                      </code>
                    )}
                  </div>
                </div>

                {item.last_change_summary && (
                  <div className="p-3 rounded-xl bg-[#040a1e]/70 border border-[var(--line)] text-xs text-[#9aa6c4] leading-relaxed flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-[#5df0a8] shrink-0 mt-0.5" />
                    <span>{item.last_change_summary}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
