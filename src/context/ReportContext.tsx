"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import {
  AnalysisResponse,
  LLMConfigOverride,
  LLMProvider,
  ProvidersAvailabilityResponse,
  WatchedCompetitor,
} from "@/types";
import type { SavedCloudReportRecord } from "@/lib/supabase";
import {
  createSupabaseBrowserClient,
  isSupabaseAuthConfigured,
} from "@/lib/supabase/client";
import {
  clearAllReports,
  deleteReport,
  getRecentReports,
  getWatchedLocal,
  removeWatchedLocal,
  saveReport,
  saveWatchedLocalList,
  upsertWatchedLocal,
} from "@/lib/storage";
import { SAMPLE_DEMO_REPORT } from "@/lib/sampleReport";

const ACTIVE_REPORT_SESSION_KEY = "benchmarkr_active_report_v1";

export interface RunAnalysisParams {
  userUrl: string;
  userDescription?: string;
  competitorUrls: string[];
  provider: LLMProvider;
  llmConfig?: LLMConfigOverride;
  availability?: ProvidersAvailabilityResponse | null;
}

interface ReportContextValue {
  // Active workspace report
  activeReport: AnalysisResponse | null;
  setActiveReport: (report: AnalysisResponse | null) => void;
  loadReportIntoWorkspace: (report: AnalysisResponse) => void;
  loadSampleDemo: () => void;

  // Analysis execution
  isAnalyzing: boolean;
  analysisError: string | null;
  clearAnalysisError: () => void;
  activeProviderMode: LLMProvider;
  providerAvailability: ProvidersAvailabilityResponse | null;
  runAnalysis: (params: RunAnalysisParams) => Promise<AnalysisResponse | null>;

  // Auth & Cloud reports
  user: User | null;
  authLoading: boolean;
  authNotice: string | null;
  setAuthNotice: (msg: string | null) => void;
  signInWithGoogle: (nextPath?: string) => Promise<void>;
  signOut: () => Promise<void>;
  cloudReports: SavedCloudReportRecord[];
  loadingCloudReports: boolean;
  refreshCloudReports: () => Promise<void>;
  deleteCloudReport: (id: string) => Promise<void>;

  // Local browser reports
  localReports: AnalysisResponse[];
  refreshLocalReports: () => void;
  deleteLocalReport: (id: string) => void;
  clearLocalReports: () => void;

  // Change Radar / Watched competitors
  watchedList: WatchedCompetitor[];
  watchedUrls: Set<string>;
  supabaseConfigured: boolean;
  watchingBusyUrl: string | null;
  isCheckingRadar: boolean;
  lastCheckSummary: string | null;
  loadWatchedCompetitors: () => Promise<void>;
  addWatch: (url: string) => Promise<void>;
  removeWatch: (url: string) => Promise<void>;
  toggleWatch: (url: string) => Promise<void>;
  checkRadarNow: () => Promise<void>;
}

const ReportContext = createContext<ReportContextValue | null>(null);

