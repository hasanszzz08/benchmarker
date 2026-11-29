"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Compass,
  Play,
  Swords,
} from "lucide-react";
import { useReportWorkspace } from "@/context/ReportContext";
import { InputForm } from "@/components/InputForm";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { OverviewMatrixTab } from "@/components/Tabs/OverviewMatrixTab";

export default function AnalyzerWorkspacePage() {
  const router = useRouter();
  const {
    activeReport,
    isAnalyzing,
    analysisError,
    activeProviderMode,
    providerAvailability,
    runAnalysis,
    loadSampleDemo,
    user,
    authLoading,
    signInWithGoogle,
    watchedUrls,
    watchingBusyUrl,
    toggleWatch,
  } = useReportWorkspace();

  const handleSubmit = async (formData: Parameters<typeof runAnalysis>[0]) => {
    const result = await runAnalysis(formData);
    if (result) {
      router.push("/analytics");
    }
  };

  const handleRunSampleDemo = () => {
    loadSampleDemo();
    router.push("/analytics");
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="eyebrow !mb-1">Intelligence Command Center</span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#f3f6ff]">
            Analyze Competitors Live
          </h1>
          <p className="text-xs sm:text-sm text-[#9aa6c4] mt-1">
            Scrape live product &amp; pricing pages via Jina Reader and dispatch
            Gemini, Claude &amp; OpenAI in Consensus or Fallback mode.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRunSampleDemo}
          className="btn btn-outline !py-2.5 !px-4 text-xs sm:text-sm"
        >
          <Play className="w-4 h-4 text-[#5df0a8]" />
          <span>Load Sample Demo</span>
        </button>
      </div>

      {/* Guest Cloud Banner */}
      {!authLoading && !user && (
        <div className="glass-panel px-4 py-3 flex flex-wrap items-center justify-between gap-3 border-[var(--line-strong)]">
          <p className="text-xs sm:text-sm text-[#9aa6c4]">
            Sign in with Google to save reports to your cloud account &amp; enable Weekly Change Radar.
          </p>
          <button
            type="button"
            onClick={() => void signInWithGoogle("/analyzer")}
            className="btn-ghost inline-flex items-center gap-2 !py-1.5 !px-3.5 text-xs font-bold !border-[#5df0a8]/35 text-[#5df0a8] hover:!bg-[#5df0a8]/15 shrink-0"
          >
            <span>Sign in with Google</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Quick-Jump Bar when a Report is Already Loaded */}
      {activeReport && !isAnalyzing && (
        <div className="glass-panel-strong cta-glow p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#5df0a8] block">
              Currently Loaded in Workspace
            </span>
            <p className="text-sm font-bold text-[#f3f6ff] truncate">
              {activeReport.user_product.name} vs.{" "}
              {activeReport.competitors.map((c) => c.name).join(", ")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/analytics"
              className="btn btn-primary !py-2 !px-4 text-xs"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Visual Graphs</span>
            </Link>
            <Link
              href="/battlecards"
              className="btn-ghost !py-2 !px-3.5 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Swords className="w-3.5 h-3.5 text-[#ffd27a]" />
              <span>Battlecards</span>
            </Link>
            <Link
              href="/frameworks"
              className="btn-ghost !py-2 !px-3.5 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Compass className="w-3.5 h-3.5 text-[#3a6cff]" />
              <span>SWOT &amp; 5 Forces</span>
            </Link>
          </div>
        </div>
      )}

      {/* Error Alert */}
      {analysisError && (
        <div className="p-4 sm:p-5 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-rose-200 flex items-start gap-3 backdrop-blur-md">
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="flex-1 text-xs sm:text-sm">
            <p className="font-bold text-rose-100">
              Analysis Generation Encountered an Issue
            </p>
            <p className="mt-1 text-rose-300">{analysisError}</p>
          </div>
        </div>
      )}

      {/* Runner Form or Loading Skeleton */}
      {isAnalyzing ? (
        <LoadingSkeleton
          providerMode={activeProviderMode}
          configuredProviders={providerAvailability}
        />
      ) : (
        <InputForm onSubmit={handleSubmit} isLoading={isAnalyzing} />
      )}

      {/* Active Report Overview Matrix Preview */}
      {activeReport && !isAnalyzing && (
        <div className="pt-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-[#f3f6ff]">
              Overview &amp; Technical Feature Matrix
            </h2>
            <Link
              href="/analytics"
              className="text-xs font-semibold text-[#5df0a8] hover:underline flex items-center gap-1"
            >
              <span>Inspect Full Strategy Graphs</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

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
