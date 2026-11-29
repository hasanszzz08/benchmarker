"use client";

import Link from "next/link";
import { BarChart3, Compass, Printer } from "lucide-react";
import { useReportWorkspace } from "@/context/ReportContext";
import { NoActiveReportPrompt } from "@/components/NoActiveReportPrompt";
import { FrameworksTab } from "@/components/Tabs/FrameworksTab";
import { ExportToolbar } from "@/components/ExportToolbar";

export default function FrameworksPage() {
  const { activeReport } = useReportWorkspace();

  if (!activeReport) {
    return (
      <NoActiveReportPrompt
        pageTitle="SWOT & Porter's 5 Forces"
        description="Run a live competitor analysis or load the sample demo report to view interactive 2x2 SWOT quadrants and Porter's Five Forces competitive risk meters."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="no-print glass-panel p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="eyebrow !mb-1">Strategic Frameworks</span>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#f3f6ff] flex items-center gap-2">
            <Compass className="w-5 h-5 text-[#5df0a8]" />
            <span>SWOT &amp; Porter&apos;s Five Forces — {activeReport.user_product.name}</span>
          </h1>
          <p className="text-xs text-[#9aa6c4] mt-1">
            Internal strengths/weaknesses paired with macro industry intensity scoring across 5 forces.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/analytics"
            className="btn-ghost inline-flex items-center gap-1.5 !py-2 !px-3.5 text-xs font-semibold"
          >
            <BarChart3 className="w-3.5 h-3.5 text-[#5df0a8]" />
            <span>Visual Graphs</span>
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn btn-primary !py-2 !px-4 text-xs font-bold"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Frameworks</span>
          </button>
        </div>
      </div>

      <ExportToolbar data={activeReport} />

      <FrameworksTab data={activeReport} />
    </div>
  );
}
