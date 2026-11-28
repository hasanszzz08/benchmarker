import { AnalysisResponse, WatchedCompetitor } from "@/types";

const STORAGE_KEY = "benchmarkr_reports_v1";
const WATCHED_STORAGE_KEY = "benchmarkr_watched_v1";
const MAX_SAVED = 12;

export function getRecentReports(): AnalysisResponse[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error("Failed to read reports from localStorage:", err);
    return [];
  }
}

export function saveReport(report: AnalysisResponse): void {
  if (typeof window === "undefined") return;
  try {
    const existing = getRecentReports();
    const filtered = existing.filter((r) => r.id !== report.id);
    const updated = [report, ...filtered].slice(0, MAX_SAVED);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error("Failed to save report to localStorage:", err);
  }
}

export function getReportById(id: string): AnalysisResponse | null {
  if (typeof window === "undefined") return null;
  const reports = getRecentReports();
  return reports.find((r) => r.id === id) || null;
}

export function deleteReport(id: string): AnalysisResponse[] {
  if (typeof window === "undefined") return [];
  try {
    const existing = getRecentReports();
    const updated = existing.filter((r) => r.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch (err) {
    console.error("Failed to delete report from localStorage:", err);
    return [];
  }
}

export function clearAllReports(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (err) {
    console.error("Failed to clear reports:", err);
  }
}

export function getWatchedLocal(): WatchedCompetitor[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(WATCHED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveWatchedLocalList(items: WatchedCompetitor[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(WATCHED_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function upsertWatchedLocal(item: WatchedCompetitor): WatchedCompetitor[] {
  const existing = getWatchedLocal();
  const filtered = existing.filter((w) => w.url !== item.url);
  const updated = [item, ...filtered];
  saveWatchedLocalList(updated);
  return updated;
}

export function removeWatchedLocal(url: string): WatchedCompetitor[] {
  const existing = getWatchedLocal();
  const updated = existing.filter((w) => w.url !== url);
  saveWatchedLocalList(updated);
  return updated;
}
