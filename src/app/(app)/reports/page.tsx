"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Check,
  Cloud,
  FolderArchive,
  HardDrive,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Share2,
  Trash2,
} from "lucide-react";
import { useReportWorkspace } from "@/context/ReportContext";
import { AnalysisResponse } from "@/types";

type ProviderFilter = "all" | "consensus" | "gemini" | "anthropic" | "openai";

interface NormalizedLibraryEntry {
  key: string;
  cloudId?: string;
  title: string;
  userUrl: string;
  competitorsLabel: string;
  modeLabel: string;
  filterKey: ProviderFilter;
  confidence?: number | null;
  shareUrl?: string;
  createdAt: string;
  report: AnalysisResponse;
}

export default function ReportsLibraryPage() {
  const router = useRouter();
  const {
    user,
    authLoading,
    signInWithGoogle,
    activeReport,
    loadReportIntoWorkspace,
    cloudReports,
    loadingCloudReports,
    refreshCloudReports,
    deleteCloudReport,
    localReports,
    deleteLocalReport,
    clearLocalReports,
  } = useReportWorkspace();

  const [searchQuery, setSearchQuery] = useState("");
  const [providerFilter, setProviderFilter] = useState<ProviderFilter>("all");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);

  const isCloud = Boolean(user);

  const entries: NormalizedLibraryEntry[] = useMemo(() => {
    if (isCloud) {
      return cloudReports.map((rec) => {
        const enriched: AnalysisResponse = {
          ...rec.report_data,
          share_slug: rec.slug,
          share_url: `/report/${rec.slug}`,
        };
        const rawMode = rec.provider_mode || enriched.provider_used || "auto";
        const fKey: ProviderFilter =
          rawMode === "consensus" || typeof rec.consensus_confidence === "number"
            ? "consensus"
            : rawMode === "gemini" ||
              rawMode === "anthropic" ||
              rawMode === "openai"
            ? rawMode
            : "all";

        return {
          key: rec.id,
          cloudId: rec.id,
          title: enriched.user_product?.name || rec.user_url,
          userUrl: rec.user_url,
          competitorsLabel:
            enriched.competitors?.map((c) => c.name).join(", ") ||
            rec.competitor_urls.join(", "),
          modeLabel:
            typeof rec.consensus_confidence === "number"
              ? `Consensus · ${rec.consensus_confidence}%`
              : rawMode === "anthropic"
              ? "Claude"
              : rawMode.toUpperCase(),
          filterKey: fKey,
          confidence: rec.consensus_confidence,
          shareUrl: `/report/${rec.slug}`,
          createdAt: rec.created_at,
          report: enriched,
        };
      });
    }

    return localReports.map((rep) => {
      const rawMode = rep.mode === "consensus" ? "consensus" : rep.provider_used || "auto";
      const fKey: ProviderFilter =
        rawMode === "consensus"
          ? "consensus"
          : rawMode === "gemini" || rawMode === "anthropic" || rawMode === "openai"
          ? rawMode
          : "all";

      return {
        key: rep.id,
        title: rep.user_product.name,
        userUrl: rep.user_product.url,
        competitorsLabel: rep.competitors.map((c) => c.name).join(", "),
        modeLabel:
          rep.mode === "consensus" && typeof rep.consensus_confidence === "number"
            ? `Consensus · ${rep.consensus_confidence}%`
            : rawMode === "anthropic"
            ? "Claude"
            : String(rawMode).toUpperCase(),
        filterKey: fKey,
        confidence: rep.consensus_confidence ?? null,
        shareUrl: rep.share_url,
        createdAt: rep.analyzed_at,
        report: rep,
      };
    });
  }, [cloudReports, isCloud, localReports]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      const matchesFilter =
        providerFilter === "all" || entry.filterKey === providerFilter;
      const matchesQuery =
        !q ||
        entry.title.toLowerCase().includes(q) ||
        entry.userUrl.toLowerCase().includes(q) ||
        entry.competitorsLabel.toLowerCase().includes(q);
      return matchesFilter && matchesQuery;
    });
  }, [entries, providerFilter, searchQuery]);

  const handleLoadReport = (report: AnalysisResponse) => {
    loadReportIntoWorkspace(report);
    router.push("/analytics");
  };

  const handleCopyShareLink = async (sharePath: string, key: string) => {
    const fullUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${sharePath}`
        : sharePath;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleDelete = async (entry: NormalizedLibraryEntry) => {
    setDeletingKey(entry.key);
    try {
      if (isCloud && entry.cloudId) {
        await deleteCloudReport(entry.cloudId);
      } else {
        deleteLocalReport(entry.report.id);
      }
    } finally {
      setDeletingKey(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="glass-panel p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="eyebrow !mb-1">Report Archive</span>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#f3f6ff] flex items-center gap-2.5">
            {isCloud ? (
              <Cloud className="w-5 h-5 text-[#5df0a8]" />
            ) : (
              <FolderArchive className="w-5 h-5 text-[#5df0a8]" />
            )}
            <span>{isCloud ? "Cloud Reports Library" : "Saved Reports Library"}</span>
            <span className="px-2.5 py-0.5 text-xs font-bold bg-[#5df0a8]/15 text-[#5df0a8] border border-[#5df0a8]/30 rounded-full">
              {entries.length}
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-[#9aa6c4] mt-1 flex items-center gap-1.5">
            {isCloud ? (
              <>
                <Cloud className="w-3.5 h-3.5 text-[#5df0a8]" />
                <span>Synced securely via Supabase Row Level Security</span>
              </>
            ) : (
              <>
                <HardDrive className="w-3.5 h-3.5 text-[#ffd27a]" />
                <span>Local Browser Storage · Sign in with Google for cloud persistence</span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isCloud && (
            <button
              type="button"
              disabled={loadingCloudReports}
              onClick={() => void refreshCloudReports()}
              className="btn-ghost inline-flex items-center gap-1.5 !py-2 !px-3.5 text-xs font-semibold"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#5df0a8] ${
                  loadingCloudReports ? "animate-spin" : ""
                }`}
              />
              <span>Refresh Cloud</span>
            </button>
          )}
          <Link href="/analyzer" className="btn btn-primary !py-2.5 !px-4 text-xs">
            <Plus className="w-3.5 h-3.5" />
            <span>New Analysis</span>
          </Link>
        </div>
      </div>

      {/* Guest Cloud Prompt */}
      {!authLoading && !user && (
        <div className="glass-panel px-4 py-3 flex flex-wrap items-center justify-between gap-3 border-[var(--line-strong)]">
          <p className="text-xs sm:text-sm text-[#9aa6c4]">
            Sign in with Google to save reports to your cloud account &amp; enable Weekly Change Radar.
          </p>
          <button
            type="button"
            onClick={() => void signInWithGoogle("/reports")}
            className="btn-ghost inline-flex items-center gap-2 !py-1.5 !px-3.5 text-xs font-bold !border-[#5df0a8]/35 text-[#5df0a8] shrink-0"
          >
            <span>Sign in with Google</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Search & Provider Filter Toolbar */}
      <div className="glass-panel p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6b7796]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by product, domain, or competitor..."
            className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-[#040a1e]/75 border border-[var(--line-strong)] rounded-xl text-[#f3f6ff] placeholder-[#6b7796] focus:outline-none focus:ring-2 focus:ring-[#5df0a8]/60"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "all", label: "All Engines" },
              { id: "consensus", label: "Consensus" },
              { id: "gemini", label: "Gemini" },
              { id: "anthropic", label: "Claude" },
              { id: "openai", label: "OpenAI" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setProviderFilter(f.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                providerFilter === f.id
                  ? "bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018]"
                  : "bg-white/[0.04] border border-[var(--line)] text-[#9aa6c4] hover:text-[#f3f6ff]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Reports Grid */}
      {isCloud && loadingCloudReports && entries.length === 0 ? (
        <div className="glass-panel p-14 text-center space-y-2">
          <Loader2 className="w-8 h-8 animate-spin text-[#5df0a8] mx-auto" />
          <p className="text-xs text-[#9aa6c4]">Fetching your Supabase reports...</p>
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="glass-panel p-14 text-center space-y-3">
          <FolderArchive className="w-10 h-10 stroke-1 text-[#6b7796] mx-auto" />
          <h2 className="text-base font-bold text-[#f3f6ff]">
            {entries.length === 0
              ? "No saved reports yet"
              : "No reports match your search filter"}
          </h2>
          <p className="text-xs text-[#9aa6c4] max-w-md mx-auto">
            {entries.length === 0
              ? "Launch a live competitive analysis to store shareable reports and inspect them across Visual Graphs, Battlecards, and SWOT frameworks."
              : "Try clearing the search query or switching the AI engine filter."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredEntries.map((entry) => {
            const isLoaded = activeReport?.id === entry.report.id;
            const dateStr = new Date(entry.createdAt).toLocaleString("en-US", {
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            });

            return (
              <div
                key={entry.key}
                className={`p-5 flex flex-col justify-between space-y-4 ${
                  isLoaded ? "glass-panel-strong cta-glow" : "glass-panel"
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-extrabold text-[#f3f6ff] truncate">
                          {entry.title}
                        </h3>
                        {isLoaded && (
                          <span className="px-2 py-0.5 rounded-full bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018] text-[10px] font-black shrink-0">
                            Loaded
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#6b7796] truncate">
                        {entry.userUrl}
                      </p>
                    </div>

                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#5df0a8]/12 text-[#5df0a8] border border-[#5df0a8]/25 shrink-0">
                      {entry.modeLabel}
                    </span>
                  </div>

                  <p className="text-xs text-[#9aa6c4]">
                    <span className="text-[#6b7796]">vs.</span>{" "}
                    {entry.competitorsLabel}
                  </p>
                  <p className="text-[11px] font-mono text-[#6b7796]">{dateStr}</p>
                </div>

                <div className="pt-3 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleLoadReport(entry.report)}
                    className="btn btn-primary !py-2 !px-4 text-xs"
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    <span>Load into Workspace</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    {entry.shareUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyShareLink(entry.shareUrl!, entry.key)
                        }
                        className="btn-ghost inline-flex items-center gap-1.5 !py-1.5 !px-3 text-xs font-semibold"
                        title="Copy Share Link"
                      >
                        {copiedKey === entry.key ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#5df0a8]" />
                            <span className="text-[#5df0a8]">Copied</span>
                          </>
                        ) : (
                          <>
                            <Share2 className="w-3.5 h-3.5" />
                            <span>Share</span>
                          </>
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={deletingKey === entry.key}
                      onClick={() => void handleDelete(entry)}
                      className="p-2 rounded-full text-[#9aa6c4] hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/25 transition-colors disabled:opacity-50"
                      title="Delete report"
                    >
                      {deletingKey === entry.key ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Clear All Local History footer */}
      {!isCloud && localReports.length > 0 && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              if (confirm("Clear all locally saved reports?")) {
                clearLocalReports();
              }
            }}
            className="text-xs font-semibold text-rose-400 hover:text-rose-300 flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Local Browser History</span>
          </button>
        </div>
      )}
    </div>
  );
}