export function ReportProvider({ children }: { children: React.ReactNode }) {
  const [activeReport, setActiveReportState] =
    useState<AnalysisResponse | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [activeProviderMode, setActiveProviderMode] =
    useState<LLMProvider>("auto");
  const [providerAvailability, setProviderAvailability] =
    useState<ProvidersAvailabilityResponse | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(() =>
    isSupabaseAuthConfigured()
  );
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [cloudReports, setCloudReports] = useState<SavedCloudReportRecord[]>(
    []
  );
  const [loadingCloudReports, setLoadingCloudReports] = useState(false);
  const [localReports, setLocalReports] = useState<AnalysisResponse[]>([]);

  const [watchedList, setWatchedList] = useState<WatchedCompetitor[]>([]);
  const [supabaseConfigured, setSupabaseConfigured] = useState(false);
  const [watchingBusyUrl, setWatchingBusyUrl] = useState<string | null>(null);
  const [isCheckingRadar, setIsCheckingRadar] = useState(false);
  const [lastCheckSummary, setLastCheckSummary] = useState<string | null>(null);

  const setActiveReport = useCallback((report: AnalysisResponse | null) => {
    setActiveReportState(report);
    if (typeof window === "undefined") return;
    try {
      if (report) {
        sessionStorage.setItem(
          ACTIVE_REPORT_SESSION_KEY,
          JSON.stringify(report)
        );
      } else {
        sessionStorage.removeItem(ACTIVE_REPORT_SESSION_KEY);
      }
    } catch {
      // Ignore storage quota issues
    }
  }, []);

  const refreshLocalReports = useCallback(() => {
    setLocalReports(getRecentReports());
  }, []);

  const refreshCloudReports = useCallback(async () => {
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
      // Preserve existing state on transient failures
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
    refreshLocalReports();

    // Restore active report cleanly across workspace route transitions / reloads
    if (typeof window !== "undefined") {
      try {
        const savedSession = sessionStorage.getItem(ACTIVE_REPORT_SESSION_KEY);
        if (savedSession) {
          const parsed = JSON.parse(savedSession) as AnalysisResponse;
          if (parsed && parsed.user_product) {
            setActiveReportState(parsed);
          }
        }
      } catch {
        // Ignore malformed session snapshot
      }
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setAuthLoading(false);
      void loadWatchedCompetitors();
      return;
    }

    let mounted = true;
    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (!mounted) return;
        const current = data.user ?? null;
        setUser(current);
        setAuthLoading(false);
        if (current) {
          void refreshCloudReports();
        }
        void loadWatchedCompetitors();
      })
      .catch(() => {
        if (!mounted) return;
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
        void refreshCloudReports();
      } else {
        setCloudReports([]);
      }
      void loadWatchedCompetitors();
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadWatchedCompetitors, refreshCloudReports, refreshLocalReports]);

  const signInWithGoogle = useCallback(async (nextPath = "/analyzer") => {
    setAuthNotice(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setAuthNotice(
        "Supabase Auth env vars (NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_ANON_KEY) are not configured yet."
      );
      return;
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
          nextPath
        )}`,
      },
    });
    if (error) {
      setAuthNotice(error.message);
    }
  }, []);

  const signOut = useCallback(async () => {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setCloudReports([]);
    setSupabaseConfigured(false);
    setWatchedList(getWatchedLocal());
  }, []);

  const deleteCloudReport = useCallback(
    async (id: string) => {
      const res = await fetch(`/api/my-reports/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setCloudReports((prev) => prev.filter((item) => item.id !== id));
      }
    },
    []
  );

  const deleteLocalReport = useCallback((id: string) => {
    const updated = deleteReport(id);
    setLocalReports(updated);
  }, []);

  const clearLocalReports = useCallback(() => {
    clearAllReports();
    setLocalReports([]);
  }, []);

  const loadReportIntoWorkspace = useCallback(
    (report: AnalysisResponse) => {
      setAnalysisError(null);
      setActiveReport(report);
    },
    [setActiveReport]
  );

  const loadSampleDemo = useCallback(() => {
    setAnalysisError(null);
    setActiveReport(SAMPLE_DEMO_REPORT);
  }, [setActiveReport]);

  const runAnalysis = useCallback(
    async (formData: RunAnalysisParams): Promise<AnalysisResponse | null> => {
      setActiveProviderMode(formData.provider);
      if (formData.availability !== undefined) {
        setProviderAvailability(formData.availability);
      }
      setIsAnalyzing(true);
      setAnalysisError(null);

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

        setActiveReport(enriched);
        saveReport(enriched);
        refreshLocalReports();
        if (user && result.savedToCloud) {
          void refreshCloudReports();
        }
        return enriched;
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : "Failed to generate competitor analysis. Please verify your API credentials.";
        setAnalysisError(msg);
        return null;
      } finally {
        setIsAnalyzing(false);
      }
    },
    [refreshCloudReports, refreshLocalReports, setActiveReport, user]
  );

  const watchedUrls = useMemo(
    () => new Set(watchedList.map((w) => w.url)),
    [watchedList]
  );

  const addWatch = useCallback(
    async (url: string) => {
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
    },
    [loadWatchedCompetitors]
  );

  const removeWatch = useCallback(
    async (url: string) => {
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
    },
    [loadWatchedCompetitors, supabaseConfigured]
  );

  const toggleWatch = useCallback(
    async (url: string) => {
      if (watchedUrls.has(url)) {
        await removeWatch(url);
      } else {
        await addWatch(url);
      }
    },
    [addWatch, removeWatch, watchedUrls]
  );

  const checkRadarNow = useCallback(async () => {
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
  }, [loadWatchedCompetitors, supabaseConfigured, watchedList]);

  const value: ReportContextValue = {
    activeReport,
    setActiveReport,
    loadReportIntoWorkspace,
    loadSampleDemo,
    isAnalyzing,
    analysisError,
    clearAnalysisError: () => setAnalysisError(null),
    activeProviderMode,
    providerAvailability,
    runAnalysis,
    user,
    authLoading,
    authNotice,
    setAuthNotice,
    signInWithGoogle,
    signOut,
    cloudReports,
    loadingCloudReports,
    refreshCloudReports,
    deleteCloudReport,
    localReports,
    refreshLocalReports,
    deleteLocalReport,
    clearLocalReports,
    watchedList,
    watchedUrls,
    supabaseConfigured,
    watchingBusyUrl,
    isCheckingRadar,
    lastCheckSummary,
    loadWatchedCompetitors,
    addWatch,
    removeWatch,
    toggleWatch,
    checkRadarNow,
  };

  return (
    <ReportContext.Provider value={value}>{children}</ReportContext.Provider>
  );
}

export function useReportWorkspace(): ReportContextValue {
  const ctx = useContext(ReportContext);
  if (!ctx) {
    throw new Error("useReportWorkspace must be used within a ReportProvider");
  }
  return ctx;
}
