"use client";

import Link from "next/link";
import { ArrowRight, Play, Sparkles } from "lucide-react";
import { useReportWorkspace } from "@/context/ReportContext";

interface NoActiveReportPromptProps {
  pageTitle: string;
  description: string;
}

export function NoActiveReportPrompt({
  pageTitle,
  description,
}: NoActiveReportPromptProps) {
  const { loadSampleDemo } = useReportWorkspace();

  return (
    <div className="glass-panel-strong cta-glow p-8 sm:p-12 text-center max-w-2xl mx-auto my-8 space-y-5">
      <div className="w-12 h-12 rounded-2xl bg-[#5df0a8]/15 border border-[#5df0a8]/30 text-[#5df0a8] flex items-center justify-center mx-auto">
        <Sparkles className="w-6 h-6" />
      </div>
      <div className="space-y-2">
        <h2 className="text-xl sm:text-2xl font-extrabold text-[#f3f6ff]">
          No Active Report Selected for {pageTitle}
        </h2>
        <p className="text-sm text-[#9aa6c4] leading-relaxed">{description}</p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link href="/analyzer" className="btn btn-primary">
          <span>Launch Live Analysis</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
        <button
          type="button"
          onClick={loadSampleDemo}
          className="btn btn-outline"
        >
          <Play className="w-4 h-4 text-[#5df0a8]" />
          <span>Load Sample Demo</span>
        </button>
      </div>
    </div>
  );
}
