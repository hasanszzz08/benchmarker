import {
  AnalysisResponse,
  BlueOceanFactor,
  PositioningPoint,
  StrategicMove,
  VisualAnalytics,
} from "@/types";

/**
 * Clamps a numeric score safely into [min, max].
 */
export function clampScore(val: unknown, min: number, max: number, fallback: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Number(Math.min(max, Math.max(min, num)).toFixed(1));
}

/**
 * Generates deterministic VisualAnalytics from an existing AnalysisResponse
 * (used as a fallback when opening older reports saved in localStorage).
 */
export function ensureVisualAnalytics(data: AnalysisResponse): VisualAnalytics {
  if (
    data.visual_analytics &&
    Array.isArray(data.visual_analytics.positioning_map) &&
    data.visual_analytics.positioning_map.length > 0 &&
    Array.isArray(data.visual_analytics.blue_ocean_curve) &&
    data.visual_analytics.blue_ocean_curve.length > 0 &&
    data.visual_analytics.strategic_insights
  ) {
    return data.visual_analytics;
  }

  const userTotal = data.cpm_scores?.totals?.user_total || 3.0;
  const positioning_map: PositioningPoint[] = [
    {
      name: data.user_product.name,
      price_score: clampScore(userTotal * 2.1, 2, 9.5, 7.5),
      innovation_score: clampScore(userTotal * 2.3, 2, 9.5, 8.0),
      is_user: true,
    },
    ...data.competitors.map((comp, idx) => {
      const compTotal = data.cpm_scores?.totals?.competitor_totals?.[comp.name] || 2.8;
      const affordableHint = /free|open|transparent|usage|developer/i.test(
        comp.pricing_model
      )
        ? 7.2
        : 4.3;
      return {
        name: comp.name,
        price_score: clampScore(affordableHint - idx * 0.6, 2, 9.5, 5.5),
        innovation_score: clampScore(compTotal * 2.15 + idx * 0.3, 2, 9.5, 6.8),
        is_user: false,
      };
    }),
  ];

  const defaultCurveFactors = [
    "Ease of Setup",
    "Pricing Transparency",
    "Integrations",
    "AI Capabilities",
    "Customization",
    "Enterprise Support",
  ];

  const blue_ocean_curve: BlueOceanFactor[] = defaultCurveFactors.map((label, idx) => {
    const cpmFactor = data.cpm_scores?.factors?.[idx];
    const userScore = clampScore((cpmFactor?.user_score || 3) * 2.2, 1, 10, 7);
    const competitor_scores: Record<string, number> = {};
    data.competitors.forEach((comp) => {
      const rating = cpmFactor?.competitor_scores?.[comp.name]?.rating || 3;
      competitor_scores[comp.name] = clampScore(rating * 2.1, 1, 10, 6);
    });
    return {
      factor: label,
      user_score: userScore,
      competitor_scores,
    };
  });

  const topRival = data.competitors[0];
  const recs = data.strategic_recommendations || [];
  const top_3_moves: StrategicMove[] = [0, 1, 2].map((i) => ({
    title: `Strategic Move #${i + 1}`,
    impact: i < 2 ? "High" : "Medium",
    action:
      recs[i] ||
      "Expand self-serve onboarding and publish side-by-side latency/TCO benchmarks.",
  }));

  return {
    positioning_map,
    blue_ocean_curve,
    strategic_insights: {
      white_space_opportunity: `There is an underserved high-innovation, transparent-pricing quadrant between legacy enterprise platforms and developer-focused point tools. ${data.user_product.name} can capture this white space by pairing rapid self-serve adoption with enterprise readiness.`,
      top_3_moves,
      biggest_threat: topRival
        ? `${topRival.name}'s primary advantage in ${topRival.strengths[0] || "market distribution"} poses the steepest barrier in enterprise procurement evaluations.`
        : "Incumbent bundling and established procurement relationships remain the top competitive threat.",
    },
  };
}
