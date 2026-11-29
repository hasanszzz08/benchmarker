import { createClient, SupabaseClient } from "@supabase/supabase-js";
import crypto from "crypto";
import { createSupabaseServerClient, isSupabaseServerAuthConfigured } from "@/lib/supabase/server";
import { AnalysisResponse, WatchedCompetitor } from "@/types";

export interface SavedCloudReportRecord {
  id: string;
  user_id?: string | null;
  slug: string;
  user_url: string;
  competitor_urls: string[];
  provider_mode: string;
  consensus_confidence: number | null;
  report_data: AnalysisResponse;
  created_at: string;
}

export interface SupabaseAuthContext {
  userId?: string;
  userClient?: SupabaseClient | null;
}

/**
 * Checks whether Supabase is configured (either Service Role or Auth Anon key).
 */
export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return Boolean(url && (serviceKey || anonKey));
}

export function isSupabaseServiceConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

/**
 * Lazily initializes a service-role Supabase client (for cron & anonymous slug sharing).
 * Returns null cleanly when env vars are missing.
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
 * Uses userClient + attaches user_id when signed in; falls back to service role for guest share links.
 */
export async function saveReportToSupabase(params: {
  userUrl: string;
  competitorUrls: string[];
  providerMode: string;
  consensusConfidence?: number;
  reportData: AnalysisResponse;
  userId?: string | null;
  userClient?: SupabaseClient | null;
}): Promise<{ id?: string; slug: string; shareUrl: string } | null> {
  const client =
    params.userId && params.userClient
      ? params.userClient
      : getSupabaseClient();
  if (!client) return null;

  const slug = generateReportSlug(params.reportData.user_product?.name || "report");
  const shareUrl = `/report/${slug}`;
  const enrichedPayload: AnalysisResponse = {
    ...params.reportData,
    share_slug: slug,
    share_url: shareUrl,
  };

  try {
    const baseRow = {
      slug,
      user_url: params.userUrl,
      competitor_urls: params.competitorUrls,
      provider_mode: params.providerMode,
      consensus_confidence:
        typeof params.consensusConfidence === "number"
          ? Math.round(params.consensusConfidence)
          : null,
      report_data: enrichedPayload,
      ...(params.userId ? { user_id: params.userId } : {}),
    };

    const { data, error } = await client
      .from("reports")
      .insert(baseRow)
      .select("id")
      .maybeSingle();

    if (error) {
      console.warn("[Supabase saveReport error]:", error.message);
      return null;
    }

    return { id: data?.id as string | undefined, slug, shareUrl };
  } catch (err: unknown) {
    console.warn("[Supabase saveReport exception]:", (err as Error).message);
    return null;
  }
}

/**
 * Fetches a saved shared report by slug from Supabase `reports`.
 * Works publicly via Service Role or Anon SSR client (backed by public slug SELECT RLS).
 */
