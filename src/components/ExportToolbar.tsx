"use client";

import { useState } from "react";
import Link from "next/link";
import { AnalysisResponse } from "@/types";
import { generateMarkdownReport } from "@/lib/markdown-export";
import {
  Download,
  Copy,
  Check,
  Printer,
  RotateCcw,
  Sparkles,
  GitMerge,
  Info,
  Share2,
  ArrowLeft,
} from "lucide-react";

interface ExportToolbarProps {
  data: AnalysisResponse;
  onReset?: () => void;
  readOnly?: boolean;
  shareUrl?: string;
}

function formatProviderName(id: string): string {
  if (id === "gemini") return "Gemini";
  if (id === "anthropic") return "Claude";
  if (id === "openai") return "OpenAI";
  return id;
}

function formatProviderList(ids: string[]): string {
  const labels = ids.map(formatProviderName);
  if (labels.length === 0) return "AI Engines";
  if (labels.length === 1) return labels[0];
  if (labels.length === 2) return `${labels[0]} & ${labels[1]}`;
  return `${labels.slice(0, -1).join(", ")} & ${labels[labels.length - 1]}`;
}

function formatSingleBadge(
  provider?: string,
  fallbackTriggered?: boolean
): string | null {
  if (!provider || provider === "consensus") return null;
  const label = formatProviderName(provider);
  return `Powered by ${label}${fallbackTriggered ? " (Fallback)" : ""}`;
}

export function ExportToolbar({
  data,
  onReset,
  readOnly = false,
  shareUrl,
}: ExportToolbarProps) {
  const [copied, setCopied] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  const effectiveSharePath = shareUrl || data.share_url;
  const isConsensus =
    data.mode === "consensus" && typeof data.consensus_confidence === "number";
  const singleBadge = formatSingleBadge(
    data.provider_used,
    data.fallback_triggered
  );
  const consensusBadgeText = isConsensus
    ? `${data.consensus_confidence}% Agreement across ${formatProviderList(
        data.providers_used || []
      )}`
    : null;

  const handleCopyShareLink = () => {
    if (typeof window === "undefined") return;
    const urlToCopy = effectiveSharePath
      ? `${window.location.origin}${effectiveSharePath}`
      : window.location.href;
    navigator.clipboard.writeText(urlToCopy);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2500);
  };

  const handleCopyMarkdown = () => {
    const md = generateMarkdownReport(data);
    navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownloadMarkdown = () => {
    const md = generateMarkdownReport(data);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeName = data.user_product.name
      .replace(/[^a-z0-9_-]/gi, "_")
      .toLowerCase();
    link.href = url;
    link.download = `${safeName}-competitor-analysis.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  return (
    <div className="space-y-2.5 print-card">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm print:border-slate-300 print:shadow-none">
        <div className="flex flex-wrap items-center gap-3">
          {readOnly ? (
            <Link
              href="/"
              className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-all"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Run New Analysis</span>
            </Link>
          ) : (
            onReset && (
              <button
                onClick={onReset}
                type="button"
                className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-all"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>New Analysis</span>
              </button>
            )
          )}

          <span className="text-xs text-slate-500 dark:text-slate-400">
            Report:{" "}
            <strong className="text-slate-800 dark:text-slate-200">
              {data.user_product.name}
            </strong>{" "}
            <code className="font-mono text-[11px] hidden sm:inline">
              ({data.share_slug || data.id})
            </code>
          </span>

          {consensusBadgeText ? (
            <span
              title={data.model_used || undefined}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-700/70 shadow-xs"
            >
              <GitMerge className="w-3.5 h-3.5 text-indigo-500" />
              <span>{consensusBadgeText}</span>
            </span>
          ) : (
            singleBadge && (
              <span
                title={data.model_used ? `Model: ${data.model_used}` : undefined}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                  data.fallback_triggered
                    ? "bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60"
                    : "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60"
                }`}
              >
                <Sparkles className="w-3 h-3" />
                <span>{singleBadge}</span>
              </span>
            )
          )}
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          {/* Copy Share Link (when cloud share URL exists or on /report/[slug]) */}
          {(effectiveSharePath || readOnly) && (
            <button
              onClick={handleCopyShareLink}
              type="button"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-xs font-bold text-emerald-700 dark:text-emerald-300 transition-all"
            >
              {copiedShare ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Link Copied!</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Copy Share Link</span>
                </>
              )}
            </button>
          )}

          {/* Print / Export PDF */}
          <button
            onClick={handlePrint}
            type="button"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-all"
            title="Export PDF Report or Print"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export PDF</span>
          </button>

          {/* Copy Report */}
          <button
            onClick={handleCopyMarkdown}
            type="button"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/60 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-xs font-bold text-indigo-700 dark:text-indigo-300 transition-all shadow-xs"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span>Report Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Report</span>
              </>
            )}
          </button>

          {/* Export Markdown */}
          <button
            onClick={handleDownloadMarkdown}
            type="button"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white shadow-md shadow-indigo-500/20 active:scale-95 transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Markdown</span>
          </button>
        </div>
      </div>

      {data.consensus_notice && (
        <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/60 text-xs text-amber-800 dark:text-amber-200">
          <Info className="w-4 h-4 text-amber-500 shrink-0" />
          <span>{data.consensus_notice}</span>
        </div>
      )}
    </div>
  );
}
