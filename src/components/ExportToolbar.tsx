"use client";

import { useState } from "react";
import Link from "next/link";
import { AnalysisResponse } from "@/types";
import { generateMarkdownReport } from "@/lib/markdown-export";
import { generateCsvReport } from "@/lib/csv-export";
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
  FileSpreadsheet,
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

  const handleDownloadCsv = () => {
    const csv = generateCsvReport(data);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeName = data.user_product.name
      .replace(/[^a-z0-9_-]/gi, "_")
      .toLowerCase();
    link.href = url;
    link.download = `${safeName}-benchmark-matrix.csv`;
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
      <div className="glass-panel p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {readOnly ? (
            <Link
              href="/analyzer"
              className="no-print btn-ghost inline-flex items-center gap-1.5 !py-2 !px-3.5 text-xs font-semibold"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#5df0a8]" />
              <span>Run New Analysis</span>
            </Link>
          ) : (
            onReset && (
              <button
                onClick={onReset}
                type="button"
                className="no-print btn-ghost inline-flex items-center gap-1.5 !py-2 !px-3.5 text-xs font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#5df0a8]" />
                <span>New Analysis</span>
              </button>
            )
          )}

          <span className="text-xs text-[#9aa6c4]">
            Report:{" "}
            <strong className="text-[#f3f6ff]">
              {data.user_product.name}
            </strong>{" "}
            <code className="font-mono text-[11px] text-[#6b7796] hidden sm:inline">
              ({data.share_slug || data.id})
            </code>
          </span>

          {consensusBadgeText ? (
            <span
              title={data.model_used || undefined}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-[#5df0a8]/12 text-[#5df0a8] border border-[#5df0a8]/30"
            >
              <GitMerge className="w-3.5 h-3.5 text-[#5df0a8]" />
              <span>{consensusBadgeText}</span>
            </span>
          ) : (
            singleBadge && (
              <span
                title={data.model_used ? `Model: ${data.model_used}` : undefined}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                  data.fallback_triggered
                    ? "bg-[#ffd27a]/10 text-[#ffd27a] border-[#ffd27a]/30"
                    : "bg-[#5df0a8]/10 text-[#5df0a8] border-[#5df0a8]/25"
                }`}
              >
                <Sparkles className="w-3 h-3" />
                <span>{singleBadge}</span>
              </span>
            )
          )}
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          {/* Copy Share Link */}
          {(effectiveSharePath || readOnly) && (
            <button
              onClick={handleCopyShareLink}
              type="button"
              className="btn-ghost inline-flex items-center gap-1.5 !py-2 !px-3.5 text-xs font-bold !border-[#5df0a8]/35 !text-[#5df0a8]"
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

          {/* Export CSV */}
          <button
            onClick={handleDownloadCsv}
            type="button"
            className="btn-ghost inline-flex items-center gap-1.5 !py-2 !px-3.5 text-xs font-semibold hover:!border-[#5df0a8]/50"
            title="Download Comparison Matrix & CPM Scorecard as CSV"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#5df0a8]" />
            <span>Export CSV</span>
          </button>

          {/* Print / Export PDF */}
          <button
            onClick={handlePrint}
            type="button"
            className="btn-ghost inline-flex items-center gap-1.5 !py-2 !px-3.5 text-xs font-semibold"
            title="Export PDF Report or Print"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export PDF</span>
          </button>

          {/* Copy Report */}
          <button
            onClick={handleCopyMarkdown}
            type="button"
            className="btn-ghost inline-flex items-center gap-1.5 !py-2 !px-3.5 text-xs font-semibold"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#5df0a8]" />
                <span className="text-[#5df0a8]">Report Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#3a6cff]" />
                <span>Copy Report</span>
              </>
            )}
          </button>

          {/* Export Markdown */}
          <button
            onClick={handleDownloadMarkdown}
            type="button"
            className="btn btn-primary !py-2 !px-4 text-xs font-bold"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Markdown</span>
          </button>
        </div>
      </div>

      {data.consensus_notice && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#ffd27a]/10 border border-[#ffd27a]/25 text-xs text-[#ffd27a] backdrop-blur-md">
          <Info className="w-4 h-4 shrink-0" />
          <span>{data.consensus_notice}</span>
        </div>
      )}
    </div>
  );
}