export async function getReportBySlug(
  slug: string
): Promise<SavedCloudReportRecord | null> {
  if (!slug?.trim()) return null;

  const client =
    getSupabaseClient() || (await createSupabaseServerClient());
  if (!client) return null;

  try {
    const { data, error } = await client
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
 * Fetches saved cloud reports owned by an authenticated user.
 */
export async function listUserReports(params: {
  userId: string;
  userClient: SupabaseClient;
}): Promise<SavedCloudReportRecord[]> {
  try {
    const { data, error } = await params.userClient
      .from("reports")
      .select(
        "id, user_id, slug, user_url, competitor_urls, provider_mode, consensus_confidence, report_data, created_at"
      )
      .eq("user_id", params.userId)
      .order("created_at", { ascending: false })
      .limit(30);

    if (error || !data) {
      console.warn("[Supabase listUserReports]:", error?.message);
      return [];
    }

    return data as SavedCloudReportRecord[];
  } catch {
    return [];
  }
}

/**
 * Deletes a report owned by the authenticated user (scoped by id + user_id and RLS).
 */
export async function deleteUserReport(params: {
  id: string;
  userId: string;
  userClient: SupabaseClient;
}): Promise<{ deleted: boolean; error?: string }> {
  try {
    const { data, error } = await params.userClient
      .from("reports")
      .delete()
      .eq("id", params.id)
      .eq("user_id", params.userId)
      .select("id");

    if (error) {
      return { deleted: false, error: error.message };
    }

    return { deleted: Array.isArray(data) && data.length > 0 };
  } catch (err: unknown) {
    return {
      deleted: false,
      error: err instanceof Error ? err.message : "Delete failed",
    };
  }
}

/**
 * Lists watched competitors.
 * When Auth is configured and visitor is unauthenticated, refuses cross-tenant leakage
 * and signals `requiresAuth: true` so the client gracefully uses localStorage.
 */
export async function listWatchedCompetitors(
  auth?: SupabaseAuthContext
): Promise<{
  configured: boolean;
  requiresAuth?: boolean;
  competitors: WatchedCompetitor[];
}> {
  const authConfigured = isSupabaseServerAuthConfigured();

  if (auth?.userId && auth?.userClient) {
    try {
      const { data, error } = await auth.userClient
        .from("watched_competitors")
        .select(
          "id, user_id, url, last_content_hash, last_change_summary, last_checked_at, alert_email, created_at"
        )
        .eq("user_id", auth.userId)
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

  // If Supabase Auth is configured and visitor is logged out, degrade to guest localStorage
  if (authConfigured) {
    return { configured: false, requiresAuth: true, competitors: [] };
  }

  // Legacy single-tenant fallback if only Service Role Key is set without Auth
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { configured: false, competitors: [] };
  }

  try {
    const { data, error } = await supabase
      .from("watched_competitors")
      .select(
        "id, user_id, url, last_content_hash, last_change_summary, last_checked_at, alert_email, created_at"
      )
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
 * Lists full watched rows including `last_snapshot` (server-side only for diffing).
 * Cron jobs call without `auth` (using Service Role across all users); manual dashboard
 * checks pass `auth` to strictly scope to the signed-in user.
 */
export async function listWatchedCompetitorsWithSnapshots(
  auth?: SupabaseAuthContext
): Promise<{
  configured: boolean;
  competitors: WatchedCompetitor[];
}> {
  if (auth?.userId && auth?.userClient) {
    try {
      const { data, error } = await auth.userClient
        .from("watched_competitors")
        .select("*")
        .eq("user_id", auth.userId)
        .order("created_at", { ascending: false });

      if (error || !data) {
        return { configured: true, competitors: [] };
      }
      return { configured: true, competitors: data as WatchedCompetitor[] };
    } catch {
      return { configured: true, competitors: [] };
    }
  }

  if (isSupabaseServerAuthConfigured() && auth) {
    // Manual check triggered by logged-out guest -> use client-supplied fallback items
    return { configured: false, competitors: [] };
  }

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
 * Uses explicit select-then-update/insert scoped by `user_id` + `url` so partial unique indexes work cleanly.
 */
export async function upsertWatchedCompetitor(params: {
  url: string;
  lastContentHash: string | null;
  lastSnapshot: string | null;
  lastChangeSummary?: string | null;
  alertEmail?: string | null;
  userId?: string;
  userClient?: SupabaseClient | null;
}): Promise<{ configured: boolean; item: WatchedCompetitor | null }> {
  const nowIso = new Date().toISOString();
  const fallbackItem: WatchedCompetitor = {
    url: params.url,
    last_content_hash: params.lastContentHash,
    last_snapshot: params.lastSnapshot,
    last_change_summary: params.lastChangeSummary ?? null,
    last_checked_at: nowIso,
    alert_email: params.alertEmail ?? null,
  };

  const authConfigured = isSupabaseServerAuthConfigured();
  const client =
    params.userId && params.userClient
      ? params.userClient
      : authConfigured
      ? null
      : getSupabaseClient();

  if (!client) {
    return { configured: false, item: fallbackItem };
  }

  try {
    let existingQuery = client
      .from("watched_competitors")
      .select("id")
      .eq("url", params.url);

    existingQuery = params.userId
      ? existingQuery.eq("user_id", params.userId)
      : existingQuery.is("user_id", null);

    const { data: existing } = await existingQuery.maybeSingle();

    const payload = {
      url: params.url,
      last_content_hash: params.lastContentHash,
      last_snapshot: params.lastSnapshot,
      ...(params.lastChangeSummary !== undefined
        ? { last_change_summary: params.lastChangeSummary }
        : {}),
      ...(params.alertEmail !== undefined
        ? { alert_email: params.alertEmail }
        : {}),
      ...(params.userId ? { user_id: params.userId } : {}),
      last_checked_at: nowIso,
    };

    const query = existing?.id
      ? client
          .from("watched_competitors")
          .update(payload)
          .eq("id", existing.id)
      : client.from("watched_competitors").insert(payload);

    const { data, error } = await query
      .select(
        "id, user_id, url, last_content_hash, last_change_summary, last_checked_at, alert_email, created_at"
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
  id?: string;
  url: string;
  userId?: string | null;
  userClient?: SupabaseClient | null;
  lastContentHash?: string;
  lastSnapshot?: string;
  lastChangeSummary?: string;
}): Promise<boolean> {
  const client =
    params.userId && params.userClient
      ? params.userClient
      : getSupabaseClient();
  if (!client) return false;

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

    let query = client.from("watched_competitors").update(updateFields);
    if (params.id) {
      query = query.eq("id", params.id);
    } else {
      query = query.eq("url", params.url);
    }
    if (params.userId && params.userClient) {
      query = query.eq("user_id", params.userId);
    }

    const { error } = await query;
    return !error;
  } catch {
    return false;
  }
}

export async function removeWatchedCompetitor(
  url: string,
  auth?: SupabaseAuthContext
): Promise<boolean> {
  const authConfigured = isSupabaseServerAuthConfigured();
  const client =
    auth?.userId && auth?.userClient
      ? auth.userClient
      : authConfigured
      ? null
      : getSupabaseClient();

  if (!client) return true;

  try {
    let query = client.from("watched_competitors").delete().eq("url", url);
    if (auth?.userId) {
      query = query.eq("user_id", auth.userId);
    }
    const { error } = await query;
    return !error;
  } catch {
    return false;
  }
}
