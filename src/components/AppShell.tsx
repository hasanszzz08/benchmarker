"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Check,
  ChevronDown,
  Compass,
  Copy,
  Crosshair,
  Download,
  FileSpreadsheet,
  FolderArchive,
  GitMerge,
  Menu,
  Printer,
  Radio,
  Share2,
  Sparkles,
  Swords,
  X,
} from "lucide-react";
import { useReportWorkspace } from "@/context/ReportContext";
import { AccountAuthPill } from "@/components/AccountAuthPill";
import { generateCsvReport } from "@/lib/csv-export";
import { generateMarkdownReport } from "@/lib/markdown-export";
import { SAMPLE_DEMO_REPORT } from "@/lib/sampleReport";
import { AnalysisResponse } from "@/types";

const NAV_ITEMS = [
  { href: "/analyzer", label: "Analyzer", icon: Crosshair },
  { href: "/analytics", label: "Visual Graphs", icon: BarChart3 },
  { href: "/battlecards", label: "Battlecards", icon: Swords },
  { href: "/frameworks", label: "SWOT & 5 Forces", icon: Compass },
  { href: "/radar", label: "Change Radar", icon: Radio },
  { href: "/reports", label: "Saved Reports", icon: FolderArchive },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    activeReport,
    loadReportIntoWorkspace,
    loadSampleDemo,
    user,
    authLoading,
    authNotice,
    setAuthNotice,
    signInWithGoogle,
    signOut,
    cloudReports,
    localReports,
    watchedList,
  } = useReportWorkspace();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [copiedMd, setCopiedMd] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const exportRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMobileMenuOpen(false);
    setExportOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setExportOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  // Build available reports list for top bar report switcher
  const selectableReports: Array<{
    key: string;
    label: string;
    report: AnalysisResponse;
  }> = [];

  if (activeReport) {
    selectableReports.push({
      key: activeReport.id,
      label: `Active · ${activeReport.user_product.name}`,
      report: activeReport,
    });
  }

  if (!selectableReports.some((r) => r.key === SAMPLE_DEMO_REPORT.id)) {
    selectableReports.push({
      key: SAMPLE_DEMO_REPORT.id,
      label: `Sample Demo · ${SAMPLE_DEMO_REPORT.user_product.name}`,
      report: SAMPLE_DEMO_REPORT,
    });
  }

  if (user) {
    cloudReports.forEach((rec) => {
      const r: AnalysisResponse = {
        ...rec.report_data,
        share_slug: rec.slug,
        share_url: `/report/${rec.slug}`,
      };
      if (!selectableReports.some((x) => x.key === r.id)) {
        selectableReports.push({
          key: r.id,
          label: `Cloud · ${r.user_product?.name || rec.user_url}`,
          report: r,
        });
      }
    });
  } else {
    localReports.forEach((r) => {
      if (!selectableReports.some((x) => x.key === r.id)) {
        selectableReports.push({
          key: r.id,
          label: `Local · ${r.user_product.name}`,
          report: r,
        });
      }
    });
  }

  const savedReportsCount = user ? cloudReports.length : localReports.length;

  const handleSelectReportChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (!val) return;
    const found = selectableReports.find((item) => item.key === val);
    if (found) {
      loadReportIntoWorkspace(found.report);
    }
  };

  const handleExportCsv = () => {
    if (!activeReport) return;
    const csv = generateCsvReport(activeReport);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeName = activeReport.user_product.name
      .replace(/[^a-z0-9_-]/gi, "_")
      .toLowerCase();
    link.href = url;
    link.download = `${safeName}-benchmark-matrix.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setExportOpen(false);
  };

  const handleExportMarkdown = () => {
    if (!activeReport) return;
    const md = generateMarkdownReport(activeReport);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeName = activeReport.user_product.name
      .replace(/[^a-z0-9_-]/gi, "_")
      .toLowerCase();
    link.href = url;
    link.download = `${safeName}-competitor-analysis.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setExportOpen(false);
  };

  const handleCopyMarkdown = () => {
    if (!activeReport) return;
    const md = generateMarkdownReport(activeReport);
    navigator.clipboard.writeText(md);
    setCopiedMd(true);
    setTimeout(() => setCopiedMd(false), 2200);
  };

  const handleCopyShareLink = () => {
    if (!activeReport?.share_url || typeof window === "undefined") return;
    navigator.clipboard.writeText(
      `${window.location.origin}${activeReport.share_url}`
    );
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2200);
  };

  const renderSidebarLinks = () => (
    <div className="flex flex-col h-full p-4 justify-between">
      <div>
        {/* Brand */}
        <Link
          href="/"
          className="flex items-center justify-between px-3 py-2.5 mb-6 rounded-xl hover:bg-white/5 transition-colors"
        >
          <span className="inline-flex items-center gap-[9px] font-extrabold text-[17px] tracking-[0.16em] text-[#f3f6ff]">
            <span aria-hidden="true" className="text-[#5df0a8] text-[13px]">
              ▲
            </span>
            <span>BENCHMARKR</span>
          </span>
        </Link>

        <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#6b7796]">
          Intelligence Workspace
        </p>

        <nav aria-label="Workspace navigation" className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== "/analyzer" && pathname.startsWith(item.href));

            const badge =
              item.href === "/radar" && watchedList.length > 0
                ? watchedList.length
                : item.href === "/reports" && savedReportsCount > 0
                ? savedReportsCount
                : null;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                  isActive
                    ? "bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018] shadow-md shadow-[#5df0a8]/25"
                    : "text-[#9aa6c4] hover:text-[#f3f6ff] hover:bg-white/[0.06]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`w-4 h-4 ${
                      isActive ? "text-[#032018]" : "text-[#5df0a8]"
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {badge !== null && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                      isActive
                        ? "bg-[#032018]/15 text-[#032018]"
                        : "bg-[#5df0a8]/15 text-[#5df0a8]"
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Workspace Quick Card */}
      <div className="space-y-3 pt-4 border-t border-[var(--line)]">
        {!activeReport && (
          <button
            type="button"
            onClick={loadSampleDemo}
            className="w-full btn-ghost !py-2 !px-3 text-xs font-semibold flex items-center justify-center gap-1.5 hover:!border-[#5df0a8]/50 text-[#5df0a8]"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Load Sample Demo</span>
          </button>
        )}

        <Link
          href="/"
          className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-[#6b7796] hover:text-[#f3f6ff] hover:bg-white/5 transition-colors"
        >
          <span>← Marketing Home</span>
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex">
      {/* Desktop Fixed Glass Left Sidebar */}
      <aside className="no-print hidden lg:block fixed inset-y-0 left-0 w-64 z-30 bg-[#060a18]/78 backdrop-blur-xl border-r border-[var(--line)]">
        {renderSidebarLinks()}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-[#04060f]/75 backdrop-blur-sm"
          />
          <aside className="relative w-64 max-w-[80vw] bg-[#060a18]/95 backdrop-blur-xl border-r border-[var(--line-strong)] h-full z-10">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close sidebar"
              className="absolute top-4 right-3 p-1.5 rounded-lg text-[#9aa6c4] hover:text-[#f3f6ff] hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
            {renderSidebarLinks()}
          </aside>
        </div>
      )}

      {/* Workspace Main Content */}
      <div className="flex-1 lg:pl-64 print:!pl-0 flex flex-col min-h-screen min-w-0">
        {/* Workspace Top Bar */}
        <header className="no-print sticky top-0 z-30 bg-[#04060f]/72 backdrop-blur-xl border-b border-[var(--line)]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
            {/* Left: Mobile drawer button + Active Report Selector */}
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation"
                className="lg:hidden p-2 rounded-xl border border-[var(--line)] bg-white/5 text-[#f3f6ff]"
              >
                <Menu className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-2 min-w-0">
                <label htmlFor="workspace-report-selector" className="sr-only">
                  Loaded Report
                </label>
                <select
                  id="workspace-report-selector"
                  value={activeReport?.id || ""}
                  onChange={handleSelectReportChange}
                  className="max-w-[190px] sm:max-w-[260px] px-3 py-1.5 text-xs font-semibold bg-[#060a18]/90 border border-[var(--line-strong)] rounded-xl text-[#f3f6ff] focus:outline-none focus:ring-2 focus:ring-[#5df0a8]/60 truncate"
                >
                  {!activeReport && (
                    <option value="">Select or Load a Report...</option>
                  )}
                  {selectableReports.map((item) => (
                    <option key={item.key} value={item.key}>
                      {item.label}
                    </option>
                  ))}
                </select>

                {/* Consensus / Engine Badge */}
                {activeReport && (
                  <div className="hidden md:flex items-center">
                    {activeReport.mode === "consensus" &&
                    typeof activeReport.consensus_confidence === "number" ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#5df0a8]/12 text-[#5df0a8] border border-[#5df0a8]/30 whitespace-nowrap">
                        <GitMerge className="w-3 h-3" />
                        <span>{activeReport.consensus_confidence}% Consensus</span>
                      </span>
                    ) : activeReport.provider_used ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#3a6cff]/15 text-[#9fc4ff] border border-[#3a6cff]/30 capitalize whitespace-nowrap">
                        <Sparkles className="w-3 h-3" />
                        <span>
                          {activeReport.provider_used === "anthropic"
                            ? "Claude"
                            : activeReport.provider_used}
                        </span>
                      </span>
                    ) : null}
                  </div>
                )}
              </div>
            </div>

            {/* Right: Export Menu & Google Auth */}
            <div className="flex items-center gap-2.5 shrink-0">
              {activeReport && (
                <div className="relative" ref={exportRef}>
                  <button
                    type="button"
                    onClick={() => setExportOpen((prev) => !prev)}
                    className="btn-ghost inline-flex items-center gap-1.5 !px-3.5 !py-2 text-xs font-semibold"
                  >
                    <Download className="w-3.5 h-3.5 text-[#5df0a8]" />
                    <span className="hidden sm:inline">Export</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-[#9aa6c4] transition-transform ${
                        exportOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {exportOpen && (
                    <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-[#060a18]/95 backdrop-blur-xl border border-[var(--line-strong)] shadow-2xl p-2 z-50 space-y-1">
                      <button
                        type="button"
                        onClick={handleExportCsv}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#f3f6ff] hover:bg-white/10 transition-colors"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5 text-[#5df0a8]" />
                        <span>Export CSV (Excel)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setExportOpen(false);
                          window.print();
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#f3f6ff] hover:bg-white/10 transition-colors"
                      >
                        <Printer className="w-3.5 h-3.5 text-[#3a6cff]" />
                        <span>Export PDF Report</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleExportMarkdown}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#f3f6ff] hover:bg-white/10 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5 text-[#ffd27a]" />
                        <span>Download Markdown</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleCopyMarkdown}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#f3f6ff] hover:bg-white/10 transition-colors"
                      >
                        {copiedMd ? (
                          <Check className="w-3.5 h-3.5 text-[#5df0a8]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-[#9aa6c4]" />
                        )}
                        <span>{copiedMd ? "Markdown Copied!" : "Copy Markdown"}</span>
                      </button>

                      {activeReport.share_url && (
                        <button
                          type="button"
                          onClick={handleCopyShareLink}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#5df0a8] hover:bg-[#5df0a8]/10 transition-colors"
                        >
                          {copiedShare ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Share2 className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {copiedShare ? "Share Link Copied!" : "Copy Share Link"}
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              <AccountAuthPill
                user={user}
                authLoading={authLoading}
                onSignInGoogle={() => void signInWithGoogle(pathname || "/analyzer")}
                onSignOut={() => void signOut()}
                cloudCount={cloudReports.length}
                watchedCount={watchedList.length}
              />
            </div>
          </div>
        </header>

        {/* Global Auth Notice Banner */}
        {authNotice && (
          <div className="no-print max-w-[1280px] w-full mx-auto px-4 sm:px-6 pt-4">
            <div className="p-3.5 rounded-2xl bg-[#ffd27a]/10 border border-[#ffd27a]/30 text-xs text-[#ffd27a] flex items-center justify-between gap-3">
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

        {/* Active Page Body */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
