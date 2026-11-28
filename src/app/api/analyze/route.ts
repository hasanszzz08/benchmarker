import { NextRequest, NextResponse } from "next/server";
import { fetchAllUrlsInParallel } from "@/lib/scraper";
import {
  buildCompetitorAnalysisPrompt,
  validateAndSanitizeAnalysisResponse,
} from "@/lib/ai/sanitizer";
import { runAnalysisWithFallback } from "@/lib/ai/providers";
import { AnalysisRequest, LLMProvider } from "@/types";

// Vercel serverless function configuration (up to 60s max execution time)
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const VALID_PROVIDERS: LLMProvider[] = ["auto", "gemini", "anthropic", "openai"];

export async function POST(req: NextRequest) {
  const requestStartMs = Date.now();
  const requestDeadlineMs = requestStartMs + 56000;

  try {
    const body = (await req.json()) as AnalysisRequest;
    const { userUrl, userDescription, competitorUrls, provider, llmConfig } = body;

    // Validate inputs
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
      )}, Provider=${preferredProvider}`
    );

    // Parallel fetch via Jina Reader using Promise.all
    const allUrlsToScrape = [userUrl.trim(), ...filteredCompetitorUrls];
    const scrapedResults = await fetchAllUrlsInParallel(allUrlsToScrape);
    const [userScraped, ...competitorScraped] = scrapedResults;

    console.log(
      `[API /api/analyze] Scraping completed in ${Date.now() - requestStartMs}ms.`
    );

    // Build shared prompt & execute unified Multi-AI router with automatic fallback
    const prompt = buildCompetitorAnalysisPrompt(
      userUrl.trim(),
      userDescription?.trim(),
      userScraped,
      competitorScraped
    );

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

    const analysis = {
      ...sanitized,
      provider_used: providerUsed,
      model_used: modelUsed,
      fallback_triggered: fallbackTriggered,
    };

    return NextResponse.json(
      {
        success: true,
        data: analysis,
        metadata: {
          userDomain: userScraped.domain,
          competitorDomains: competitorScraped.map((c) => c.domain),
          providerUsed,
          modelUsed,
          fallbackTriggered,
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
