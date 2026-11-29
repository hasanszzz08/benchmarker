"use client";

import { useEffect, useState } from "react";
import { AnalysisResponse } from "@/types";
import { ExportToolbar } from "@/components/ExportToolbar";
import { OverviewMatrixTab } from "@/components/Tabs/OverviewMatrixTab";
import { CpmScorecardTab } from "@/components/Tabs/CpmScorecardTab";
import { BattlecardsTab } from "@/components/Tabs/BattlecardsTab";
import { VisualAnalyticsTab } from "@/components/Tabs/VisualAnalyticsTab";
import { FrameworksTab } from "@/components/Tabs/FrameworksTab";
import { BarChart3, Compass, Layers, Shield, Swords } from "lucide-react";

export type DashboardTabId =
  | "overview_matrix"
  | "cpm_scorecard"
  | "battlecards"
  | "visual_analytics"
  | "frameworks";

interface ReportDashboardProps {
  data: AnalysisResponse;
  onReset?: () => void;
  readOnly?: boolean;
  shareUrl?: string;
  watchedUrls?: Set<string>;
  watchingBusyUrl?: string | null;
  onToggleWatch?: (url: string) => void;
  externalTabRequest?: { tab: DashboardTabId; seq: number } | null;
}

export function ReportDashboard({
  data,
  onReset,
  readOnly = false,
  shareUrl,
  watchedUrls,
  watchingBusyUrl,
  onToggleWatch,
  externalTabRequest,
}: ReportDashboardProps) {
  const [activeTab, setActiveTab] =
    useState<DashboardTabId>("overview_matrix");

  useEffect(() => {
    if (externalTabRequest && externalTabRequest.seq > 0) {
      setActiveTab(externalTabRequest.tab);
    }
  }, [externalTabRequest]);

  return (
    <div className="space-y-6">
      <ExportToolbar
        data={data}
        onReset={onReset}
        readOnly={readOnly}
        shareUrl={shareUrl}
      />

      {/* 4 Tabs Navigation Bar */}
      <div className="no-print flex glass-panel p-1.5 gap-1.5 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setActiveTab("overview_matrix")}
          className={`flex items-center gap-2 py-2.5 px-4 font-bold text-xs sm:text-sm rounded-xl transition-all whitespace-nowrap ${
            activeTab === "overview_matrix"
              ? "bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018] shadow-md shadow-[#5df0a8]/25"
              : "text-[#9aa6c4] hover:text-[#f3f6ff] hover:bg-white/5"
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>1. Overview &amp; Matrix</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
              activeTab === "overview_matrix"
                ? "bg-[#032018]/15 text-[#032018]"
                : "bg-white/10 text-[#9aa6c4]"
            }`}
          >
            {data.comparison_matrix.features.length} Features
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("cpm_scorecard")}
          className={`flex items-center gap-2 py-2.5 px-4 font-bold text-xs sm:text-sm rounded-xl transition-all whitespace-nowrap ${
            activeTab === "cpm_scorecard"
              ? "bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018] shadow-md shadow-[#5df0a8]/25"
              : "text-[#9aa6c4] hover:text-[#f3f6ff] hover:bg-white/5"
          }`}
        >
          <Shield className="w-4 h-4" />
          <span>2. CPM Scorecard</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
              activeTab === "cpm_scorecard"
                ? "bg-[#032018]/15 text-[#032018]"
                : "bg-[#3a6cff]/20 text-[#9fc4ff]"
            }`}
          >
            {data.cpm_scores.factors.length} KSFs
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("battlecards")}
          className={`flex items-center gap-2 py-2.5 px-4 font-bold text-xs sm:text-sm rounded-xl transition-all whitespace-nowrap ${
            activeTab === "battlecards"
              ? "bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018] shadow-md shadow-[#5df0a8]/25"
              : "text-[#9aa6c4] hover:text-[#f3f6ff] hover:bg-white/5"
          }`}
        >
          <Swords className="w-4 h-4" />
          <span>3. Sales Battlecards</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
              activeTab === "battlecards"
                ? "bg-[#032018]/15 text-[#032018]"
                : "bg-[#ffd27a]/15 text-[#ffd27a]"
            }`}
          >
            {data.battlecards.length} Cards
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("visual_analytics")}
          className={`flex items-center gap-2 py-2.5 px-4 font-bold text-xs sm:text-sm rounded-xl transition-all whitespace-nowrap ${
            activeTab === "visual_analytics"
              ? "bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018] shadow-md shadow-[#5df0a8]/25"
              : "text-[#9aa6c4] hover:text-[#f3f6ff] hover:bg-white/5"
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>4. Visual Analytics &amp; Strategy</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
              activeTab === "visual_analytics"
                ? "bg-[#032018]/15 text-[#032018]"
                : "bg-[#5df0a8]/15 text-[#5df0a8]"
            }`}
          >
            4 Charts
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("frameworks")}
          className={`flex items-center gap-2 py-2.5 px-4 font-bold text-xs sm:text-sm rounded-xl transition-all whitespace-nowrap ${
            activeTab === "frameworks"
              ? "bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018] shadow-md shadow-[#5df0a8]/25"
              : "text-[#9aa6c4] hover:text-[#f3f6ff] hover:bg-white/5"
          }`}
        >
          <Compass className="w-4 h-4" />
          <span>5. SWOT &amp; 5 Forces</span>
        </button>
      </div>

      {/* Active Tab View */}
      <div className="pt-2">
        {activeTab === "overview_matrix" && (
          <OverviewMatrixTab
            data={data}
            readOnly={readOnly}
            watchedUrls={watchedUrls}
            watchingBusyUrl={watchingBusyUrl}
            onToggleWatch={onToggleWatch}
          />
        )}
        {activeTab === "cpm_scorecard" && (
          <CpmScorecardTab
            cpm={data.cpm_scores}
            competitors={data.competitors}
            userProduct={data.user_product}
          />
        )}
        {activeTab === "battlecards" && (
          <BattlecardsTab
            battlecards={data.battlecards}
            providerBreakdown={data.provider_breakdown}
          />
        )}
        {activeTab === "visual_analytics" && <VisualAnalyticsTab data={data} />}
        {activeTab === "frameworks" && <FrameworksTab data={data} />}
      </div>
    </div>
  );
}
