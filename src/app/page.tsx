"use client";

import { useEffect, useMemo, useState } from "react";
import { Header } from "@/components/Header";
import { InputForm } from "@/components/InputForm";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { ReportDashboard } from "@/components/ReportDashboard";
import { HistoryDrawer } from "@/components/HistoryDrawer";
import { ChangeRadarDrawer } from "@/components/ChangeRadarDrawer";
import {
  AnalysisResponse,
  LLMConfigOverride,
  LLMProvider,
  ProvidersAvailabilityResponse,
  WatchedCompetitor,
} from "@/types";
import {
  getRecentReports,
  getWatchedLocal,
  removeWatchedLocal,
  saveReport,
  saveWatchedLocalList,
  upsertWatchedLocal,
} from "@/lib/storage";
import { AlertCircle, Sparkles } from "lucide-react";

export default function Home() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<AnalysisResponse | null>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isRadarOpen, setIsRadarOpen] = useState(false);
  const [savedCount, setSavedCount] = useState(0);
  const [activeProviderMode, setActiveProviderMode] =
    useState<LLMProvider>("auto");
  const [providerAvailability, setProviderAvailability] =
    useState<ProvidersAvailabilityResponse | null>(null);

  // Watched Competitors & Change Radar state
  const [watchedList, setWatchedList] = useState<WatchedCompetitor[]>([]);
  const [supabaseConfigured, setSupabaseConfigured] = useState(false);
  const [watchingBusyUrl, setWatchingBusyUrl] = useState<string | null>(null);
  const [isCheckingRadar, setIsCheckingRadar] = useState(false);
  const [lastCheckSummary, setLastCheckSummary] = useState<string | null>(null);

  useEffect(() => {
    setSavedCount(getRecentReports().length);
    loadWatchedCompetitors();
  }, []);

  const loadWatchedCompetitors = async () => {
    try {
      const res = await fetch("/api/watch", { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as {
          configured: boolean;
          competitors: WatchedCompetitor[];
        };
        setSupabaseConfigured(json.configured);
        if (json.configured) {
          setWatchedList(json.competitors || []);
          return;
        }
      }
    } catch {
      // Fallback to localStorage below
    }
    setWatchedList(getWatchedLocal());
  };

  const watchedUrls = useMemo(
    () => new Set(watchedList.map((w) => w.url)),
    [watchedList]
  );

  const handleAddWatch = async (url: string) => {
    setWatchingBusyUrl(url);
    try {
      const res = await fetch("/api/watch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const json = await res.json();
      if (res.ok && json.item) {
        setSupabaseConfigured(Boolean(json.configured));
        if (json.configured) {
          await loadWatchedCompetitors();
        } else {
          setWatchedList(upsertWatchedLocal(json.item as WatchedCompetitor));
        }
      }
    } finally {
      setWatchingBusyUrl(null);
    }
  };

  const handleRemoveWatch = async (url: string) => {
    setWatchingBusyUrl(url);
    try {
      await fetch(`/api/watch?url=${encodeURIComponent(url)}`, {
        method: "DELETE",
      });
      if (supabaseConfigured) {
        await loadWatchedCompetitors();
      } else {
        setWatchedList(removeWatchedLocal(url));
      }
    } finally {
      setWatchingBusyUrl(null);
    }
  };

  const handleToggleWatch = async (url: string) => {
    if (watchedUrls.has(url)) {
      await handleRemoveWatch(url);
    } else {
      await handleAddWatch(url);
    }
  };

  const handleCheckRadarNow = async () => {
    setIsCheckingRadar(true);
    setLastCheckSummary(null);
    try {
      const res = await fetch("/api/watch/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: supabaseConfigured ? undefined : watchedList,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        if (supabaseConfigured) {
          await loadWatchedCompetitors();
        } else if (Array.isArray(json.results)) {
          const updated = watchedList.map((existing) => {
            const match = json.results.find(
              (r: any) => r.url === existing.url
            );
            if (!match) return existing;
            return {
              ...existing,
              last_content_hash: match.newHash || existing.last_content_hash,
              last_snapshot: match.newSnapshot || existing.last_snapshot,
              last_change_summary: match.summary ?? existing.last_change_summary,
              last_checked_at: match.lastCheckedAt || new Date().toISOString(),
            };
          });
          setWatchedList(updated);
          saveWatchedLocalList(updated);
        }
        setLastCheckSummary(
          `Checked ${json.checkedCount || 0} competitor(s): ${
            json.changedCount || 0
          } messaging/pricing shift(s) detected.`
        );
      }
    } catch {
      setLastCheckSummary("Failed to run live check. Please try again.");
    } finally {
      setIsCheckingRadar(false);
    }
  };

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

      const enriched: AnalysisResponse = result.shareUrl
        ? { ...result.data, share_url: result.shareUrl }
        : result.data;

      setData(enriched);
      saveReport(enriched);
      setSavedCount(getRecentReports().length);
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
        onOpenRadar={() => setIsRadarOpen(true)}
        watchedCount={watchedList.length}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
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
              markdown using Jina Reader, analyzes positioning with Multi-AI Consensus,
              publishes shareable cloud links, and monitors competitor sites automatically.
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

        {/* Input Form State */}
        {!data && !isLoading && (
          <InputForm onSubmit={handleRunAnalysis} isLoading={isLoading} />
        )}

        {/* Dashboard State */}
        {data && !isLoading && (
          <ReportDashboard
            data={data}
            onReset={handleReset}
            watchedUrls={watchedUrls}
            watchingBusyUrl={watchingBusyUrl}
            onToggleWatch={handleToggleWatch}
          />
        )}
      </main>

      {/* History Slide-over Drawer */}
      <HistoryDrawer
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        onSelectReport={handleSelectHistoryReport}
        currentReportId={data?.id}
      />

      {/* Change Radar Slide-over Drawer */}
      <ChangeRadarDrawer
        isOpen={isRadarOpen}
        onClose={() => setIsRadarOpen(false)}
        watchedList={watchedList}
        supabaseConfigured={supabaseConfigured}
        onAddWatch={handleAddWatch}
        onRemoveWatch={handleRemoveWatch}
        onCheckNow={handleCheckRadarNow}
        isChecking={isCheckingRadar}
        lastCheckSummary={lastCheckSummary}
      />

      {/* Footer */}
      <footer className="no-print w-full border-t border-slate-200 dark:border-slate-800 py-6 mt-12 bg-white/60 dark:bg-slate-950/60 backdrop-blur-xs text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800 dark:text-slate-200">BenchMarkr</span>
            <span>—</span>
            <span>Tech Competitor Intelligence SaaS</span>
          </div>
          <div className="flex items-center gap-4 text-[11px]">
            <span>Next.js App Router (maxDuration = 60)</span>
            <span>•</span>
            <span>Supabase + Vercel Cron</span>
            <span>•</span>
            <span>Multi-AI Consensus</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
