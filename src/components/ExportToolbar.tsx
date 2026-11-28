"use client";

import { useState } from "react";
import { AnalysisResponse } from "@/types";
import { generateMarkdownReport } from "@/lib/markdown-export";
import { Download, Copy, Check, Printer, RotateCcw } from "lucide-react";

interface ExportToolbarProps {
  data: AnalysisResponse;
  onReset: () => void;
}

export function ExportToolbar({ data, onReset }: ExportToolbarProps) {
  const [copied, setCopied] = useState(false);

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
    const safeName = data.user_product.name.replace(/[^a-z0-9_-]/gi, "_").toLowerCase();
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
    <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <button
          onClick={onReset}
          type="button"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-all"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>New Analysis</span>
        </button>

        <span className="text-xs text-slate-400 hidden sm:inline">
          Report ID: <code className="font-mono">{data.id}</code>
        </span>
        {data.model_used && (
          <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 text-[11px] font-mono hidden md:inline">
            {data.provider_used ? `${data.provider_used} · ` : ""}
            {data.model_used}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        {/* Print */}
        <button
          onClick={handlePrint}
          type="button"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-all"
          title="Print or Save as PDF"
        >
          <Printer className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Print / PDF</span>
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
  );
}
