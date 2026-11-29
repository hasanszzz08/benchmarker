import {
  AIProviderId,
  AnalysisResponse,
  Battlecard,
  BlueOceanFactor,
  ComparisonFeature,
  CompetitorCategory,
  CompetitorProfile,
  CPMFactor,
  FeatureStatus,
  LLMConfigOverride,
  PositioningPoint,
  ProviderPerspective,
  ScrapedPageResult,
  StrategicMove,
} from "@/types";
import {
  getConfiguredProviders,
  getEnvCredentials,
  runAnthropicWithMeta,
  runGeminiWithMeta,
  runOpenAIWithMeta,
} from "@/lib/ai/providers";
import {
  BenchMarkrRawPayload,
  validateAndSanitizeAnalysisResponse,
} from "@/lib/ai/sanitizer";
import { ensureVisualAnalytics } from "@/lib/visual-analytics";
import { ensureFrameworks } from "@/lib/ai/frameworks";

export interface ProviderSuccessEntry {
  provider: AIProviderId;
  label: string;
  modelUsed: string;
  raw: BenchMarkrRawPayload;
  normalized?: AnalysisResponse;
}

export interface ConsensusRunOptions {
  llmConfig?: LLMConfigOverride;
  deadlineMs?: number;
  userUrl?: string;
  userScraped?: ScrapedPageResult;
  competitorScraped?: ScrapedPageResult[];
}

export interface ConsensusRunResult {
  data: AnalysisResponse;
  mode: "consensus" | "single";
  providersUsed: AIProviderId[];
  modelUsed: string;
  consensusConfidence?: number;
  providerBreakdown: Record<string, ProviderPerspective>;
  notice?: string;
}

const PROVIDER_LABELS: Record<AIProviderId, string> = {
  gemini: "Gemini",
  anthropic: "Claude",
  openai: "OpenAI",
};

function round1(value: number): number {
  return Number(value.toFixed(1));
}

function round2(value: number): number {
  return Number(value.toFixed(2));
}

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 3)
  );
}

/**
 * Aligns an item in candidateList to a canonical label using token overlap,
 * falling back cleanly to positional index when names diverge.
 */
function findMatchingItem<T>(
  targetLabel: string,
  targetIdx: number,
  candidates: T[],
  getLabel: (item: T) => string,
  usedIndices: Set<number>
): T | undefined {
  const targetTokens = tokenize(targetLabel);
  let bestIdx = -1;
  let bestScore = 0;

  for (let i = 0; i < candidates.length; i++) {
    if (usedIndices.has(i)) continue;
    const candLabel = getLabel(candidates[i]);
    if (candLabel.toLowerCase().trim() === targetLabel.toLowerCase().trim()) {
      usedIndices.add(i);
      return candidates[i];
    }

    const candTokens = tokenize(candLabel);
    if (targetTokens.size === 0 || candTokens.size === 0) continue;

    let overlap = 0;
    targetTokens.forEach((t) => {
      if (candTokens.has(t)) overlap++;
    });
    const union = new Set([...targetTokens, ...candTokens]).size || 1;
    const jaccard = overlap / union;
    if (jaccard > bestScore && jaccard >= 0.25) {
      bestScore = jaccard;
      bestIdx = i;
    }
  }

  if (bestIdx !== -1) {
    usedIndices.add(bestIdx);
    return candidates[bestIdx];
  }

  if (!usedIndices.has(targetIdx) && candidates[targetIdx]) {
    usedIndices.add(targetIdx);
    return candidates[targetIdx];
  }

  for (let i = 0; i < candidates.length; i++) {
    if (!usedIndices.has(i)) {
      usedIndices.add(i);
      return candidates[i];
    }
  }

  return undefined;
}

/**
 * Majority vote across "Yes" | "No" | "Partial", breaking ties cleanly via ordinal midpoint.
 */
