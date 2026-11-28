import { NextRequest, NextResponse } from "next/server";
import { fetchAllUrlsInParallel } from "@/lib/scraper";
import { analyzeCompetitors } from "@/lib/llm";
import { AnalysisRequest } from "@/types";

// Vercel serverless function configuration (up to 60s max execution time)
export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const requestStartMs = Date.now();
  const requestDeadlineMs = requestStartMs + 56000;

  try {
    const body = (await req.json()) as AnalysisRequest;
    const { userUrl, userDescription, competitorUrls, llmConfig } = body;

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
      .slice(0, 3); // Maximum 3 competitors

    if (filteredCompetitorUrls.length === 0) {
      return NextResponse.json(
        { error: "Please provide between 1 and 3 valid competitor URLs." },
        { status: 400 }
      );
    }

    console.log(
      `[API /api/analyze] Starting parallel scraping for: User=${userUrl}, Competitors=${filteredCompetitorUrls.join(
        ", "
      )}`
    );

    // Parallel fetch via Jina Reader using Promise.all
    const allUrlsToScrape = [userUrl.trim(), ...filteredCompetitorUrls];
    const scrapedResults = await fetchAllUrlsInParallel(allUrlsToScrape);

    const [userScraped, ...competitorScraped] = scrapedResults;

    console.log(
      `[API /api/analyze] Scraping completed in ${Date.now() - requestStartMs}ms. User Scraped Success=${userScraped.success}. Competitors=${competitorScraped
        .map((c) => `${c.domain}:${c.success}`)
        .join(", ")}`
    );

    // Send extracted content to configured AI provider (Claude, OpenAI-compatible gateway, or Gemini)
    const analysis = await analyzeCompetitors(
      userUrl.trim(),
      userDescription?.trim(),
      userScraped,
      competitorScraped,
      llmConfig,
      requestDeadlineMs
    );

    return NextResponse.json(
      {
        success: true,
        data: analysis,
        metadata: {
          userDomain: userScraped.domain,
          competitorDomains: competitorScraped.map((c) => c.domain),
          providerUsed: analysis.provider_used,
          modelUsed: analysis.model_used,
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
