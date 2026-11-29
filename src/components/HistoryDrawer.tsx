"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { AnalysisResponse } from "@/types";
import type { SavedCloudReportRecord } from "@/lib/supabase";
import {
  getRecentReports,
  deleteReport,
  clearAllReports,
} from "@/lib/storage";
import {
  Check,
  Cloud,
  HardDrive,
  History,
  Loader2,
  Share2,
  Trash2,
  X,
} from "lucide-react";

interface HistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectReport: (report: AnalysisResponse) => void;
  currentReportId?: string;
  user?: User | null;
  cloudReports?: SavedCloudReportRecord[];
  isLoadingCloud?: boolean;
  onRefreshCloud?: () => void;
  onDeleteCloudReport?: (id: string) => Promise<void>;
}

export function HistoryDrawer({
  isOpen,
  onClose,
  onSelectReport,
  currentReportId,
  user = null,
  cloudReports = [],
  isLoadingCloud = false,
  onRefreshCloud,
  onDeleteCloudReport,
}: HistoryDrawerProps) {
  const [localReports, setLocalReports] = useState<AnalysisResponse[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [deletingCloudId, setDeletingCloudId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (user) {
      onRefreshCloud?.();
    } else {
      setLocalReports(getRecentReports());
    }
  }, [isOpen, user, onRefreshCloud]);

  const handleCopyShareLink = async (
    e: React.MouseEvent,
    sharePath: string,
    key: string
  ) => {
    e.stopPropagation();
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}${sharePath}`
        : sharePath;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      // Ignore clipboard failures on non-HTTPS previews
    }
  };

  const handleDeleteLocal = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const updated = deleteReport(id);
    setLocalReports(updated);
  };

  const handleDeleteCloud = async (e: React.MouseEvent, cloudId: string) => {
    e.stopPropagation();
    if (!onDeleteCloudReport) return;
    setDeletingCloudId(cloudId);
    try {
      await onDeleteCloudReport(cloudId);
    } finally {
      setDeletingCloudId(null);
    }
  };

  const handleClearAll = () => {
    if (confirm("Are you sure you want to clear all saved reports?")) {
      clearAllReports();
      setLocalReports([]);
    }
  };

  if (!isOpen) return null;

  const isCloudMode = Boolean(user);
  const count = isCloudMode ? cloudReports.length : localReports.length;

  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#04060f]/75 backdrop-blur-sm transition-opacity"
      />

      {/* Slide-over panel */}
      <div className="relative w-full max-w-md bg-[#060a18]/92 backdrop-blur-xl border-l border-[var(--line-strong)] shadow-2xl h-full flex flex-col z-10 text-[#f3f6ff]">
        {/* Header */}
        <div className="p-5 border-b border-[var(--line)] flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              {isCloudMode ? (
                <Cloud className="w-5 h-5 text-[#5df0a8]" />
              ) : (
                <History className="w-5 h-5 text-[#5df0a8]" />
              )}
              <h3 className="font-bold text-[#f3f6ff] text-base">
                {isCloudMode ? "My Cloud Reports" : "Recent Competitor Reports"}
              </h3>
              <span className="px-2 py-0.5 text-xs font-bold bg-[#5df0a8]/15 text-[#5df0a8] border border-[#5df0a8]/30 rounded-full">
                {count}
              </span>
            </div>
            <p className="text-[11px] text-[#9aa6c4] mt-1 flex items-center gap-1.5">
              {isCloudMode ? (
                <>
                  <Cloud className="w-3 h-3 text-[#5df0a8]" />
                  <span>Synced to your Google account via Supabase RLS</span>
                </>
              ) : (
                <>
                  <HardDrive className="w-3 h-3 text-[#ffd27a]" />
                  <span>Saved in localStorage (Sign in with Google to sync)</span>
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

        {/* List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {isCloudMode ? (
            isLoadingCloud && cloudReports.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-center p-6 text-[#9aa6c4]">
                <Loader2 className="w-8 h-8 animate-spin text-[#5df0a8] mb-2" />
                <p className="text-xs font-medium">Loading your cloud reports...</p>
              </div>
            ) : cloudReports.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-center p-6 text-[#9aa6c4]">
                <Cloud className="w-10 h-10 stroke-1 text-[#6b7796] mb-2" />
                <p className="font-semibold text-sm text-[#f3f6ff]">
                  No cloud reports yet
                </p>
                <p className="text-xs text-[#6b7796] mt-1">
                  Run a competitor analysis while signed in and your shareable report will sync here automatically.
                </p>
              </div>
            ) : (
              cloudReports.map((record) => {
                const report: AnalysisResponse = {
                  ...record.report_data,
                  share_slug: record.slug,
                  share_url: `/report/${record.slug}`,
                };
                const isCurrent = report.id === currentReportId;
                const sharePath = `/report/${record.slug}`;
                const dateStr = new Date(record.created_at).toLocaleDateString(
                  "en-US",
                  {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  }
                );

                return (
                  <div
                    key={record.id}
                    onClick={() => {
                      onSelectReport(report);
                      onClose();
                    }}
                    className={`p-4 rounded-xl border cursor-pointer transition-all ${
                      isCurrent
                        ? "bg-[#5df0a8]/12 border-[#5df0a8]/55"
                        : "bg-[#040a1e]/60 border-[var(--line)] hover:border-[#5df0a8]/35 hover:bg-white/5"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-[#f3f6ff] text-sm truncate">
                            {report.user_product?.name || record.user_url}
                          </span>
                          {isCurrent && (
                            <span className="px-2 py-0.5 rounded-full bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018] text-[10px] font-extrabold shrink-0">
                              Active
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#6b7796] mt-0.5 truncate max-w-[240px]">
                          {record.user_url}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) =>
                            handleCopyShareLink(e, sharePath, record.id)
                          }
                          className="p-1.5 text-[#9aa6c4] hover:text-[#5df0a8] rounded-lg hover:bg-[#5df0a8]/10 transition-colors"
                          title="Copy share link"
                        >
                          {copiedKey === record.id ? (
                            <Check className="w-3.5 h-3.5 text-[#5df0a8]" />
                          ) : (
                            <Share2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={deletingCloudId === record.id}
                          onClick={(e) => handleDeleteCloud(e, record.id)}
                          className="p-1.5 text-[#9aa6c4] hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition-colors disabled:opacity-50"
                          title="Delete cloud report"
                        >
                          {deletingCloudId === record.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-[var(--line)] flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-[#9aa6c4] truncate">
                        vs.{" "}
                        {report.competitors?.map((c) => c.name).join(", ") ||
                          record.competitor_urls.join(", ")}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {typeof record.consensus_confidence === "number" ? (
                          <span className="px-2 py-0.5 rounded-full bg-[#5df0a8]/15 text-[#5df0a8] border border-[#5df0a8]/25 font-bold text-[10px]">
                            Consensus · {record.consensus_confidence}%
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-white/10 text-[#9aa6c4] font-semibold text-[10px] capitalize">
                            {record.provider_mode === "anthropic"
                              ? "Claude"
                              : record.provider_mode}
                          </span>
                        )}
                        <span className="font-mono text-[#6b7796]">{dateStr}</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )
          ) : localReports.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center p-6 text-[#9aa6c4]">
              <History className="w-10 h-10 stroke-1 text-[#6b7796] mb-2" />
              <p className="font-semibold text-sm text-[#f3f6ff]">
                No saved analyses yet
              </p>
              <p className="text-xs text-[#6b7796] mt-1">
                Run a competitor analysis and your reports will be saved locally for quick access.
              </p>
            </div>
          ) : (
            localReports.map((report) => {
              const isCurrent = report.id === currentReportId;
              const dateStr = new Date(report.analyzed_at).toLocaleDateString(
                "en-US",
                {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                }
              );

              return (
                <div
                  key={report.id}
                  onClick={() => {
                    onSelectReport(report);
                    onClose();
                  }}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${
                    isCurrent
                      ? "bg-[#5df0a8]/12 border-[#5df0a8]/55"
                      : "bg-[#040a1e]/60 border-[var(--line)] hover:border-[#5df0a8]/35 hover:bg-white/5"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-[#f3f6ff] text-sm">
                          {report.user_product.name}
                        </span>
                        {isCurrent && (
                          <span className="px-2 py-0.5 rounded-full bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018] text-[10px] font-extrabold">
                            Active
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#6b7796] mt-0.5 truncate max-w-[240px]">
                        {report.user_product.url}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {report.share_url && (
                        <button
                          type="button"
                          onClick={(e) =>
                            handleCopyShareLink(e, report.share_url!, report.id)
                          }
                          className="p-1.5 text-[#9aa6c4] hover:text-[#5df0a8] rounded-lg hover:bg-[#5df0a8]/10 transition-colors"
                          title="Copy share link"
                        >
                          {copiedKey === report.id ? (
                            <Check className="w-3.5 h-3.5 text-[#5df0a8]" />
                          ) : (
                            <Share2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                      <button
                        onClick={(e) => handleDeleteLocal(e, report.id)}
                        className="p-1.5 text-[#9aa6c4] hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition-colors"
                        title="Delete report"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-[var(--line)] flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-[#9aa6c4] truncate">
                      vs. {report.competitors.map((c) => c.name).join(", ")}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {report.mode === "consensus" &&
                      typeof report.consensus_confidence === "number" ? (
                        <span className="px-2 py-0.5 rounded-full bg-[#5df0a8]/15 text-[#5df0a8] border border-[#5df0a8]/25 font-bold text-[10px]">
                          Consensus · {report.consensus_confidence}%
                        </span>
                      ) : report.provider_used ? (
                        <span className="px-2 py-0.5 rounded-full bg-white/10 text-[#9aa6c4] font-semibold text-[10px] capitalize">
                          {report.provider_used === "anthropic"
                            ? "Claude"
                            : report.provider_used}
                        </span>
                      ) : null}
                      <span className="font-mono text-[#6b7796]">{dateStr}</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        {!isCloudMode && localReports.length > 0 && (
          <div className="p-4 border-t border-[var(--line)] flex items-center justify-between">
            <button
              onClick={handleClearAll}
              type="button"
              className="text-xs text-rose-400 hover:text-rose-300 font-semibold flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear All History
            </button>

            <span className="text-[11px] text-[#6b7796]">
              Saved in localStorage
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
