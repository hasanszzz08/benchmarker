"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Compass,
  Grid2x2,
  Radar as RadarIcon,
  Shield,
  Target,
  TrendingUp,
} from "lucide-react";
import { useReportWorkspace } from "@/context/ReportContext";
import { NoActiveReportPrompt } from "@/components/NoActiveReportPrompt";
import { ExportToolbar } from "@/components/ExportToolbar";
import {
  AnalyticsChartFocus,
  VisualAnalyticsTab,
} from "@/components/Tabs/VisualAnalyticsTab";
import { CpmScorecardTab } from "@/components/Tabs/CpmScorecardTab";
import { OverviewMatrixTab } from "@/components/Tabs/OverviewMatrixTab";

const CHART_SWITCHER: Array<{
  id: AnalyticsChartFocus;
  label: string;
  icon: typeof BarChart3;
}> = [
  { id: "grid", label: "All Charts Grid", icon: Grid2x2 },
  { id: "cpm", label: "CPM Scorecard", icon: BarChart3 },
  { id: "radar", label: "Capability Radar", icon: RadarIcon },
  { id: "positioning", label: "2x2 Positioning Map", icon: Target },
  { id: "blue_ocean", label: "Blue Ocean Curve", icon: TrendingUp },
];

export default function AnalyticsPage() {
  const {
    activeReport,
    watchedUrls,
    watchingBusyUrl,
    toggleWatch,
  } = useReportWorkspace();
  const [chartMode, setChartMode] = useState<AnalyticsChartFocus>("grid");
  const [showMatrixSection, setShowMatrixSection] = useState(false);

  if (!activeReport) {
    return (
      <NoActiveReportPrompt
        pageTitle="Visual Graphs & Analytics"
        description="Run a live competitor benchmark or load the interactive sample report to unlock full-screen CPM charts, radar curves, positioning maps, and CSV exports."
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Export Toolbar (CSV, PDF, Markdown, Share Link) */}
      <ExportToolbar data={activeReport} />

      {/* Page Heading & Dedicated Chart Switcher */}
      <div className="no-print glass-panel p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="eyebrow !mb-1">Full-Width Visual Strategy</span>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#f3f6ff]">
              Graphs &amp; Visual Analytics — {activeReport.user_product.name}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowMatrixSection((prev) => !prev)}
              className="btn-ghost !py-2 !px-3.5 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Shield className="w-3.5 h-3.5 text-[#5df0a8]" />
              <span>
                {showMatrixSection
                  ? "Hide Parity Matrix"
                  : "Show Parity Matrix & Profiles"}
              </span>
            </button>

            <Link
              href="/frameworks"
              className="btn-ghost !py-2 !px-3.5 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Compass className="w-3.5 h-3.5 text-[#3a6cff]" />
              <span>SWOT &amp; 5 Forces →</span>
            </Link>
          </div>
        </div>

        {/* 5-Mode Chart Switcher */}
        <div className="flex flex-wrap gap-2 pt-1 border-t border-[var(--line)]">
          {CHART_SWITCHER.map((item) => {
            const Icon = item.icon;
            const active = chartMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setChartMode(item.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all ${
                  active
                    ? "bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018] shadow-md shadow-[#5df0a8]/25"
                    : "bg-white/[0.04] border border-[var(--line)] text-[#9aa6c4] hover:text-[#f3f6ff] hover:border-[var(--line-strong)]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Charts Canvas */}
      <VisualAnalyticsTab data={activeReport} chartFocus={chartMode} />

      {/* Full Interactive 6-KSF CPM Table when Inspecting CPM Scorecard */}
      {chartMode === "cpm" && (
        <CpmScorecardTab
          cpm={activeReport.cpm_scores}
          competitors={activeReport.competitors}
          userProduct={activeReport.user_product}
        />
      )}

      {/* Optional Overview & 8-Feature Parity Matrix */}
      {showMatrixSection && (
        <div className="pt-2">
          <OverviewMatrixTab
            data={activeReport}
            watchedUrls={watchedUrls}
            watchingBusyUrl={watchingBusyUrl}
            onToggleWatch={(url) => void toggleWatch(url)}
          />
        </div>
      )}
    </div>
  );
}
