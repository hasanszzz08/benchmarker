"use client";

import { useEffect, useState } from "react";
import { AnalysisResponse } from "@/types";
import {
  getRecentReports,
  deleteReport,
  clearAllReports,
} from "@/lib/storage";
import {
  X,
  History,
  Trash2,
  ExternalLink,
  ChevronRight,
  Sparkles,
  Trophy,
  RotateCcw,
} from "lucide-react";

interface HistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectReport: (report: AnalysisResponse) => void;
  currentReportId?: string;
}

export function HistoryDrawer({
  isOpen,
  onClose,
  onSelectReport,
  currentReportId,
}: HistoryDrawerProps) {
  const [reports, setReports] = useState<AnalysisResponse[]>([]);

  useEffect(() => {
    if (isOpen) {
      setReports(getRecentReports());
    }
  }, [isOpen]);

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const updated = deleteReport(id);
    setReports(updated);
  };

  const handleClearAll = () => {
    if (confirm("Are you sure you want to clear all saved reports?")) {
      clearAllReports();
      setReports([]);
    }
  };

  if (!isOpen) return null;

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
          <div className="flex items-center gap-2.5">
            <History className="w-5 h-5 text-[#5df0a8]" />
            <h3 className="font-bold text-[#f3f6ff] text-base">
              Recent Competitor Reports
            </h3>
            <span className="px-2 py-0.5 text-xs font-bold bg-[#5df0a8]/15 text-[#5df0a8] border border-[#5df0a8]/30 rounded-full">
              {reports.length}
            </span>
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
          {reports.length === 0 ? (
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
            reports.map((report) => {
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

                    <button
                      onClick={(e) => handleDelete(e, report.id)}
                      className="p-1.5 text-[#9aa6c4] hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition-colors"
                      title="Delete report"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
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
        {reports.length > 0 && (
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