function majorityVoteStatus(votes: FeatureStatus[]): FeatureStatus {
  if (votes.length === 0) return "Partial";
  const counts: Record<FeatureStatus, number> = { Yes: 0, No: 0, Partial: 0 };
  for (const v of votes) {
    counts[v] = (counts[v] || 0) + 1;
  }

  const maxCount = Math.max(counts.Yes, counts.No, counts.Partial);
  const winners = (Object.keys(counts) as FeatureStatus[]).filter(
    (k) => counts[k] === maxCount
  );

  if (winners.length === 1) return winners[0];

  // Exact tie: Yes + No -> Partial; otherwise use ordinal rounded average
  const ordinal: Record<FeatureStatus, number> = { No: 0, Partial: 1, Yes: 2 };
  const avg =
    votes.reduce((acc, v) => acc + ordinal[v], 0) / (votes.length || 1);
  if (avg >= 1.45) return "Yes";
  if (avg <= 0.55) return "No";
  return "Partial";
}

function majorityVoteCategory(categories: CompetitorCategory[]): CompetitorCategory {
  if (categories.length === 0) return "Direct";
  const counts: Record<CompetitorCategory, number> = {
    Direct: 0,
    Indirect: 0,
    Emerging: 0,
  };
  for (const c of categories) {
    counts[c] = (counts[c] || 0) + 1;
  }
  const best = (Object.keys(counts) as CompetitorCategory[]).sort(
    (a, b) => counts[b] - counts[a]
  );
  return best[0];
}

function buildSelfNormalizedResponse(raw: BenchMarkrRawPayload): AnalysisResponse {
  const userUrl = raw.user_product?.url || "https://example.com";
  const fakeUserScraped: ScrapedPageResult = {
    url: userUrl,
    cleanUrl: userUrl,
    domain: raw.user_product?.name || "product",
    content: "",
    success: true,
  };
  const fakeComps: ScrapedPageResult[] = (raw.competitors || []).map((c) => ({
    url: c.url || "",
    cleanUrl: c.url || "",
    domain: c.name || c.url || "competitor",
    content: "",
    success: true,
  }));
  return validateAndSanitizeAnalysisResponse(raw, userUrl, fakeUserScraped, fakeComps);
}

function buildProviderPerspective(
  entry: ProviderSuccessEntry,
  normalized: AnalysisResponse
): ProviderPerspective {
  const visual = ensureVisualAnalytics(normalized);
  return {
    provider: entry.provider,
    label: entry.label,
    modelUsed: entry.modelUsed,
    cpm_user_total: normalized.cpm_scores.totals.user_total,
    white_space_opportunity: visual.strategic_insights.white_space_opportunity,
    biggest_threat: visual.strategic_insights.biggest_threat,
    top_3_moves: visual.strategic_insights.top_3_moves,
    battlecards: normalized.battlecards,
  };
}

function deduplicateStrings(items: string[], limit: number): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const clean = item.trim();
    const key = clean.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 48);
    if (clean && !seen.has(key)) {
      seen.add(key);
      out.push(clean);
      if (out.length >= limit) break;
    }
  }
  return out;
}

/**
 * Deterministically merges 1..3 normalized provider responses without extra LLM calls.
 */
