import crypto from "crypto";
import { scrapeUrl } from "@/lib/scraper";
import { generateCompetitorDiffSummary } from "@/lib/ai/providers";
import {
  listWatchedCompetitorsWithSnapshots,
  SupabaseAuthContext,
  updateWatchedCompetitorDiff,
} from "@/lib/supabase";
import { WatchedCompetitor } from "@/types";

export interface ChangeCheckItemResult {
  url: string;
  changed: boolean;
  scrapeSuccess: boolean;
  summary: string | null;
  lastCheckedAt: string;
  newHash?: string;
  newSnapshot?: string;
}

export function computeContentHash(content: string): string {
  const normalized = content.replace(/\s+/g, " ").trim();
  return crypto.createHash("sha256").update(normalized).digest("hex");
}

/**
 * Checks either Supabase `watched_competitors` rows or client-supplied fallback items
 * for messaging/pricing shifts via Jina Reader (truncated to 5,000 chars).
 */
export async function checkWatchedCompetitors(
  fallbackItems?: Array<{
    url: string;
    last_content_hash?: string | null;
    last_snapshot?: string | null;
  }>,
  auth?: SupabaseAuthContext
): Promise<{
  configured: boolean;
  checkedCount: number;
  changedCount: number;
  results: ChangeCheckItemResult[];
}> {
  const { configured, competitors } = await listWatchedCompetitorsWithSnapshots(
    auth
  );

  const targets: WatchedCompetitor[] = configured
    ? competitors
    : (fallbackItems || []).map((item) => ({
        url: item.url,
        last_content_hash: item.last_content_hash ?? null,
        last_snapshot: item.last_snapshot ?? null,
        last_change_summary: null,
        last_checked_at: null,
      }));

  if (targets.length === 0) {
    return {
      configured,
      checkedCount: 0,
      changedCount: 0,
      results: [],
    };
  }

  const results: ChangeCheckItemResult[] = [];
  const batchSize = 3;

  for (let i = 0; i < targets.length; i += batchSize) {
    const chunk = targets.slice(i, i + batchSize);
    const chunkResults = await Promise.all(
      chunk.map(async (item): Promise<ChangeCheckItemResult> => {
        const nowIso = new Date().toISOString();
        const scraped = await scrapeUrl(item.url, 8000);

        if (!scraped.success) {
          if (configured) {
            await updateWatchedCompetitorDiff({
              id: item.id,
              url: item.url,
              userId: auth?.userId ?? item.user_id,
              userClient: auth?.userClient,
            });
          }
          return {
            url: item.url,
            changed: false,
            scrapeSuccess: false,
            summary: item.last_change_summary || null,
            lastCheckedAt: nowIso,
          };
        }

        const newHash = computeContentHash(scraped.content);
        const hasBaseline = Boolean(item.last_content_hash);
        const changed = hasBaseline && newHash !== item.last_content_hash;

        if (!hasBaseline) {
          const initialSummary = "Baseline snapshot captured and monitoring active.";
          if (configured) {
            await updateWatchedCompetitorDiff({
              id: item.id,
              url: item.url,
              userId: auth?.userId ?? item.user_id,
              userClient: auth?.userClient,
              lastContentHash: newHash,
              lastSnapshot: scraped.content,
              lastChangeSummary: initialSummary,
            });
          }
          return {
            url: item.url,
            changed: false,
            scrapeSuccess: true,
            summary: initialSummary,
            lastCheckedAt: nowIso,
            newHash,
            newSnapshot: scraped.content,
          };
        }

        if (changed) {
          const diffSummary = await generateCompetitorDiffSummary(
            item.url,
            item.last_snapshot || "",
            scraped.content
          );
          if (configured) {
            await updateWatchedCompetitorDiff({
              id: item.id,
              url: item.url,
              userId: auth?.userId ?? item.user_id,
              userClient: auth?.userClient,
              lastContentHash: newHash,
              lastSnapshot: scraped.content,
              lastChangeSummary: diffSummary,
            });
          }
          return {
            url: item.url,
            changed: true,
            scrapeSuccess: true,
            summary: diffSummary,
            lastCheckedAt: nowIso,
            newHash,
            newSnapshot: scraped.content,
          };
        }

        if (configured) {
          await updateWatchedCompetitorDiff({
            id: item.id,
            url: item.url,
            userId: auth?.userId ?? item.user_id,
            userClient: auth?.userClient,
          });
        }

        return {
          url: item.url,
          changed: false,
          scrapeSuccess: true,
          summary: item.last_change_summary || null,
          lastCheckedAt: nowIso,
          newHash,
        };
      })
    );
    results.push(...chunkResults);
  }

  return {
    configured,
    checkedCount: results.length,
    changedCount: results.filter((r) => r.changed).length,
    results,
  };
}
