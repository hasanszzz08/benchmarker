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
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity"
      />

      {/* Slide-over panel */}
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl h-full flex flex-col z-10">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-indigo-500" />
            <h3 className="font-bold text-slate-900 dark:text-white text-base">
              Recent Competitor Reports
            </h3>
            <span className="px-2 py-0.5 text-xs font-bold bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 rounded-full">
              {reports.length}
            </span>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {reports.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center p-6 text-slate-400">
              <History className="w-10 h-10 stroke-1 text-slate-300 dark:text-slate-700 mb-2" />
              <p className="font-semibold text-sm text-slate-600 dark:text-slate-300">
                No saved analyses yet
              </p>
              <p className="text-xs text-slate-400 mt-1">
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
                      ? "bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-400/80 dark:border-indigo-600"
                      : "bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-800/60"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                          {report.user_product.name}
                        </span>
                        {isCurrent && (
                          <span className="px-1.5 py-0.2 rounded bg-indigo-600 text-white text-[10px] font-bold">
                            Active
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[240px]">
                        {report.user_product.url}
                      </p>
                    </div>

                    <button
                      onClick={(e) => handleDelete(e, report.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                      title="Delete report"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-slate-400 truncate">
                      vs. {report.competitors.map((c) => c.name).join(", ")}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {report.mode === "consensus" &&
                      typeof report.consensus_confidence === "number" ? (
                        <span className="px-1.5 py-0.2 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold text-[10px]">
                          Consensus · {report.consensus_confidence}%
                        </span>
                      ) : report.provider_used ? (
                        <span className="px-1.5 py-0.2 rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold text-[10px] capitalize">
                          {report.provider_used === "anthropic"
                            ? "Claude"
                            : report.provider_used}
                        </span>
                      ) : null}
                      <span className="font-mono text-slate-400">{dateStr}</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        {reports.length > 0 && (
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <button
              onClick={handleClearAll}
              type="button"
              className="text-xs text-rose-500 hover:text-rose-600 font-semibold flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear All History
            </button>

            <span className="text-[11px] text-slate-400">
              Saved in localStorage
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
