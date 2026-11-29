"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { Header } from "@/components/Header";
import { InputForm } from "@/components/InputForm";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { ReportDashboard, DashboardTabId } from "@/components/ReportDashboard";
import { HistoryDrawer } from "@/components/HistoryDrawer";
import { ChangeRadarDrawer } from "@/components/ChangeRadarDrawer";
import { SAMPLE_DEMO_REPORT } from "@/lib/sampleReport";
import {
  createSupabaseBrowserClient,
  isSupabaseAuthConfigured,
} from "@/lib/supabase/client";
import type { SavedCloudReportRecord } from "@/lib/supabase";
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
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Crosshair,
  GitMerge,
  Globe,
  Play,
  Radio,
  SlidersHorizontal,
} from "lucide-react";

const FEATURE_ORBIT = [
  {
    icon: Globe,
    title: "Live Jina Scraping",
    description:
      "Extracts clean, LLM-ready Markdown directly from competitor homepages, pricing tables, and docs in seconds.",
  },
  {
    icon: GitMerge,
    title: "Multi-AI Consensus",
    description:
      "Dispatches Gemini, Claude, and OpenAI simultaneously, merges CPM weights mathematically, and quantifies model agreement.",
  },
  {
    icon: BarChart3,
    title: "Visual Strategy Charts",
    description:
      "Interactive quadrant positioning maps, Blue Ocean strategy curves, and Recharts score comparisons built for leadership decks.",
  },
  {
    icon: Crosshair,
    title: "Lethal Sales Battlecards",
    description:
      "Generates deal-winning elevator killshots, trap questions, landmines, and objection scripts per competitor.",
  },
  {
    icon: SlidersHorizontal,
    title: "CPM Weighted Scoring",
    description:
      "Benchmarks your product across 6 weighted industry Key Success Factors with transparent numeric ratings and proof.",
  },
  {
    icon: Radio,
    title: "Weekly Change Radar",
    description:
      "Tracks live competitor URL hashes in Supabase via Vercel Cron and diffs messaging or pricing shifts automatically.",
  },
];