export function mergeConsensusResults(
  entries: ProviderSuccessEntry[],
  sanitizeContext?: {
    userUrl: string;
    userScraped: ScrapedPageResult;
    competitorScraped: ScrapedPageResult[];
  },
  failedNotes?: string[]
): ConsensusRunResult {
  if (entries.length === 0) {
    throw new Error("No AI provider responses available for consensus merging.");
  }

  const normalizedList = entries.map((entry) =>
    sanitizeContext
      ? validateAndSanitizeAnalysisResponse(
          entry.raw,
          sanitizeContext.userUrl,
          sanitizeContext.userScraped,
          sanitizeContext.competitorScraped
        )
      : entry.normalized || buildSelfNormalizedResponse(entry.raw)
  );

  const providerBreakdown: Record<string, ProviderPerspective> = {};
  entries.forEach((entry, i) => {
    providerBreakdown[entry.provider] = buildProviderPerspective(
      entry,
      normalizedList[i]
    );
  });

  const providersUsed = entries.map((e) => e.provider);
  const modelUsedSummary = entries
    .map((e) => `${e.label}: ${e.modelUsed}`)
    .join(" | ");

  // Graceful single-provider fallback
  if (entries.length === 1) {
    const single = normalizedList[0];
    const singleNotice =
      failedNotes && failedNotes.length > 0
        ? `Consensus fallback: Only ${entries[0].label} succeeded (${failedNotes.join("; ")}). Showing single-model analysis.`
        : `Single-provider analysis returned by ${entries[0].label}. Configure 2+ AI keys to enable multi-model consensus.`;

    const enriched: AnalysisResponse = {
      ...single,
      mode: "single",
      provider_used: entries[0].provider,
      providers_used: providersUsed,
      model_used: entries[0].modelUsed,
      fallback_triggered: Boolean(failedNotes && failedNotes.length > 0),
      consensus_notice: singleNotice,
      provider_breakdown: providerBreakdown,
    };

    return {
      data: enriched,
      mode: "single",
      providersUsed,
      modelUsed: entries[0].modelUsed,
      providerBreakdown,
      notice: singleNotice,
    };
  }

  const anchor = normalizedList[0];

  // 1. Merge competitor profiles cleanly
  const mergedCompetitors: CompetitorProfile[] = anchor.competitors.map(
    (anchorComp, compIdx) => {
      const peerComps = normalizedList.map(
        (n) =>
          n.competitors.find(
            (c) =>
              c.url === anchorComp.url ||
              c.name.toLowerCase() === anchorComp.name.toLowerCase()
          ) ||
          n.competitors[compIdx] ||
          anchorComp
      );

      return {
        name: anchorComp.name,
        url: anchorComp.url,
        category: majorityVoteCategory(peerComps.map((c) => c.category)),
        target_icp: anchorComp.target_icp,
        positioning: anchorComp.positioning,
        pricing_model: anchorComp.pricing_model,
        strengths: deduplicateStrings(
          peerComps.flatMap((c) => c.strengths),
          4
        ),
        weaknesses: deduplicateStrings(
          peerComps.flatMap((c) => c.weaknesses),
          4
        ),
        winning_angle: anchorComp.winning_angle,
      };
    }
  );

  // 2. Comparison Matrix majority vote across 8 features
  const perModelMatrixUsed = normalizedList.map(() => new Set<number>());
  const mergedFeatures: ComparisonFeature[] = anchor.comparison_matrix.features
    .slice(0, 8)
    .map((anchorFeat, featIdx) => {
      const alignedFeatures = normalizedList.map((n, mIdx) => {
        if (mIdx === 0) return anchorFeat;
        return (
          findMatchingItem(
            anchorFeat.feature,
            featIdx,
            n.comparison_matrix.features,
            (f) => f.feature,
            perModelMatrixUsed[mIdx]
          ) || anchorFeat
        );
      });

      const userVotes = alignedFeatures.map((f) => f.user_product);
      const compStatuses: Record<string, FeatureStatus> = {};
      mergedCompetitors.forEach((comp) => {
        const compVotes = alignedFeatures.map(
          (f) => f.competitors[comp.name] || "Partial"
        );
        compStatuses[comp.name] = majorityVoteStatus(compVotes);
      });

      return {
        feature: anchorFeat.feature,
        category: anchorFeat.category,
        description: anchorFeat.description,
        user_product: majorityVoteStatus(userVotes),
        competitors: compStatuses,
        notes: anchorFeat.notes,
      };
    });

  // 3. CPM Mathematical Merging (weights normalized to 1.00, ratings rounded to 1 decimal)
  // & Consensus Confidence based on CPM rating standard deviation
  const perModelCpmUsed = normalizedList.map(() => new Set<number>());
  const alignedFactorRows = anchor.cpm_scores.factors
    .slice(0, 6)
    .map((anchorFactor, factorIdx) => {
      return normalizedList.map((n, mIdx) => {
        if (mIdx === 0) return anchorFactor;
        return (
          findMatchingItem(
            anchorFactor.factor,
            factorIdx,
            n.cpm_scores.factors,
            (f) => f.factor,
            perModelCpmUsed[mIdx]
          ) || anchorFactor
        );
      });
    });

  // Average & re-normalize weights to 1.00
  const avgRawWeights = alignedFactorRows.map(
    (peers) =>
      peers.reduce((sum, f) => sum + (Number(f.weight) || 0.166), 0) /
      peers.length
  );
  const weightSum = avgRawWeights.reduce((a, b) => a + b, 0) || 1;
  const normalizedWeights = avgRawWeights.map((w) => round2(w / weightSum));
  const roundedWeightSum = normalizedWeights.reduce((a, b) => a + b, 0);
  const weightDiff = round2(1 - roundedWeightSum);
  if (weightDiff !== 0) {
    normalizedWeights[5] = round2(Math.max(0.01, normalizedWeights[5] + weightDiff));
  }

  const cellStdDevs: number[] = [];
  const computeStdDev = (vals: number[]): number => {
    if (vals.length <= 1) return 0;
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    const variance =
      vals.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / vals.length;
    return Math.sqrt(variance);
  };

  let mergedUserTotal = 0;
  const mergedCompTotals: Record<string, number> = {};
  mergedCompetitors.forEach((c) => {
    mergedCompTotals[c.name] = 0;
  });

  const mergedFactors: CPMFactor[] = alignedFactorRows.map((peers, factorIdx) => {
    const weight = normalizedWeights[factorIdx];
    const userScores = peers.map((p) => Number(p.user_score) || 3);
    cellStdDevs.push(computeStdDev(userScores));

    const avgUserScore = round1(
      userScores.reduce((a, b) => a + b, 0) / userScores.length
    );
    const userWeighted = round2(weight * avgUserScore);
    mergedUserTotal = round2(mergedUserTotal + userWeighted);

    const compScores: Record<string, { rating: number; weighted_score: number }> =
      {};
    mergedCompetitors.forEach((comp) => {
      const ratings = peers.map(
        (p) => Number(p.competitor_scores[comp.name]?.rating) || 3
      );
      cellStdDevs.push(computeStdDev(ratings));
      const avgRating = round1(
        ratings.reduce((a, b) => a + b, 0) / ratings.length
      );
      const ws = round2(weight * avgRating);
      compScores[comp.name] = { rating: avgRating, weighted_score: ws };
      mergedCompTotals[comp.name] = round2(mergedCompTotals[comp.name] + ws);
    });

    return {
      factor: peers[0].factor,
      weight,
      user_score: avgUserScore,
      user_weighted_score: userWeighted,
      competitor_scores: compScores,
      rationale: peers[0].rationale,
    };
  });

  // Round CPM weighted totals to 1 decimal place cleanly per consensus rule
  const roundedUserTotal = round1(mergedUserTotal);
  const roundedCompTotals: Record<string, number> = {};
  Object.entries(mergedCompTotals).forEach(([k, v]) => {
    roundedCompTotals[k] = round1(v);
  });

  let highestCpm = roundedUserTotal;
  let consensusWinner = anchor.user_product.name;
  for (const [cName, score] of Object.entries(roundedCompTotals)) {
    if (score > highestCpm) {
      highestCpm = score;
      consensusWinner = cName;
    }
  }

  const avgStdDev =
    cellStdDevs.length > 0
      ? cellStdDevs.reduce((a, b) => a + b, 0) / cellStdDevs.length
      : 0;
  // Max theoretical stdDev across 1..4 integer ratings is 1.5
  const consensusConfidence = Math.round(
    Math.max(0, Math.min(100, (1 - avgStdDev / 1.5) * 100))
  );

  // 4. Visual Analytics Merging (rounded to 1 decimal place)
  const visuals = normalizedList.map((n) => ensureVisualAnalytics(n));
  const mergedPositioning: PositioningPoint[] = [
    {
      name: anchor.user_product.name,
      price_score: round1(
        visuals.reduce(
          (sum, v) =>
            sum + (v.positioning_map.find((p) => p.is_user)?.price_score ?? 7.5),
          0
        ) / visuals.length
      ),
      innovation_score: round1(
        visuals.reduce(
          (sum, v) =>
            sum +
            (v.positioning_map.find((p) => p.is_user)?.innovation_score ?? 8),
          0
        ) / visuals.length
      ),
      is_user: true,
    },
    ...mergedCompetitors.map((comp) => {
      const points = visuals.map(
        (v) =>
          v.positioning_map.find(
            (p) => !p.is_user && p.name.toLowerCase() === comp.name.toLowerCase()
          ) || { price_score: 5.5, innovation_score: 6.5 }
      );
      return {
        name: comp.name,
        price_score: round1(
          points.reduce((s, p) => s + p.price_score, 0) / points.length
        ),
        innovation_score: round1(
          points.reduce((s, p) => s + p.innovation_score, 0) / points.length
        ),
        is_user: false,
      };
    }),
  ];

  const perModelCurveUsed = visuals.map(() => new Set<number>());
  const mergedBlueOcean: BlueOceanFactor[] = visuals[0].blue_ocean_curve
    .slice(0, 6)
    .map((anchorCurve, idx) => {
      const peers = visuals.map((v, mIdx) => {
        if (mIdx === 0) return anchorCurve;
        return (
          findMatchingItem(
            anchorCurve.factor,
            idx,
            v.blue_ocean_curve,
            (b) => b.factor,
            perModelCurveUsed[mIdx]
          ) || anchorCurve
        );
      });

      const compScores: Record<string, number> = {};
      mergedCompetitors.forEach((comp) => {
        compScores[comp.name] = round1(
          peers.reduce(
            (sum, p) => sum + (p.competitor_scores[comp.name] ?? 5),
            0
          ) / peers.length
        );
      });

      return {
        factor: anchorCurve.factor,
        user_score: round1(
          peers.reduce((sum, p) => sum + (p.user_score ?? 7), 0) / peers.length
        ),
        competitor_scores: compScores,
      };
    });

  // Merge strategic insights cleanly (prioritizing High impact unique moves)
  const allMoves: StrategicMove[] = visuals.flatMap(
    (v) => v.strategic_insights.top_3_moves
  );
  allMoves.sort((a, b) =>
    a.impact === b.impact ? 0 : a.impact === "High" ? -1 : 1
  );
  const seenMoves = new Set<string>();
  const top3Moves: StrategicMove[] = [];
  for (const mv of allMoves) {
    const key = mv.title.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 32);
    if (!seenMoves.has(key)) {
      seenMoves.add(key);
      top3Moves.push(mv);
      if (top3Moves.length === 3) break;
    }
  }
  while (top3Moves.length < 3) {
    top3Moves.push(
      visuals[0].strategic_insights.top_3_moves[top3Moves.length] || {
        title: `Strategic Consensus Move #${top3Moves.length + 1}`,
        impact: "Medium",
        action: "Reinforce developer ergonomics and transparent value pricing.",
      }
    );
  }

  // Merge Battlecards cleanly (combine unique win/loss bullets across models)
  const mergedBattlecards: Battlecard[] = mergedCompetitors.map((comp, idx) => {
    const peerCards = normalizedList.map(
      (n) =>
        n.battlecards.find(
          (b) => b.competitor_name.toLowerCase() === comp.name.toLowerCase()
        ) || n.battlecards[idx]
    );
    const primaryCard = peerCards[0];
    return {
      competitor_name: comp.name,
      competitor_url: comp.url,
      quick_pitch: primaryCard.quick_pitch,
      trap_question: primaryCard.trap_question,
      landmine_question: primaryCard.landmine_question,
      proof_point: primaryCard.proof_point,
      objection_script: primaryCard.objection_script,
      when_we_win: deduplicateStrings(
        peerCards.flatMap((c) => c.when_we_win),
        4
      ),
      when_they_win: deduplicateStrings(
        peerCards.flatMap((c) => c.when_they_win),
        4
      ),
    };
  });

  const consensusLabels = entries.map((e) => e.label);
  const formattedProviderList =
    consensusLabels.length === 2
      ? `${consensusLabels[0]} & ${consensusLabels[1]}`
      : `${consensusLabels.slice(0, -1).join(", ")} & ${
          consensusLabels[consensusLabels.length - 1]
        }`;

  const frameworksList = normalizedList.map((n) => ensureFrameworks(n));
  const mergeForce = (
    key: "rivalry" | "new_entrants" | "buyer_power" | "supplier_power" | "substitutes"
  ) => ({
    score: round1(
      frameworksList.reduce(
        (sum, fw) => sum + fw.porters_five_forces[key].score,
        0
      ) / frameworksList.length
    ),
    explanation: frameworksList[0].porters_five_forces[key].explanation,
  });

  const mergedData: AnalysisResponse = {
    id: `cmp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    analyzed_at: new Date().toISOString(),
    mode: "consensus",
    provider_used: "consensus",
    providers_used: providersUsed,
    model_used: modelUsedSummary,
    fallback_triggered: false,
    consensus_confidence: consensusConfidence,
    consensus_notice:
      failedNotes && failedNotes.length > 0
        ? `Partial consensus merged from ${formattedProviderList} (${failedNotes.join("; ")}).`
        : undefined,
    provider_breakdown: providerBreakdown,
    user_product: anchor.user_product,
    executive_summary: anchor.executive_summary,
    strategic_recommendations: deduplicateStrings(
      normalizedList.flatMap((n) => n.strategic_recommendations),
      4
    ),
    competitors: mergedCompetitors,
    comparison_matrix: { features: mergedFeatures },
    cpm_scores: {
      factors: mergedFactors,
      totals: {
        user_total: roundedUserTotal,
        competitor_totals: roundedCompTotals,
      },
      winner: consensusWinner,
      insights: `Consensus synthesis across ${formattedProviderList} (${consensusConfidence}% score agreement): ${anchor.cpm_scores.insights}`,
    },
    battlecards: mergedBattlecards,
    visual_analytics: {
      positioning_map: mergedPositioning,
      blue_ocean_curve: mergedBlueOcean,
      strategic_insights: {
        white_space_opportunity: visuals[0].strategic_insights.white_space_opportunity,
        top_3_moves: top3Moves,
        biggest_threat: visuals[0].strategic_insights.biggest_threat,
      },
    },
    swot: {
      strengths: deduplicateStrings(
        frameworksList.flatMap((f) => f.swot.strengths),
        4
      ),
      weaknesses: deduplicateStrings(
        frameworksList.flatMap((f) => f.swot.weaknesses),
        4
      ),
      opportunities: deduplicateStrings(
        frameworksList.flatMap((f) => f.swot.opportunities),
        4
      ),
      threats: deduplicateStrings(
        frameworksList.flatMap((f) => f.swot.threats),
        4
      ),
    },
    porters_five_forces: {
      rivalry: mergeForce("rivalry"),
      new_entrants: mergeForce("new_entrants"),
      buyer_power: mergeForce("buyer_power"),
      supplier_power: mergeForce("supplier_power"),
      substitutes: mergeForce("substitutes"),
    },
  };

  return {
    data: mergedData,
    mode: "consensus",
    providersUsed,
    modelUsed: modelUsedSummary,
    consensusConfidence,
    providerBreakdown,
    notice: mergedData.consensus_notice,
  };
}

/**
 * Parallel Consensus Engine:
 * Invokes all configured providers (Gemini, Claude, OpenAI) simultaneously via Promise.allSettled
 * with an individual 35s timeout per provider, mathematically merging scores with zero extra LLM latency.
 */
export async function runConsensusAnalysis(
  prompt: string,
  options?: ConsensusRunOptions
): Promise<ConsensusRunResult> {
  const override = options?.llmConfig;
  const creds = getEnvCredentials(override);
  const availability = await getConfiguredProviders(override);
  const deadlineMs = options?.deadlineMs ?? Date.now() + 50000;

  // Individual 45-second timeout per provider capped cleanly inside Vercel maxDuration
  const perProviderTimeout = Math.min(
    45000,
    Math.max(8000, deadlineMs - Date.now() - 1000)
  );

  const tasks: Array<{
    provider: AIProviderId;
    run: () => Promise<{ data: BenchMarkrRawPayload; modelUsed: string }>;
  }> = [];

  if (availability.gemini && creds.geminiKey) {
    tasks.push({
      provider: "gemini",
      run: () =>
        runGeminiWithMeta(prompt, {
          apiKey: creds.geminiKey,
          timeoutMs: perProviderTimeout,
        }),
    });
  }

  if (availability.anthropic) {
    const useGatewayFallback = !creds.directAnthropicKey;
    tasks.push({
      provider: "anthropic",
      run: () =>
        runAnthropicWithMeta(prompt, {
          apiKey: creds.directAnthropicKey || creds.gatewayKey,
          baseUrl:
            creds.directAnthropicBase ||
            (useGatewayFallback ? creds.gatewayBase : undefined),
          timeoutMs: perProviderTimeout,
        }),
    });
  }

  if (availability.openai) {
    const useGatewayFallback = !creds.directOpenAIKey;
    tasks.push({
      provider: "openai",
      run: () =>
        runOpenAIWithMeta(prompt, {
          apiKey: creds.directOpenAIKey || creds.gatewayKey,
          baseUrl:
            creds.directOpenAIBase ||
            (useGatewayFallback ? creds.gatewayBase : undefined),
          timeoutMs: perProviderTimeout,
        }),
    });
  }

  if (tasks.length === 0) {
    throw new Error(
      "No AI providers are configured for Consensus Mode. Set GEMINI_API_KEY, ANTHROPIC_API_KEY, or OPENAI_API_KEY."
    );
  }

  console.log(
    `[Consensus Engine] Dispatching parallel requests to: ${tasks.map((t) => t.provider).join(", ")}`
  );

  const settled = await Promise.allSettled(
    tasks.map(async (task) => {
      const res = await task.run();
      return {
        provider: task.provider,
        label: PROVIDER_LABELS[task.provider],
        modelUsed: res.modelUsed,
        raw: res.data,
      } satisfies ProviderSuccessEntry;
    })
  );

  const successes: ProviderSuccessEntry[] = [];
  const failedNotes: string[] = [];

  settled.forEach((res, idx) => {
    const providerId = tasks[idx].provider;
    if (res.status === "fulfilled") {
      successes.push(res.value);
    } else {
      const reason =
        res.reason instanceof Error ? res.reason.message : String(res.reason);
      console.warn(`[Consensus Engine] ${providerId} failed:`, reason);
      failedNotes.push(`${PROVIDER_LABELS[providerId]}: ${reason.slice(0, 90)}`);
    }
  });

  if (successes.length === 0) {
    throw new Error(
      `All configured AI providers failed during Consensus Mode. ${failedNotes.join(" | ")}`
    );
  }

  const sanitizeCtx =
    options?.userUrl && options?.userScraped && options?.competitorScraped
      ? {
          userUrl: options.userUrl,
          userScraped: options.userScraped,
          competitorScraped: options.competitorScraped,
        }
      : undefined;

  return mergeConsensusResults(successes, sanitizeCtx, failedNotes);
}
