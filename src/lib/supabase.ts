import { createClient, SupabaseClient } from "@supabase/supabase-js";
import crypto from "crypto";
import { AnalysisResponse, WatchedCompetitor } from "@/types";

export interface SavedCloudReportRecord {
  id: string;
  slug: string;
  user_url: string;
  competitor_urls: string[];
  provider_mode: string;
  consensus_confidence: number | null;
  report_data: AnalysisResponse;
  created_at: string;
}

/**
 * Checks whether both Supabase URL and Service Role Key are configured.
 */
export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

/**
 * Lazily initializes a server-side Supabase client.
 * Returns null when env vars are missing so BenchMarkr degrades gracefully to localStorage.
 */
export function getSupabaseClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceKey) {
    return null;
  }

  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

function generateReportSlug(productName: string): string {
  const cleanPrefix = productName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 20);
  const rand = crypto.randomBytes(4).toString("hex");
  return cleanPrefix ? `${cleanPrefix}-${rand}` : `report-${rand}`;
}

/**
 * Persists a generated report in Supabase `reports` when configured.
 * Returns `{ slug, shareUrl }` or null on fallback/unconfigured mode.
 */
export async function saveReportToSupabase(params: {
  userUrl: string;
  competitorUrls: string[];
  providerMode: string;
  consensusConfidence?: number;
  reportData: AnalysisResponse;
}): Promise<{ slug: string; shareUrl: string } | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const slug = generateReportSlug(params.reportData.user_product?.name || "report");
  const shareUrl = `/report/${slug}`;
  const enrichedPayload: AnalysisResponse = {
    ...params.reportData,
    share_slug: slug,
    share_url: shareUrl,
  };

  try {
    const { error } = await supabase.from("reports").insert({
      slug,
      user_url: params.userUrl,
      competitor_urls: params.competitorUrls,
      provider_mode: params.providerMode,
      consensus_confidence:
        typeof params.consensusConfidence === "number"
          ? Math.round(params.consensusConfidence)
          : null,
      report_data: enrichedPayload,
    });

    if (error) {
      console.warn("[Supabase saveReport error]:", error.message);
      return null;
    }

    return { slug, shareUrl };
  } catch (err: unknown) {
    console.warn("[Supabase saveReport exception]:", (err as Error).message);
    return null;
  }
}

/**
 * Fetches a saved shared report by slug from Supabase `reports`.
 */
export async function getReportBySlug(
  slug: string
): Promise<SavedCloudReportRecord | null> {
  const supabase = getSupabaseClient();
  if (!supabase || !slug?.trim()) return null;

  try {
    const { data, error } = await supabase
      .from("reports")
      .select("*")
      .eq("slug", slug.trim())
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    return data as SavedCloudReportRecord;
  } catch {
    return null;
  }
}

/**
 * Lists all watched competitors ordered by most recently checked.
 */
export async function listWatchedCompetitors(): Promise<{
  configured: boolean;
  competitors: WatchedCompetitor[];
}> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { configured: false, competitors: [] };
  }

  try {
    const { data, error } = await supabase
      .from("watched_competitors")
      .select(
        "id, url, last_content_hash, last_change_summary, last_checked_at, alert_email, created_at"
      )
      .order("created_at", { ascending: false });

    if (error || !data) {
      console.warn("[Supabase listWatchedCompetitors]:", error?.message);
      return { configured: true, competitors: [] };
    }

    return { configured: true, competitors: data as WatchedCompetitor[] };
  } catch {
    return { configured: true, competitors: [] };
  }
}

/**
 * Lists full watched rows including `last_snapshot` (server-side only for diffing).
 */
export async function listWatchedCompetitorsWithSnapshots(): Promise<{
  configured: boolean;
  competitors: WatchedCompetitor[];
}> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { configured: false, competitors: [] };
  }

  try {
    const { data, error } = await supabase
      .from("watched_competitors")
      .select("*")
      .order("created_at", { ascending: false });

    if (error || !data) {
      return { configured: true, competitors: [] };
    }
    return { configured: true, competitors: data as WatchedCompetitor[] };
  } catch {
    return { configured: true, competitors: [] };
  }
}

/**
 * Upserts a competitor URL + initial hash/snapshot into `watched_competitors`.
 */
export async function upsertWatchedCompetitor(params: {
  url: string;
  lastContentHash: string | null;
  lastSnapshot: string | null;
  lastChangeSummary?: string | null;
  alertEmail?: string | null;
}): Promise<{ configured: boolean; item: WatchedCompetitor | null }> {
  const supabase = getSupabaseClient();
  const nowIso = new Date().toISOString();

  if (!supabase) {
    return {
      configured: false,
      item: {
        url: params.url,
        last_content_hash: params.lastContentHash,
        last_snapshot: params.lastSnapshot,
        last_change_summary: params.lastChangeSummary ?? null,
        last_checked_at: nowIso,
        alert_email: params.alertEmail ?? null,
      },
    };
  }

  try {
    const { data, error } = await supabase
      .from("watched_competitors")
      .upsert(
        {
          url: params.url,
          last_content_hash: params.lastContentHash,
          last_snapshot: params.lastSnapshot,
          ...(params.lastChangeSummary !== undefined
            ? { last_change_summary: params.lastChangeSummary }
            : {}),
          ...(params.alertEmail !== undefined ? { alert_email: params.alertEmail } : {}),
          last_checked_at: nowIso,
        },
        { onConflict: "url" }
      )
      .select(
        "id, url, last_content_hash, last_change_summary, last_checked_at, alert_email, created_at"
      )
      .single();

    if (error) {
      console.warn("[Supabase upsertWatchedCompetitor]:", error.message);
      return { configured: true, item: null };
    }

    return { configured: true, item: data as WatchedCompetitor };
  } catch {
    return { configured: true, item: null };
  }
}

export async function updateWatchedCompetitorDiff(params: {
  url: string;
  lastContentHash?: string;
  lastSnapshot?: string;
  lastChangeSummary?: string;
}): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;

  try {
    const updateFields: Record<string, unknown> = {
      last_checked_at: new Date().toISOString(),
    };
    if (params.lastContentHash !== undefined) {
      updateFields.last_content_hash = params.lastContentHash;
    }
    if (params.lastSnapshot !== undefined) {
      updateFields.last_snapshot = params.lastSnapshot;
    }
    if (params.lastChangeSummary !== undefined) {
      updateFields.last_change_summary = params.lastChangeSummary;
    }

    const { error } = await supabase
      .from("watched_competitors")
      .update(updateFields)
      .eq("url", params.url);

    return !error;
  } catch {
    return false;
  }
}

export async function removeWatchedCompetitor(url: string): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return true;

  try {
    const { error } = await supabase
      .from("watched_competitors")
      .delete()
      .eq("url", url);
    return !error;
  } catch {
    return false;
  }
}