const ORBIT_STATS = [
  { value: "3×", label: "Multi-Model Consensus" },
  { value: "8+", label: "Parity Dimensions" },
  { value: "67%", label: "Higher Win-Rate Potential" },
  { value: "<45s", label: "Full Intel Generation" },
];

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

  // Auth & Cloud Reports state (Phase 7)
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(() =>
    isSupabaseAuthConfigured()
  );
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [cloudReports, setCloudReports] = useState<SavedCloudReportRecord[]>([]);
  const [loadingCloudReports, setLoadingCloudReports] = useState(false);

  // Watched Competitors & Change Radar state
  const [watchedList, setWatchedList] = useState<WatchedCompetitor[]>([]);
  const [supabaseConfigured, setSupabaseConfigured] = useState(false);
  const [watchingBusyUrl, setWatchingBusyUrl] = useState<string | null>(null);
  const [isCheckingRadar, setIsCheckingRadar] = useState(false);
  const [lastCheckSummary, setLastCheckSummary] = useState<string | null>(null);
  const [dashboardTabReq, setDashboardTabReq] = useState<{
    tab: DashboardTabId;
    seq: number;
  } | null>(null);

  const loadCloudReports = useCallback(async () => {
    setLoadingCloudReports(true);
    try {
      const res = await fetch("/api/my-reports", { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as {
          reports: SavedCloudReportRecord[];
        };
        setCloudReports(json.reports || []);
      }
    } catch {
      // Keep current list on transient failure
    } finally {
      setLoadingCloudReports(false);
    }
  }, []);

  const loadWatchedCompetitors = useCallback(async () => {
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
  }, []);

  useEffect(() => {
    setSavedCount(getRecentReports().length);

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("auth_error")) {
        setAuthNotice("Google sign-in could not be completed. Please try again.");
      }
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setAuthLoading(false);
      void loadWatchedCompetitors();
      return;
    }

    let active = true;
    supabase.auth
      .getUser()
      .then(({ data: authData }) => {
        if (!active) return;
        const currentUser = authData.user ?? null;
        setUser(currentUser);
        setAuthLoading(false);
        if (currentUser) {
          void loadCloudReports();
        }
        void loadWatchedCompetitors();
      })
      .catch(() => {
        if (!active) return;
        setAuthLoading(false);
        void loadWatchedCompetitors();
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      setAuthLoading(false);
      if (nextUser) {
        void loadCloudReports();
      } else {
        setCloudReports([]);
        setSavedCount(getRecentReports().length);
      }
      void loadWatchedCompetitors();
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadCloudReports, loadWatchedCompetitors]);

  const handleSignInGoogle = async () => {
    setAuthNotice(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setAuthNotice(
        "Supabase Auth env vars (NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_ANON_KEY) are not configured yet."
      );
      return;
    }
    const { error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (oauthErr) {
      setAuthNotice(oauthErr.message);
    }
  };

  const handleSignOut = async () => {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setCloudReports([]);
    setSupabaseConfigured(false);
    setWatchedList(getWatchedLocal());
    setSavedCount(getRecentReports().length);
  };

  const handleDeleteCloudReport = async (id: string) => {
    const res = await fetch(`/api/my-reports/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setCloudReports((prev) => prev.filter((item) => item.id !== id));
    }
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
              (r: { url: string }) => r.url === existing.url
            );
            if (!match) return existing;
            return {
              ...existing,
              last_content_hash: match.newHash || existing.last_content_hash,
              last_snapshot: match.newSnapshot || existing.last_snapshot,
              last_change_summary:
                match.summary ?? existing.last_change_summary,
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
        throw new Error(
          result.error || `Server responded with ${response.status}`
        );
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
      if (user && result.savedToCloud) {
        void loadCloudReports();
      }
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

  const handleLoadSampleDemo = () => {
    setError(null);
    setData(SAMPLE_DEMO_REPORT);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const scrollToAnalyzer = () => {
    if (data) {
      setData(null);
      setError(null);
      setTimeout(() => {
        document
          .getElementById("analyzer")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    } else {
      document
        .getElementById("analyzer")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const effectiveSavedCount = user ? cloudReports.length : savedCount;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Hero Scrim wrapping Header + Landing Hero */}
      <div className="hero-scrim w-full">
        <Header
          onOpenHistory={() => setIsHistoryOpen(true)}
          savedCount={effectiveSavedCount}
          onOpenRadar={() => setIsRadarOpen(true)}
          watchedCount={watchedList.length}
          user={user}
          authLoading={authLoading}
          onSignInGoogle={handleSignInGoogle}
          onSignOut={handleSignOut}
          onNavigateAnalyzer={scrollToAnalyzer}
          onNavigateAnalytics={() => {
            if (data) {
              setDashboardTabReq({ tab: "visual_analytics", seq: Date.now() });
              document
                .getElementById("dashboard-top")
                ?.scrollIntoView({ behavior: "smooth", block: "start" });
            } else {
              document
                .getElementById("analytics-showcase")
                ?.scrollIntoView({ behavior: "smooth", block: "start" });
            }
          }}
        />

        {/* Hero Section (Landing view when no active report or loader) */}
        {!data && !isLoading && (
          <section className="min-h-[88vh] flex flex-col justify-between px-6 pt-8 pb-10 max-w-[1180px] mx-auto">
            <div className="flex-1 flex flex-col items-center justify-center text-center -translate-y-[4vh] sm:-translate-y-[6vh]">
              <span
                data-reveal
                style={{ ["--rd" as string]: "20ms" }}
                className="eyebrow"
              >
                Automated B2B Competitive Intelligence
              </span>

              <h1
                data-reveal
                style={{ ["--rd" as string]: "60ms" }}
                className="text-[clamp(34px,5.2vw,64px)] font-extrabold leading-[1.04] tracking-[-0.03em] max-w-[15ch] text-[#f3f6ff] drop-shadow-[0_2px_50px_rgba(0,0,0,0.55)]"
              >
                Outmaneuver Your Tech{" "}
                <span className="mint-gradient-text">Competitors</span>
              </h1>

              <p
                data-reveal
                style={{ ["--rd" as string]: "180ms" }}
                className="mt-6 max-w-[590px] text-[clamp(16px,2vw,19px)] leading-[1.6] text-[#9aa6c4] drop-shadow-[0_1px_24px_rgba(0,0,0,0.55)]"
              >
                Scrape live pricing and positioning with Jina Reader, synthesize
                Multi-AI Consensus across Gemini, Claude &amp; OpenAI, and arm
                your GTM team with executive analytics and battlecards.
              </p>

              <div
                data-reveal
                style={{ ["--rd" as string]: "300ms" }}
                className="mt-9 flex flex-wrap items-center justify-center gap-3.5"
              >
                <button
                  type="button"
                  onClick={scrollToAnalyzer}
                  className="btn btn-primary"
                >
                  <span>Launch Live Analysis</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleLoadSampleDemo}
                  className="btn btn-outline"
                >
                  <Play className="w-4 h-4 text-[#5df0a8]" />
                  <span>Load Sample Demo</span>
                </button>
              </div>
            </div>

            {/* Subtle Tech Strip */}
            <div
              data-reveal
              style={{ ["--rd" as string]: "420ms" }}
              className="text-center pt-4 pb-4"
            >
              <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#6b7796] mb-3.5">
                Powered by multi-model intelligence &amp; cloud infra
              </p>
              <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2.5 text-[15px] sm:text-[17px] font-bold text-[#6b7796]">
                <span className="hover:text-[#f3f6ff] transition-colors">
                  Jina Reader
                </span>
                <span className="text-[#5df0a8]/40">·</span>
                <span className="hover:text-[#f3f6ff] transition-colors">
                  Gemini
                </span>
                <span className="text-[#5df0a8]/40">·</span>
                <span className="hover:text-[#f3f6ff] transition-colors">
                  Claude
                </span>
                <span className="text-[#5df0a8]/40">·</span>
                <span className="hover:text-[#f3f6ff] transition-colors">
                  OpenAI
                </span>
                <span className="text-[#5df0a8]/40">·</span>
                <span className="hover:text-[#f3f6ff] transition-colors">
                  Recharts
                </span>
                <span className="text-[#5df0a8]/40">·</span>
                <span className="hover:text-[#f3f6ff] transition-colors">
                  Supabase
                </span>
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Main Content Area */}
      <main className="flex-1 w-full">
        {authNotice && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 mb-4">
            <div className="p-3.5 rounded-2xl bg-[#ffd27a]/10 border border-[#ffd27a]/30 text-xs text-[#ffd27a] flex items-center justify-between gap-3 backdrop-blur-md">
              <span>{authNotice}</span>
              <button
                type="button"
                onClick={() => setAuthNotice(null)}
                className="text-[#f3f6ff] hover:underline font-semibold shrink-0"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 mb-8">
            <div className="p-4 sm:p-5 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-rose-200 flex items-start gap-3 backdrop-blur-md">
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div className="flex-1 text-xs sm:text-sm">
                <p className="font-bold text-rose-100">
                  Analysis Generation Encountered an Issue
                </p>
                <p className="mt-1 text-rose-300">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <section className="max-w-[1180px] mx-auto px-4 sm:px-6 py-8">
            <LoadingSkeleton
              providerMode={activeProviderMode}
              configuredProviders={providerAvailability}
            />
          </section>
        )}

        {/* Analyzer Command Center + Feature Orbit Grid + Stats */}
        {!data && !isLoading && (
          <>
            <section
              id="analyzer"
              className="section-wrap !pt-10 sm:!pt-16"
            >
              <div className="text-center max-w-[680px] mx-auto mb-10 sm:mb-12">
                <span data-reveal className="eyebrow">
                  Intelligence Command Center
                </span>
                <h2
                  data-reveal
                  style={{ ["--rd" as string]: "80ms" }}
                  className="text-[clamp(28px,4vw,46px)] font-extrabold leading-[1.08] tracking-[-0.02em] text-[#f3f6ff]"
                >
                  Benchmark any market orbit live
                </h2>
                <p
                  data-reveal
                  style={{ ["--rd" as string]: "160ms" }}
                  className="mt-4 text-base sm:text-[17px] leading-[1.6] text-[#9aa6c4]"
                >
                  Enter your URL and up to three rivals, pick Consensus or a
                  single engine, and generate verified scorecards and battlecards.
                </p>
              </div>

              <div data-reveal style={{ ["--rd" as string]: "220ms" }} className="space-y-4">
                {!authLoading && !user && (
                  <div className="max-w-4xl mx-auto glass-panel px-4 py-3 flex flex-wrap items-center justify-between gap-3 border-[var(--line-strong)]">
                    <p className="text-xs sm:text-sm text-[#9aa6c4]">
                      Sign in with Google to save reports to your cloud account &amp; enable Weekly Change Radar.
                    </p>
                    <button
                      type="button"
                      onClick={handleSignInGoogle}
                      className="btn-ghost inline-flex items-center gap-2 !py-1.5 !px-3.5 text-xs font-bold !border-[#5df0a8]/35 text-[#5df0a8] hover:!bg-[#5df0a8]/15 shrink-0"
                    >
                      <span>Sign in with Google</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <InputForm onSubmit={handleRunAnalysis} isLoading={isLoading} />
              </div>
            </section>

            {/* Feature Orbit Grid */}
            <section id="features" className="section-wrap">
              <div className="text-center max-w-[680px] mx-auto mb-12 sm:mb-16">
                <span data-reveal className="eyebrow">
                  Everything in orbit
                </span>
                <h2
                  data-reveal
                  style={{ ["--rd" as string]: "80ms" }}
                  className="text-[clamp(30px,4.4vw,50px)] font-extrabold leading-[1.05] tracking-[-0.02em] text-[#f3f6ff] drop-shadow-[0_2px_40px_rgba(0,0,0,0.6)]"
                >
                  One platform to decode your competitive landscape
                </h2>
                <p
                  data-reveal
                  style={{ ["--rd" as string]: "160ms" }}
                  className="mt-4 text-[17px] sm:text-[18px] leading-[1.65] text-[#9aa6c4]"
                >
                  Unify live scraping, multi-model consensus math, visual
                  strategy mapping, and weekly change tracking in one telemetry
                  surface.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[18px]">
                {FEATURE_ORBIT.map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <article
                      key={item.title}
                      data-reveal
                      style={{ ["--rd" as string]: `${idx * 90}ms` }}
                      className="card"
                    >
                      <div className="card-icon mb-5">
                        <Icon className="w-5 h-5" />
                      </div>
                      <h3 className="text-[19px] font-bold text-[#f3f6ff] mb-2.5">
                        {item.title}
                      </h3>
                      <p className="text-[15px] leading-[1.6] text-[#9aa6c4]">
                        {item.description}
                      </p>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Stats Strip */}
            <section id="analytics-showcase" className="section-wrap !pt-0">
              <div className="text-center max-w-[640px] mx-auto mb-10">
                <span data-reveal className="eyebrow">
                  Built for velocity
                </span>
                <h2
                  data-reveal
                  style={{ ["--rd" as string]: "80ms" }}
                  className="text-[clamp(26px,3.8vw,42px)] font-extrabold leading-[1.08] tracking-[-0.02em] text-[#f3f6ff]"
                >
                  Signal over noise, across every deal
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[18px]">
                {ORBIT_STATS.map((stat, idx) => (
                  <div
                    key={stat.label}
                    data-reveal
                    style={{ ["--rd" as string]: `${idx * 80}ms` }}
                    className="stat"
                  >
                    <div className="stat-value">{stat.value}</div>
                    <div className="stat-label">{stat.label}</div>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {/* Active Report Dashboard State */}
        {data && !isLoading && (
          <section
            id="dashboard-top"
            className="max-w-[1180px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-10"
          >
            <ReportDashboard
              data={data}
              onReset={handleReset}
              watchedUrls={watchedUrls}
              watchingBusyUrl={watchingBusyUrl}
              onToggleWatch={handleToggleWatch}
              externalTabRequest={dashboardTabReq}
            />
          </section>
        )}
      </main>

      {/* History Slide-over Drawer */}
      <HistoryDrawer
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        onSelectReport={handleSelectHistoryReport}
        currentReportId={data?.id}
        user={user}
        cloudReports={cloudReports}
        isLoadingCloud={loadingCloudReports}
        onRefreshCloud={loadCloudReports}
        onDeleteCloudReport={handleDeleteCloudReport}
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
      <footer className="no-print w-full border-t border-[var(--line)] mt-14">
        <div className="max-w-[1180px] mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="inline-flex items-center gap-[9px] font-extrabold text-[15px] tracking-[0.16em] text-[#f3f6ff]">
            <span aria-hidden="true" className="text-[#5df0a8] text-xs">
              ▲
            </span>
            <span>BENCHMARKR</span>
          </div>
          <p className="text-[13px] text-[#6b7796] text-center sm:text-right">
            © 2026 Benchmarker — Built by Sayed Hasan.
          </p>
        </div>
      </footer>
    </div>
  );
}
