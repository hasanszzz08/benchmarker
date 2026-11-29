"use client";

import Link from "next/link";
import { Printer, Compass, Swords } from "lucide-react";
import { useReportWorkspace } from "@/context/ReportContext";
import { NoActiveReportPrompt } from "@/components/NoActiveReportPrompt";
import { BattlecardsTab } from "@/components/Tabs/BattlecardsTab";
import { ExportToolbar } from "@/components/ExportToolbar";

export default function BattlecardsPage() {
  const { activeReport } = useReportWorkspace();

  if (!activeReport) {
    return (
      <NoActiveReportPrompt
        pageTitle="Sales Battlecards"
        description="Select a saved report, run a new competitor analysis, or load the sample demo to unlock tactical killshots, trap questions, landmines, and objection scripts."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="no-print glass-panel p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="eyebrow !mb-1">Revenue Enablement</span>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#f3f6ff] flex items-center gap-2">
            <Swords className="w-5 h-5 text-[#ffd27a]" />
            <span>Sales Battlecards — {activeReport.user_product.name}</span>
          </h1>
          <p className="text-xs text-[#9aa6c4] mt-1">
            Switch competitor pills, inspect individual AI Model Perspectives, copy
            discovery traps, or print this briefing cleanly.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/frameworks"
            className="btn-ghost inline-flex items-center gap-1.5 !py-2 !px-3.5 text-xs font-semibold"
          >
            <Compass className="w-3.5 h-3.5 text-[#3a6cff]" />
            <span>SWOT &amp; 5 Forces</span>
          </Link>

          <button
            type="button"
            onClick={() => window.print()}
            className="btn btn-primary !py-2 !px-4 text-xs font-bold"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Battlecard</span>
          </button>
        </div>
      </div>

      <ExportToolbar data={activeReport} />

      <BattlecardsTab
        battlecards={activeReport.battlecards}
        providerBreakdown={activeReport.provider_breakdown}
      />
    </div>
  );
}
