"use client";

import { useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { InputForm } from "@/components/InputForm";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { OverviewMatrixTab } from "@/components/Tabs/OverviewMatrixTab";
import { CpmScorecardTab } from "@/components/Tabs/CpmScorecardTab";
import { BattlecardsTab } from "@/components/Tabs/BattlecardsTab";
import { VisualAnalyticsTab } from "@/components/Tabs/VisualAnalyticsTab";
import { ExportToolbar } from "@/components/ExportToolbar";
import { HistoryDrawer } from "@/components/HistoryDrawer";
import {
  AnalysisResponse,
  LLMConfigOverride,
  LLMProvider,
  ProvidersAvailabilityResponse,
} from "@/types";
import { getRecentReports, saveReport } from "@/lib/storage";
import {
  Layers,
  Shield,
  Swords,
  AlertCircle,
  Sparkles,
  BarChart3,
} from "lucide-react";

type ActiveTab =
  | "overview_matrix"
  | "cpm_scorecard"
  | "battlecards"
  | "visual_analytics";

export default function Home() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<AnalysisResponse | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>("overview_matrix");
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [savedCount, setSavedCount] = useState(0);
  const [activeProviderMode, setActiveProviderMode] = useState<LLMProvider>("auto");
  const [providerAvailability, setProviderAvailability] =
    useState<ProvidersAvailabilityResponse | null>(null);

  // Load history count on mount
  useEffect(() => {
    const list = getRecentReports();
    setSavedCount(list.length);
  }, []);

  const handleRunAnalysis = async (formData: {
    userUrl: string;
    userDescription?: string;
    competitorUrls: string[];
    provider: LLMProvider;
    llmConfig?: LLMConfigOverride;
    availability?: ProvidersAvailabilityResponse | null;
  }) => {
    setActiveProviderMode(formData.provider);
    if (formData.availability !== undefined) {
      setProviderAvailability(formData.availability);
    }
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || `Server responded with ${response.status}`);
      }

      if (!result.data) {
        throw new Error("Invalid response format received from server.");
      }

      setData(result.data);
      saveReport(result.data);
      const updatedList = getRecentReports();
      setSavedCount(updatedList.length);
      setActiveTab("overview_matrix");
    } catch (err: unknown) {
      console.error("[Analysis Error]:", err);
      setError(
        (err as Error).message ||
          "Failed to generate competitor analysis. Please verify your API credentials in .env.local or Section 3."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectHistoryReport = (report: AnalysisResponse) => {
    setData(report);
    setError(null);
    setActiveTab("overview_matrix");
  };

  const handleReset = () => {
    setData(null);
    setError(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#090d16] text-slate-900 dark:text-slate-100 transition-colors">
      {/* Header */}
      <Header
        onOpenHistory={() => setIsHistoryOpen(true)}
        savedCount={savedCount}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Hero title when no data and not loading */}
        {!data && !isLoading && (
          <div className="text-center max-w-3xl mx-auto mb-10 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/80 shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
              Automated B2B Competitive Intelligence
            </div>

            <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-white">
              Win Against Your{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-500">
                Tech Competitors
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
              Enter your product URL and up to 3 competitors. BenchMarkr scrapes clean live
              markdown using Jina Reader and analyzes positioning, 8-feature parity, CPM
              scorecards, and lethal sales battlecards using Claude, OpenAI-compatible
              gateways, or Gemini.
            </p>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="max-w-4xl mx-auto mb-8 p-4 sm:p-5 bg-rose-50/90 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-2xl text-rose-800 dark:text-rose-200 flex items-start gap-3 shadow-sm">
            <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
            <div className="flex-1 text-xs sm:text-sm">
              <p className="font-bold">Analysis Generation Encountered an Issue</p>
              <p className="mt-1 text-rose-700 dark:text-rose-300">{error}</p>
              {(error.includes("API") ||
                error.includes("GEMINI_API_KEY") ||
                error.includes("credentials")) && (
                <p className="mt-2 text-xs bg-rose-100 dark:bg-rose-900/60 p-2.5 rounded-lg font-mono">
                  Tip: Configure <code>BASE_URL</code> + <code>API_KEY</code> (Claude/Gateway),{" "}
                  <code>ANTHROPIC_API_KEY</code>, <code>OPENAI_API_KEY</code>, or{" "}
                  <code>GEMINI_API_KEY</code> in <code>.env.local</code> (or expand Custom API Key
                  below).
                </p>
              )}
            </div>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <LoadingSkeleton
            providerMode={activeProviderMode}
            configuredProviders={providerAvailability}
          />
        )}

        {/* Input Form State (when no report loaded) */}
        {!data && !isLoading && (
          <InputForm onSubmit={handleRunAnalysis} isLoading={isLoading} />
        )}

        {/* Dashboard State (when report is loaded) */}
        {data && !isLoading && (
          <div className="space-y-6">
            {/* Export Toolbar */}
            <ExportToolbar data={data} onReset={handleReset} />

            {/* 4 Tabs Navigation Bar */}
            <div className="no-print flex border-b border-slate-200 dark:border-slate-800/80 gap-2 sm:gap-4 overflow-x-auto no-scrollbar">
              {/* Tab 1: Overview & Matrix */}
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
                <span>1. Overview & Matrix</span>
                <span className="px-1.5 py-0.2 rounded-full bg-slate-200 dark:bg-slate-800 text-[10px] font-mono">
                  8 Features
                </span>
              </button>

              {/* Tab 2: CPM Scorecard */}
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

              {/* Tab 3: Sales Battlecards */}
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

              {/* Tab 4: Visual Analytics & Strategy */}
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
              {activeTab === "overview_matrix" && <OverviewMatrixTab data={data} />}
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
              {activeTab === "visual_analytics" && (
                <VisualAnalyticsTab data={data} />
              )}
            </div>
          </div>
        )}
      </main>

      {/* History Slide-over Drawer */}
      <HistoryDrawer
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        onSelectReport={handleSelectHistoryReport}
        currentReportId={data?.id}
      />

      {/* Footer */}
      <footer className="no-print w-full border-t border-slate-200 dark:border-slate-800 py-6 mt-12 bg-white/60 dark:bg-slate-950/60 backdrop-blur-xs text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800 dark:text-slate-200">BenchMarkr</span>
            <span>—</span>
            <span>Tech Competitor Analysis MVP</span>
          </div>
          <div className="flex items-center gap-4 text-[11px]">
            <span>Next.js App Router (maxDuration = 60)</span>
            <span>•</span>
            <span>Jina Reader (Parallel)</span>
            <span>•</span>
            <span>Claude / Gateway / Gemini</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
