import { analyzeCompetitors } from "@/lib/llm";
import {
  AnalysisResponse,
  LLMConfigOverride,
  ScrapedPageResult,
} from "@/types";

/**
 * Backwards-compatible wrapper that routes analysis through the unified multi-provider
 * LLM engine (Gemini, Claude/Anthropic, and OpenAI-compatible endpoints).
 */
export async function analyzeCompetitorsWithGemini(
  userUrl: string,
  userDescription: string | undefined,
  userScraped: ScrapedPageResult,
  competitorScraped: ScrapedPageResult[],
  llmConfig?: LLMConfigOverride,
  deadlineMs?: number
): Promise<AnalysisResponse> {
  return analyzeCompetitors(
    userUrl,
    userDescription,
    userScraped,
    competitorScraped,
    llmConfig,
    deadlineMs
  );
}
