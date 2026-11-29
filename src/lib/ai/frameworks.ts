import {
  AnalysisResponse,
  PortersFiveForces,
  PortersForceItem,
  SWOTAnalysis,
} from "@/types";
import { clampScore } from "@/lib/visual-analytics";

function sanitizeStringList(
  list: unknown,
  fallback: string[],
  maxItems: number = 4
): string[] {
  if (Array.isArray(list)) {
    const cleaned = list
      .map((item) => (typeof item === "string" ? item.trim() : ""))
      .filter((s) => s.length > 0)
      .slice(0, maxItems);
    if (cleaned.length > 0) return cleaned;
  }
  return fallback.slice(0, maxItems);
}

function sanitizeForceItem(
  raw: Partial<PortersForceItem> | undefined,
  fallbackScore: number,
  fallbackExplanation: string
): PortersForceItem {
  return {
    score: Number(clampScore(raw?.score, 1, 10, fallbackScore).toFixed(1)),
    explanation:
      typeof raw?.explanation === "string" && raw.explanation.trim().length > 0
        ? raw.explanation.trim()
        : fallbackExplanation,
  };
}

/**
 * Ensures any AnalysisResponse (including older saved/demo reports without `swot`
 * or `porters_five_forces`) resolves cleanly to rich SWOT + Porter's Five Forces data.
 */
export function ensureFrameworks(data: AnalysisResponse): {
  swot: SWOTAnalysis;
  porters_five_forces: PortersFiveForces;
} {
  const userName = data.user_product?.name || "Your Product";
  const topRival = data.competitors?.[0]?.name || "leading incumbents";
  const cpmStrong = (data.cpm_scores?.factors || [])
    .filter((f) => f.user_score >= 3)
    .map((f) => `Strong market performance in ${f.factor} (${f.user_score}/4).`);
  const cpmWeak = (data.cpm_scores?.factors || [])
    .filter((f) => f.user_score < 3)
    .map(
      (f) =>
        `Closing capability gap in ${f.factor} (${f.user_score}/4) compared to top rivals.`
    );

  const fallbackSwot: SWOTAnalysis = {
    strengths:
      data.user_product?.key_differentiators?.length > 0
        ? [...data.user_product.key_differentiators.slice(0, 3), ...cpmStrong].slice(0, 4)
        : [
            `${userName} delivers faster time-to-value with focused modern architecture.`,
            "Clear differentiation against legacy competitors on developer experience.",
            "Lean cost structure supports competitive mid-market pricing.",
          ],
    weaknesses:
      cpmWeak.length > 0
        ? cpmWeak.slice(0, 3)
        : [
            `Smaller enterprise brand awareness footprint than ${topRival}.`,
            "Fewer turnkey legacy ecosystem connectors out of the box.",
            "Requires clearer ROI proof points in multi-stakeholder security reviews.",
          ],
    opportunities:
      data.visual_analytics?.strategic_insights?.top_3_moves?.map(
        (m) => `${m.title}: ${m.action}`
      ).slice(0, 3) || [
        data.visual_analytics?.strategic_insights?.white_space_opportunity ||
          "Capture underserved high-innovation, transparent-pricing mid-market teams.",
        "Turn competitor pricing predictability complaints into self-serve migration funnels.",
        "Expand AI workflow automation and ecosystem integrations.",
      ],
    threats: [
      data.visual_analytics?.strategic_insights?.biggest_threat ||
        `${topRival} could leverage bundling or aggressive discounting to defend renewals.`,
      ...(data.competitors || [])
        .slice(0, 2)
        .map(
          (c) =>
            `${c.name} advantage in ${
              c.strengths?.[0]?.toLowerCase() || "distribution reach"
            }.`
        ),
    ].slice(0, 4),
  };

  const rawSwot = data.swot;
  const swot: SWOTAnalysis = {
    strengths: sanitizeStringList(rawSwot?.strengths, fallbackSwot.strengths, 4),
    weaknesses: sanitizeStringList(rawSwot?.weaknesses, fallbackSwot.weaknesses, 4),
    opportunities: sanitizeStringList(
      rawSwot?.opportunities,
      fallbackSwot.opportunities,
      4
    ),
    threats: sanitizeStringList(rawSwot?.threats, fallbackSwot.threats, 4),
  };

  const rivalCount = data.competitors?.length || 2;
  const rawPorters = data.porters_five_forces;

  const porters_five_forces: PortersFiveForces = {
    rivalry: sanitizeForceItem(
      rawPorters?.rivalry,
      Math.min(9, 6 + rivalCount * 0.8),
      `Competition among ${userName} and ${rivalCount} active rivals centers aggressively on pricing transparency and velocity.`
    ),
    new_entrants: sanitizeForceItem(
      rawPorters?.new_entrants,
      6.5,
      "Modern cloud tooling and AI frameworks lower initial build cost, though trusted production reliability still creates switching moats."
    ),
    buyer_power: sanitizeForceItem(
      rawPorters?.buyer_power,
      7.2,
      "Technical buyers routinely run parallel POCs across alternatives and scrutinize seat or usage unit economics."
    ),
    supplier_power: sanitizeForceItem(
      rawPorters?.supplier_power,
      5.0,
      "Underlying cloud compute and model providers wield moderate leverage unless workloads are portable across providers."
    ),
    substitutes: sanitizeForceItem(
      rawPorters?.substitutes,
      6.0,
      "In-house scripts, open-source stitch-ups, and adjacent bundled suites remain viable fallback substitutes."
    ),
  };

  return { swot, porters_five_forces };
}
