"use client";

import { useState } from "react";
import { AnalysisResponse } from "@/types";
import { ExportToolbar } from "@/components/ExportToolbar";
import { OverviewMatrixTab } from "@/components/Tabs/OverviewMatrixTab";
import { CpmScorecardTab } from "@/components/Tabs/CpmScorecardTab";
import { BattlecardsTab } from "@/components/Tabs/BattlecardsTab";
import { VisualAnalyticsTab } from "@/components/Tabs/VisualAnalyticsTab";
import { BarChart3, Layers, Shield, Swords } from "lucide-react";

type ActiveTab =
  | "overview_matrix"
  | "cpm_scorecard"
  | "battlecards"
  | "visual_analytics";

interface ReportDashboardProps {
  data: AnalysisResponse;
  onReset?: () => void;
  readOnly?: boolean;
  shareUrl?: string;
  watchedUrls?: Set<string>;
  watchingBusyUrl?: string | null;
  onToggleWatch?: (url: string) => void;
}

export function ReportDashboard({
  data,
  onReset,
  readOnly = false,
  shareUrl,
  watchedUrls,
  watchingBusyUrl,
  onToggleWatch,
}: ReportDashboardProps) {
  const [activeTab, setActiveTab] = useState<ActiveTab>("overview_matrix");

  return (
    <div className="space-y-6">
      <ExportToolbar
        data={data}
        onReset={onReset}
        readOnly={readOnly}
        shareUrl={shareUrl}
      />

      {/* 4 Tabs Navigation Bar */}
      <div className="no-print flex border-b border-slate-200 dark:border-slate-800/80 gap-2 sm:gap-4 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setActiveTab("overview_matrix")}
          className={`flex items-center gap-2 py-3.5 px-4 font-bold text-xs sm:text-sm border-b-2 transition-all whitespace-nowrap ${
            activeTab === "overview_matrix"
              ? "border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/30 rounded-t-xl"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>1. Overview &amp; Matrix</span>
          <span className="px-1.5 py-0.2 rounded-full bg-slate-200 dark:bg-slate-800 text-[10px] font-mono">
            8 Features
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("cpm_scorecard")}
          className={`flex items-center gap-2 py-3.5 px-4 font-bold text-xs sm:text-sm border-b-2 transition-all whitespace-nowrap ${
            activeTab === "cpm_scorecard"
              ? "border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/30 rounded-t-xl"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
          }`}
        >
          <Shield className="w-4 h-4" />
          <span>2. CPM Scorecard</span>
          <span className="px-1.5 py-0.2 rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 text-[10px] font-mono">
            6 KSFs
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("battlecards")}
          className={`flex items-center gap-2 py-3.5 px-4 font-bold text-xs sm:text-sm border-b-2 transition-all whitespace-nowrap ${
            activeTab === "battlecards"
              ? "border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/30 rounded-t-xl"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
          }`}
        >
          <Swords className="w-4 h-4" />
          <span>3. Sales Battlecards</span>
          <span className="px-1.5 py-0.2 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400 text-[10px] font-mono">
            {data.battlecards.length} Cards
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("visual_analytics")}
          className={`flex items-center gap-2 py-3.5 px-4 font-bold text-xs sm:text-sm border-b-2 transition-all whitespace-nowrap ${
            activeTab === "visual_analytics"
              ? "border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/30 rounded-t-xl"
              : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>4. Visual Analytics &amp; Strategy</span>
          <span className="px-1.5 py-0.2 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 text-[10px] font-mono">
            4 Charts
          </span>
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
      </div>
    </div>
  );
}
