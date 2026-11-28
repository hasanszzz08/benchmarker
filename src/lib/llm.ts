import {
  getProviderStatusAndModels,
  runAnalysisWithFallback,
} from "@/lib/ai/providers";
import { runConsensusAnalysis } from "@/lib/ai/consensus";
import {
  buildCompetitorAnalysisPrompt,
  parseStrictJsonResponse,
  validateAndSanitizeAnalysisResponse,
} from "@/lib/ai/sanitizer";
import { AnalysisResponse, LLMConfigOverride, ScrapedPageResult } from "@/types";

export { getProviderStatusAndModels, validateAndSanitizeAnalysisResponse };
export const extractJsonFromText = parseStrictJsonResponse;

export async function analyzeCompetitors(
  userUrl: string,
  userDescription: string | undefined,
  userScraped: ScrapedPageResult,
  competitorScraped: ScrapedPageResult[],
  override?: LLMConfigOverride,
  deadlineMs: number = Date.now() + 45000
): Promise<AnalysisResponse> {
  const prompt = buildCompetitorAnalysisPrompt(
    userUrl,
    userDescription,
    userScraped,
    competitorScraped
  );

  const preferredProvider = override?.provider || "auto";
  if (preferredProvider === "consensus") {
    const consensusRes = await runConsensusAnalysis(prompt, {
      llmConfig: override,
      deadlineMs,
      userUrl,
      userScraped,
      competitorScraped,
    });
    return consensusRes.data;
  }

  const { data, providerUsed, modelUsed, fallbackTriggered } =
    await runAnalysisWithFallback(prompt, preferredProvider, {
      llmConfig: override,
      deadlineMs,
    });

  return {
    ...validateAndSanitizeAnalysisResponse(
      data,
      userUrl,
      userScraped,
      competitorScraped
    ),
    provider_used: providerUsed,
    model_used: modelUsed,
    fallback_triggered: fallbackTriggered,
  };
}
