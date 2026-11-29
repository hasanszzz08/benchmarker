import { NextRequest, NextResponse } from "next/server";
import { fetchAllUrlsInParallel } from "@/lib/scraper";
import {
  buildCompetitorAnalysisPrompt,
  validateAndSanitizeAnalysisResponse,
} from "@/lib/ai/sanitizer";
import { runAnalysisWithFallback } from "@/lib/ai/providers";
import { runConsensusAnalysis } from "@/lib/ai/consensus";
import { saveReportToSupabase } from "@/lib/supabase";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { AnalysisRequest, LLMProvider, ProviderPerspective } from "@/types";

// Vercel serverless function configuration (up to 60s max execution time)
export const maxDuration = 60;
export const dynamic = "force-dynamic";
export const revalidate = 0;

const VALID_PROVIDERS: LLMProvider[] = [
  "auto",
  "consensus",
  "gemini",
  "anthropic",
  "openai",
];

const PROVIDER_LABELS: Record<string, string> = {
  gemini: "Gemini",
  anthropic: "Claude",
  openai: "OpenAI",
};

export async function POST(req: NextRequest) {
  const requestStartMs = Date.now();
  const requestDeadlineMs = requestStartMs + 58000;

  try {
    const { user, supabase: userClient } = await getAuthenticatedUser();
    const body = (await req.json()) as AnalysisRequest;
    const { userUrl, userDescription, competitorUrls, provider, llmConfig } = body;

    if (!userUrl || typeof userUrl !== "string" || userUrl.trim() === "") {
      return NextResponse.json(
        { error: "Your product URL is required." },
        { status: 400 }
      );
    }

    if (
      !competitorUrls ||
      !Array.isArray(competitorUrls) ||
      competitorUrls.length === 0
    ) {
      return NextResponse.json(
        { error: "At least one competitor URL is required (up to 3)." },
        { status: 400 }
      );
    }

    const filteredCompetitorUrls = competitorUrls
      .map((u) => (typeof u === "string" ? u.trim() : ""))
      .filter((u) => u.length > 0)
      .slice(0, 3);

    if (filteredCompetitorUrls.length === 0) {
      return NextResponse.json(
        { error: "Please provide between 1 and 3 valid competitor URLs." },
        { status: 400 }
      );
    }

    const rawProvider = provider || llmConfig?.provider || "auto";
    const preferredProvider: LLMProvider = VALID_PROVIDERS.includes(rawProvider)
      ? rawProvider
      : "auto";

    console.log(
      `[API /api/analyze] Parallel scrape started: User=${userUrl}, Competitors=${filteredCompetitorUrls.join(
        ", "
      )}, Mode/Provider=${preferredProvider}`
    );

    // Parallel fetch via Jina Reader using Promise.all
    const allUrlsToScrape = [userUrl.trim(), ...filteredCompetitorUrls];
    const scrapedResults = await fetchAllUrlsInParallel(allUrlsToScrape);
    const [userScraped, ...competitorScraped] = scrapedResults;

    console.log(
      `[API /api/analyze] Scraping completed in ${Date.now() - requestStartMs}ms.`
    );

    const prompt = buildCompetitorAnalysisPrompt(
      userUrl.trim(),
      userDescription?.trim(),
      userScraped,
      competitorScraped
    );

    if (preferredProvider === "consensus") {
      const consensusRes = await runConsensusAnalysis(prompt, {
        llmConfig,
        deadlineMs: requestDeadlineMs,
        userUrl: userUrl.trim(),
        userScraped,
        competitorScraped,
      });

      const saved = await saveReportToSupabase({
        userUrl: userUrl.trim(),
        competitorUrls: filteredCompetitorUrls,
        providerMode: preferredProvider,
        consensusConfidence: consensusRes.consensusConfidence,
        reportData: consensusRes.data,
        userId: user?.id ?? null,
        userClient,
      });

      const finalConsensusData = saved
        ? { ...consensusRes.data, share_slug: saved.slug, share_url: saved.shareUrl }
        : consensusRes.data;

      return NextResponse.json(
        {
          success: true,
          data: finalConsensusData,
          shareUrl: saved?.shareUrl,
          savedToCloud: Boolean(saved),
          mode: consensusRes.mode,
          providersUsed: consensusRes.providersUsed,
          consensusConfidence: consensusRes.consensusConfidence,
          providerBreakdown: consensusRes.providerBreakdown,
          notice: consensusRes.notice,
          metadata: {
            userDomain: userScraped.domain,
            competitorDomains: competitorScraped.map((c) => c.domain),
            providerUsed: finalConsensusData.provider_used,
            providersUsed: consensusRes.providersUsed,
            modelUsed: consensusRes.modelUsed,
            consensusConfidence: consensusRes.consensusConfidence,
            fallbackTriggered: finalConsensusData.fallback_triggered,
            shareUrl: saved?.shareUrl,
            scrapedAt: new Date().toISOString(),
          },
        },
        { status: 200 }
      );
    }

    const { data: rawPayload, providerUsed, modelUsed, fallbackTriggered } =
      await runAnalysisWithFallback(prompt, preferredProvider, {
        llmConfig,
        deadlineMs: requestDeadlineMs,
      });

    const sanitized = validateAndSanitizeAnalysisResponse(
      rawPayload,
      userUrl.trim(),
      userScraped,
      competitorScraped
    );

    const singleBreakdown: Record<string, ProviderPerspective> = {
      [providerUsed]: {
        provider: providerUsed,
        label: PROVIDER_LABELS[providerUsed] || providerUsed,
        modelUsed,
        cpm_user_total: sanitized.cpm_scores.totals.user_total,
        white_space_opportunity:
          sanitized.visual_analytics?.strategic_insights.white_space_opportunity || "",
        biggest_threat:
          sanitized.visual_analytics?.strategic_insights.biggest_threat || "",
        top_3_moves: sanitized.visual_analytics?.strategic_insights.top_3_moves || [],
        battlecards: sanitized.battlecards,
      },
    };

    const baseAnalysis = {
      ...sanitized,
      mode: "single" as const,
      provider_used: providerUsed,
      providers_used: [providerUsed],
      model_used: modelUsed,
      fallback_triggered: fallbackTriggered,
      provider_breakdown: singleBreakdown,
    };

    const saved = await saveReportToSupabase({
      userUrl: userUrl.trim(),
      competitorUrls: filteredCompetitorUrls,
      providerMode: preferredProvider,
      reportData: baseAnalysis,
      userId: user?.id ?? null,
      userClient,
    });

    const analysis = saved
      ? { ...baseAnalysis, share_slug: saved.slug, share_url: saved.shareUrl }
      : baseAnalysis;

    return NextResponse.json(
      {
        success: true,
        data: analysis,
        shareUrl: saved?.shareUrl,
        savedToCloud: Boolean(saved),
        mode: "single",
        providersUsed: [providerUsed],
        providerBreakdown: singleBreakdown,
        metadata: {
          userDomain: userScraped.domain,
          competitorDomains: competitorScraped.map((c) => c.domain),
          providerUsed,
          modelUsed,
          fallbackTriggered,
          shareUrl: saved?.shareUrl,
          scrapedAt: new Date().toISOString(),
        },
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("[API /api/analyze Error]:", error);
    const message =
      error instanceof Error ? error.message : "An unexpected server error occurred.";
    return NextResponse.json(
      {
        error: message,
      },
      { status: 500 }
    );
  }
}
