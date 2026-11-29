"use client";

import { useState } from "react";
import {
  BarChart,
  Bar,
  Rectangle,
  LabelList,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ScatterChart,
  Scatter,
  ZAxis,
  ReferenceLine,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import type { BarShapeProps } from "recharts";
import { AnalysisResponse } from "@/types";
import { ensureVisualAnalytics } from "@/lib/visual-analytics";
import {
  BarChart3,
  Compass,
  Radar as RadarIcon,
  TrendingUp,
  Sparkles,
  ShieldAlert,
  ArrowUpRight,
  Target,
  Zap,
  GitMerge,
  Columns3,
} from "lucide-react";

export type AnalyticsChartFocus =
  | "grid"
  | "cpm"
  | "radar"
  | "positioning"
  | "blue_ocean";

interface VisualAnalyticsTabProps {
  data: AnalysisResponse;
  chartFocus?: AnalyticsChartFocus;
}

const USER_COLOR = "#5df0a8"; // Deep-space mint accent for user's product
const RIVAL_COLORS = ["#3a6cff", "#ffd27a", "#9aa6c4"]; // Electric Blue, Radar Gold, Slate

function truncateLabel(label: string, maxLen: number = 18): string {
  if (label.length <= maxLen) return label;
  return `${label.slice(0, maxLen - 1)}…`;
}

interface CustomTooltipPayloadItem {
  name?: string;
  value?: number | string;
  color?: string;
  payload?: Record<string, any>;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  label?: string | number;
  unitLabel?: string;
  enlarged?: boolean;
}

function DashboardTooltip({
  active,
  payload,
  label,
  unitLabel = "",
  enlarged = false,
}: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div
      className={`bg-[#060a18]/94 backdrop-blur-xl border border-[var(--line-strong)] rounded-xl shadow-2xl text-[#f3f6ff] ${
        enlarged ? "p-4 text-sm min-w-[220px]" : "p-3 text-xs min-w-[165px]"
      }`}
    >
      {label !== undefined && label !== "" && (
        <p className="font-bold text-[#f3f6ff] mb-1.5 pb-1 border-b border-[var(--line)]">
          {String(payload[0]?.payload?.fullFactor || label)}
        </p>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-[#9aa6c4]">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: entry.color || USER_COLOR }}
              />
              <span className="font-medium truncate max-w-[140px]">
                {entry.name}
              </span>
            </span>
            <span className="font-mono font-bold text-[#f3f6ff]">
              {typeof entry.value === "number"
                ? entry.value.toFixed(entry.value % 1 === 0 ? 1 : 2)
                : entry.value}
              {unitLabel}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

interface ScatterTooltipProps {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  enlarged?: boolean;
}

function PositioningTooltip({
  active,
  payload,
  enlarged = false,
}: ScatterTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0]?.payload;
  if (!pt) return null;

  return (
    <div
      className={`bg-[#060a18]/94 backdrop-blur-xl border border-[var(--line-strong)] rounded-xl shadow-2xl text-[#f3f6ff] ${
        enlarged ? "p-4 text-sm min-w-[220px]" : "p-3 text-xs"
      }`}
    >
      <div className="flex items-center gap-2 font-bold text-[#f3f6ff] mb-1.5 pb-1 border-b border-[var(--line)]">
        <span
          className="w-2.5 h-2.5 rounded-full"
          style={{ backgroundColor: pt.color || USER_COLOR }}
        />
        <span>{pt.name}</span>
        {pt.is_user && (
          <span className="px-2 py-0.5 text-[10px] font-extrabold bg-[#5df0a8] text-[#032018] rounded-full">
            You
          </span>
        )}
      </div>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#9aa6c4]">
            Price Accessibility:
          </span>
          <span className="font-mono font-bold text-[#f3f6ff]">
            {Number(pt.price_score).toFixed(1)} / 10
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#9aa6c4]">
            Innovation &amp; Depth:
          </span>
          <span className="font-mono font-bold text-[#f3f6ff]">
            {Number(pt.innovation_score).toFixed(1)} / 10
          </span>
        </div>
      </div>
    </div>
  );
}

export function VisualAnalyticsTab({
  data,
  chartFocus = "grid",
}: VisualAnalyticsTabProps) {
  const [viewMode, setViewMode] = useState<"consensus" | "perspectives">("consensus");
  const isFocused = chartFocus !== "grid";
  const showCpmChart = chartFocus === "grid" || chartFocus === "cpm";
  const showRadarChart = chartFocus === "grid" || chartFocus === "radar";
  const showPositioningChart =
    chartFocus === "grid" || chartFocus === "positioning";
  const showBlueOceanChart =
    chartFocus === "grid" || chartFocus === "blue_ocean";
  const chartHeightClass = isFocused ? "h-[440px]" : "h-[300px]";
  const scatterHeightClass = isFocused ? "h-[430px]" : "h-[270px]";
  const visual = ensureVisualAnalytics(data);
  const { user_product, competitors, cpm_scores, provider_breakdown } = data;
  const { positioning_map, blue_ocean_curve, strategic_insights } = visual;
  const perspectives = provider_breakdown ? Object.values(provider_breakdown) : [];

  // Chart 1 Data: CPM Overall Scores (out of 4.0)
  const cpmBarData = [
    {
      name: `${user_product.name} (You)`,
      shortName: truncateLabel(user_product.name, 14),
      score: Number((cpm_scores.totals.user_total || 0).toFixed(2)),
      isUser: true,
      fill: USER_COLOR,
    },
    ...competitors.map((comp, idx) => ({
      name: comp.name,
      shortName: truncateLabel(comp.name, 14),
      score: Number(
        (cpm_scores.totals.competitor_totals[comp.name] || 0).toFixed(2)
      ),
      isUser: false,
      fill: RIVAL_COLORS[idx % RIVAL_COLORS.length],
    })),
  ];

  // Chart 2 Data: Capability Radar (6 Key Success Factors from CPM)
  const radarData = cpm_scores.factors.map((f) => {
    const row: Record<string, string | number> = {
      factor: truncateLabel(f.factor, 16),
      fullFactor: f.factor,
      [user_product.name]: f.user_score,
    };
    competitors.forEach((comp) => {
      row[comp.name] = f.competitor_scores[comp.name]?.rating || 0;
    });
    return row;
  });

  // Chart 3 Data: Perceptual Positioning Map (2x2 quadrant Scatter)
  const coloredPositioning = positioning_map.map((pt, idx) => {
    const compIdx = competitors.findIndex(
      (c) => c.name.toLowerCase() === pt.name.toLowerCase()
    );
    const color = pt.is_user
      ? USER_COLOR
      : RIVAL_COLORS[(compIdx >= 0 ? compIdx : idx) % RIVAL_COLORS.length];
    return {
      ...pt,
      displayLabel: pt.is_user ? `${pt.name} (You)` : pt.name,
      color,
      z: pt.is_user ? 280 : 180,
    };
  });

  const userScatterPoints = coloredPositioning.filter((p) => p.is_user);
  const rivalScatterSeries = competitors.map((comp, idx) => ({
    name: comp.name,
    color: RIVAL_COLORS[idx % RIVAL_COLORS.length],
    points: coloredPositioning.filter(
      (p) => !p.is_user && p.name.toLowerCase() === comp.name.toLowerCase()
    ),
  }));

  // Fallback for any unmatched scatter points if names differed slightly
  const matchedRivalNames = new Set(
    rivalScatterSeries.flatMap((s) => s.points.map((p) => p.name.toLowerCase()))
  );
  const unmatchedRivals = coloredPositioning.filter(
    (p) => !p.is_user && !matchedRivalNames.has(p.name.toLowerCase())
  );

  // Chart 4 Data: Blue Ocean Value Curve (6 Industry Factors)
  const blueOceanData = blue_ocean_curve.map((item) => {
    const row: Record<string, string | number> = {
      factor: truncateLabel(item.factor, 14),
      fullFactor: item.factor,
      [user_product.name]: item.user_score,
    };
    competitors.forEach((comp) => {
      row[comp.name] = item.competitor_scores[comp.name] ?? 5;
    });
    return row;
  });

  return (
    <div className="space-y-8">
      {/* View Mode Switcher: Merged Consensus vs Model Perspectives */}
      {perspectives.length > 0 && (
        <div className="no-print glass-panel p-3 sm:px-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[#9aa6c4]">
            <GitMerge className="w-4 h-4 text-[#5df0a8]" />
            <span className="font-semibold text-[#f3f6ff]">
              Strategy View Mode
              {data.mode === "consensus" && typeof data.consensus_confidence === "number"
                ? ` (${data.consensus_confidence}% Cross-Model Agreement)`
                : ""}
            </span>
          </div>
          <div className="inline-flex rounded-full bg-[#040a1e]/75 p-1 border border-[var(--line)]">
            <button
              type="button"
              onClick={() => setViewMode("consensus")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                viewMode === "consensus"
                  ? "bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018]"
                  : "text-[#9aa6c4] hover:text-[#f3f6ff]"
              }`}
            >
              <GitMerge className="w-3.5 h-3.5" />
              <span>Merged Consensus</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("perspectives")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                viewMode === "perspectives"
                  ? "bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018]"
                  : "text-[#9aa6c4] hover:text-[#f3f6ff]"
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" />
              <span>Model Perspectives ({perspectives.length})</span>
            </button>
          </div>
        </div>
      )}

      {viewMode === "perspectives" && perspectives.length > 0 ? (
        <div className="space-y-4">
          <div className="glass-panel p-4 text-xs text-[#9aa6c4] flex items-center justify-between gap-3">
            <span>
              Comparing unique market gaps, primary threats, and strategic moves surfaced independently by each AI engine.
            </span>
            {perspectives.length === 1 && (
              <span className="px-2.5 py-0.5 rounded-full bg-[#ffd27a]/15 text-[#ffd27a] border border-[#ffd27a]/30 font-semibold shrink-0">
                1 Model Active
              </span>
            )}
          </div>

          <div
            className={`grid grid-cols-1 ${
              perspectives.length >= 3
                ? "lg:grid-cols-3"
                : perspectives.length === 2
                ? "lg:grid-cols-2"
                : "lg:grid-cols-1"
            } gap-5`}
          >
            {perspectives.map((p) => (
              <div
                key={p.provider}
                className="print-card glass-panel p-5 space-y-4"
              >
                <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
                  <div>
                    <h4 className="text-base font-extrabold text-[#f3f6ff]">
                      {p.label} Perspective
                    </h4>
                    <p className="text-[11px] font-mono text-[#6b7796]">
                      {p.modelUsed}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[#5df0a8]/12 text-[#5df0a8] border border-[#5df0a8]/30 font-mono font-bold text-xs">
                    CPM: {p.cpm_user_total.toFixed(1)}/4.0
                  </span>
                </div>

                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#5df0a8] block mb-1">
                    White Space Flagged
                  </span>
                  <p className="text-xs text-[#f3f6ff]/90 leading-relaxed">
                    {p.white_space_opportunity}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25">
                  <span className="text-[10px] font-black uppercase tracking-wider text-rose-300 block mb-1">
                    Primary Rival Threat
                  </span>
                  <p className="text-xs text-rose-200 leading-relaxed">
                    {p.biggest_threat}
                  </p>
                </div>

                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#9aa6c4] block mb-2">
                    Top Strategic Moves
                  </span>
                  <div className="space-y-2">
                    {p.top_3_moves.map((mv, i) => (
                      <div
                        key={i}
                        className="p-2.5 rounded-xl bg-[#040a1e]/60 border border-[var(--line)] text-xs"
                      >
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                          <span className="font-bold text-[#f3f6ff]">
                            {mv.title}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                              mv.impact === "High"
                                ? "bg-[#5df0a8]/15 text-[#5df0a8]"
                                : "bg-[#ffd27a]/15 text-[#ffd27a]"
                            }`}
                          >
                            {mv.impact}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#9aa6c4]">
                          {mv.action}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* 4. Executive Insights Section (Above Charts) */}
      <div className="space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* White Space Opportunity (2 cols) */}
          <div className="lg:col-span-2 glass-panel-strong cta-glow p-5 sm:p-6">
            <div className="flex items-center gap-2.5 mb-2.5">
              <span className="card-icon !w-9 !h-9">
                <Compass className="w-4 h-4" />
              </span>
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-[#5df0a8] block">
                  Positioning Map Finding
                </span>
                <h3 className="text-base sm:text-lg font-bold text-[#f3f6ff]">
                  White Space Market Opportunity
                </h3>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-[#9aa6c4] leading-relaxed">
              {strategic_insights.white_space_opportunity}
            </p>
          </div>

          {/* Biggest Competitive Threat (1 col) */}
          <div className="glass-panel !border-rose-500/30 !bg-rose-950/20 p-5 sm:p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 mb-2.5">
                <span className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 flex items-center justify-center">
                  <ShieldAlert className="w-4 h-4" />
                </span>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-rose-300 block">
                    Competitive Risk Watch
                  </span>
                  <h3 className="text-base font-bold text-[#f3f6ff]">
                    Biggest Rival Threat
                  </h3>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-rose-200 leading-relaxed font-medium">
                {strategic_insights.biggest_threat}
              </p>
            </div>
          </div>
        </div>

        {/* Top 3 Actionable Strategic Moves */}
        <div className="glass-panel p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="text-sm sm:text-base font-bold text-[#f3f6ff] flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#ffd27a]" />
              Top 3 Strategic Moves to Capture Market Share
            </h3>
            <span className="text-[11px] font-mono text-[#9aa6c4]">
              Prioritized Execution Playbook
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {strategic_insights.top_3_moves.map((move, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[var(--line)] bg-[#040a1e]/60 p-4 flex flex-col justify-between hover:border-[#5df0a8]/40 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-mono font-bold text-[#6b7796]">
                      MOVE #{idx + 1}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${
                        move.impact === "High"
                          ? "bg-[#5df0a8]/12 text-[#5df0a8] border-[#5df0a8]/30"
                          : "bg-[#ffd27a]/12 text-[#ffd27a] border-[#ffd27a]/30"
                      }`}
                    >
                      {move.impact} Impact
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-[#f3f6ff] mb-1.5 flex items-start gap-1.5">
                    <span>{move.title}</span>
                  </h4>
                  <p className="text-xs text-[#9aa6c4] leading-relaxed">
                    {move.action}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Responsive Recharts Grid / Focused Full-Width Canvas */}
      <div
        className={`grid grid-cols-1 ${
          isFocused ? "" : "lg:grid-cols-2"
        } gap-6`}
      >
        {/* Chart 1: CPM Overall Score (Bar Chart) */}
        {showCpmChart && (
        <div className="glass-panel p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-bold text-[#f3f6ff] flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#5df0a8]" />
                CPM Overall Weighted Score
              </h3>
              <p className="text-xs text-[#9aa6c4]">
                Composite strength out of 4.00 ({user_product.name} highlighted in mint)
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#5df0a8]/12 text-[#5df0a8] border border-[#5df0a8]/25 text-[11px] font-mono font-bold shrink-0">
              Scale 0–4.0
            </span>
          </div>

          <div className={`w-full ${chartHeightClass}`}>
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart
                data={cpmBarData}
                margin={{ top: 24, right: 16, left: -12, bottom: 8 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="rgba(150, 175, 230, 0.14)"
                />
                <XAxis
                  dataKey="shortName"
                  tick={{ fill: "#9aa6c4", fontSize: 12 }}
                  axisLine={{ stroke: "rgba(150, 175, 230, 0.25)" }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 4]}
                  ticks={[0, 1, 2, 3, 4]}
                  tick={{ fill: "#9aa6c4", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "rgba(93, 240, 168, 0.08)" }}
                  content={<DashboardTooltip unitLabel=" / 4.00" enlarged={isFocused} />}
                />
                <Bar
                  dataKey="score"
                  name="Weighted CPM Score"
                  maxBarSize={64}
                  shape={(barProps: BarShapeProps) => (
                    <Rectangle
                      x={barProps.x}
                      y={barProps.y}
                      width={barProps.width}
                      height={barProps.height}
                      radius={[8, 8, 0, 0]}
                      fill={barProps.payload?.fill || USER_COLOR}
                    />
                  )}
                >
                  <LabelList
                    dataKey="score"
                    position="top"
                    formatter={(val: unknown) => Number(val).toFixed(2)}
                    style={{
                      fill: "#9aa6c4",
                      fontSize: 12,
                      fontWeight: 700,
                      fontFamily: "monospace",
                    }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          {isFocused && (
            <div className="mt-4 p-3.5 rounded-xl bg-[#040a1e]/60 border border-[var(--line)] text-xs text-[#9aa6c4]">
              <strong className="text-[#5df0a8]">Key Takeaway:</strong> {cpm_scores.insights}
            </div>
          )}
        </div>
        )}

        {/* Chart 2: Capability Radar (Radar Chart) */}
        {showRadarChart && (
        <div className="glass-panel p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-bold text-[#f3f6ff] flex items-center gap-2">
                <RadarIcon className="w-4 h-4 text-[#3a6cff]" />
                Capability Radar (6 Key Success Factors)
              </h3>
              <p className="text-xs text-[#9aa6c4]">
                Overlay comparing CPM dimension ratings (1 = Weakness, 4 = Major Strength)
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-white/10 text-[#9aa6c4] text-[11px] font-mono font-bold shrink-0">
              6 KSFs
            </span>
          </div>

          <div className={`w-full ${chartHeightClass}`}>
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <RadarChart cx="50%" cy="50%" outerRadius="72%" data={radarData}>
                <PolarGrid stroke="rgba(150, 175, 230, 0.22)" />
                <PolarAngleAxis
                  dataKey="factor"
                  tick={{ fill: "#9aa6c4", fontSize: 11 }}
                />
                <PolarRadiusAxis
                  angle={30}
                  domain={[0, 4]}
                  tickCount={5}
                  tick={{ fill: "#6b7796", fontSize: 10 }}
                />
                <Radar
                  name={`${user_product.name} (You)`}
                  dataKey={user_product.name}
                  stroke={USER_COLOR}
                  fill={USER_COLOR}
                  fillOpacity={0.28}
                  strokeWidth={2.5}
                />
                {competitors.map((comp, idx) => {
                  const color = RIVAL_COLORS[idx % RIVAL_COLORS.length];
                  return (
                    <Radar
                      key={comp.name}
                      name={comp.name}
                      dataKey={comp.name}
                      stroke={color}
                      fill={color}
                      fillOpacity={0.14}
                      strokeWidth={2}
                    />
                  );
                })}
                <Tooltip content={<DashboardTooltip unitLabel=" / 4" enlarged={isFocused} />} />
                <Legend wrapperStyle={{ fontSize: 12, color: "#9aa6c4" }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
          {isFocused && (
            <div className="mt-4 p-3.5 rounded-xl bg-[#040a1e]/60 border border-[var(--line)] text-xs text-[#9aa6c4]">
              <strong className="text-[#5df0a8]">Capability Spread:</strong>{" "}
              Vertices where <span className="text-[#5df0a8] font-semibold">{user_product.name}</span> extends past competitor polygons reflect immediate sales proof advantages across core Key Success Factors.
            </div>
          )}
        </div>
        )}

        {/* Chart 3: Perceptual Positioning Map (Scatter Chart) */}
        {showPositioningChart && (
        <div className="glass-panel p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div>
              <h3 className="text-base font-bold text-[#f3f6ff] flex items-center gap-2">
                <Target className="w-4 h-4 text-[#5df0a8]" />
                Perceptual Positioning Map
              </h3>
              <p className="text-xs text-[#9aa6c4]">
                2x2 Quadrant: Price Accessibility (X) vs. Feature Innovation (Y)
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#5df0a8]/12 text-[#5df0a8] border border-[#5df0a8]/25 text-[11px] font-bold flex items-center gap-1 shrink-0">
              <ArrowUpRight className="w-3 h-3" />
              Top-Right = Sweet Spot
            </span>
          </div>

          <div className="flex items-center justify-between text-[10px] font-semibold text-[#6b7796] px-8 mb-1">
            <span>↖ Premium / Niche Depth</span>
            <span className="text-[#5df0a8]">
              ↗ High Innovation + Accessible Price
            </span>
          </div>

          <div className={`w-full ${scatterHeightClass}`}>
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <ScatterChart
                margin={{ top: 24, right: 28, bottom: 20, left: -4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(150, 175, 230, 0.14)"
                />
                <XAxis
                  type="number"
                  dataKey="price_score"
                  name="Price Accessibility"
                  domain={[0, 10]}
                  ticks={[1, 3, 5, 7, 9]}
                  tick={{ fill: "#9aa6c4", fontSize: 11 }}
                  label={{
                    value: "Price Accessibility (10 = Most Affordable)",
                    position: "bottom",
                    offset: 4,
                    fill: "#9aa6c4",
                    fontSize: 11,
                  }}
                />
                <YAxis
                  type="number"
                  dataKey="innovation_score"
                  name="Innovation & Feature Depth"
                  domain={[0, 10]}
                  ticks={[1, 3, 5, 7, 9]}
                  tick={{ fill: "#9aa6c4", fontSize: 11 }}
                  label={{
                    value: "Innovation",
                    angle: -90,
                    position: "insideLeft",
                    offset: 12,
                    fill: "#9aa6c4",
                    fontSize: 11,
                  }}
                />
                <ZAxis type="number" dataKey="z" range={[160, 280]} />
                <ReferenceLine
                  x={5}
                  stroke="rgba(93, 240, 168, 0.35)"
                  strokeDasharray="4 4"
                />
                <ReferenceLine
                  y={5}
                  stroke="rgba(93, 240, 168, 0.35)"
                  strokeDasharray="4 4"
                />
                <Tooltip
                  cursor={{ strokeDasharray: "3 3" }}
                  content={<PositioningTooltip enlarged={isFocused} />}
                />
                <Scatter
                  name={`${user_product.name} (You)`}
                  data={userScatterPoints}
                  fill={USER_COLOR}
                >
                  <LabelList
                    dataKey="displayLabel"
                    position="top"
                    offset={10}
                    style={{
                      fill: USER_COLOR,
                      fontSize: 11,
                      fontWeight: 800,
                    }}
                  />
                </Scatter>
                {rivalScatterSeries.map(
                  (series) =>
                    series.points.length > 0 && (
                      <Scatter
                        key={series.name}
                        name={series.name}
                        data={series.points}
                        fill={series.color}
                      >
                        <LabelList
                          dataKey="displayLabel"
                          position="top"
                          offset={10}
                          style={{
                            fill: series.color,
                            fontSize: 11,
                            fontWeight: 700,
                          }}
                        />
                      </Scatter>
                    )
                )}
                {unmatchedRivals.length > 0 && (
                  <Scatter
                    name="Other Competitors"
                    data={unmatchedRivals}
                    fill={RIVAL_COLORS[0]}
                  >
                    <LabelList
                      dataKey="displayLabel"
                      position="top"
                      offset={10}
                      style={{
                        fill: RIVAL_COLORS[0],
                        fontSize: 11,
                        fontWeight: 700,
                      }}
                    />
                  </Scatter>
                )}
              </ScatterChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-center justify-between text-[10px] font-semibold text-[#6b7796] px-8 mt-1">
            <span>↙ Legacy / High Friction</span>
            <span>↘ Low Cost / Basic Features</span>
          </div>
          {isFocused && (
            <div className="mt-4 p-3.5 rounded-xl bg-[#040a1e]/60 border border-[var(--line)] text-xs text-[#9aa6c4]">
              <strong className="text-[#5df0a8]">White Space Signal:</strong> {strategic_insights.white_space_opportunity}
            </div>
          )}
        </div>
        )}

        {/* Chart 4: Blue Ocean Value Curve (Line Chart) */}
        {showBlueOceanChart && (
        <div className="glass-panel p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-bold text-[#f3f6ff] flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#ffd27a]" />
                Blue Ocean Strategy Canvas
              </h3>
              <p className="text-xs text-[#9aa6c4]">
                Value curve across 6 industry factors (1–10) to spot clear differentiation
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#3a6cff]/15 text-[#9fc4ff] border border-[#3a6cff]/30 text-[11px] font-mono font-bold shrink-0">
              Scale 1–10
            </span>
          </div>

          <div className={`w-full ${chartHeightClass}`}>
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <LineChart
                data={blueOceanData}
                margin={{ top: 16, right: 20, left: -12, bottom: 16 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(150, 175, 230, 0.14)"
                />
                <XAxis
                  dataKey="factor"
                  tick={{ fill: "#9aa6c4", fontSize: 11 }}
                  interval={0}
                  angle={-12}
                  textAnchor="end"
                  height={44}
                />
                <YAxis
                  domain={[0, 10]}
                  ticks={[0, 2, 4, 6, 8, 10]}
                  tick={{ fill: "#9aa6c4", fontSize: 11 }}
                />
                <Tooltip content={<DashboardTooltip unitLabel=" / 10" enlarged={isFocused} />} />
                <Legend wrapperStyle={{ fontSize: 12, color: "#9aa6c4" }} />
                <Line
                  type="monotone"
                  dataKey={user_product.name}
                  name={`${user_product.name} (You)`}
                  stroke={USER_COLOR}
                  strokeWidth={3}
                  dot={{ r: 5, fill: USER_COLOR }}
                  activeDot={{ r: 7 }}
                />
                {competitors.map((comp, idx) => {
                  const color = RIVAL_COLORS[idx % RIVAL_COLORS.length];
                  return (
                    <Line
                      key={comp.name}
                      type="monotone"
                      dataKey={comp.name}
                      name={comp.name}
                      stroke={color}
                      strokeWidth={2}
                      strokeDasharray={idx % 2 === 1 ? "5 4" : undefined}
                      dot={{ r: 4, fill: color }}
                      activeDot={{ r: 6 }}
                    />
                  );
                })}
              </LineChart>
            </ResponsiveContainer>
          </div>
          {isFocused && (
            <div className="mt-4 p-3.5 rounded-xl bg-[#040a1e]/60 border border-[var(--line)] text-xs text-[#9aa6c4]">
              <strong className="text-[#ffd27a]">Watch-out Risk:</strong> {strategic_insights.biggest_threat}
            </div>
          )}
        </div>
        )}
      </div>

      {/* Strategy Summary Note */}
      <div className="glass-panel p-4 flex items-center gap-3 text-xs text-[#9aa6c4]">
        <Sparkles className="w-4 h-4 text-[#5df0a8] shrink-0" />
        <span>
          <strong className="text-[#f3f6ff]">How to read this Strategy Canvas:</strong> Divergence between your{" "}
          <span className="text-[#5df0a8] font-semibold">
            mint curve
          </span>{" "}
          and competitor curves reveals defensible product differentiation, while empty areas
          in the top-right Positioning Map quadrant highlight unclaimed enterprise+PLG white
          space.
        </span>
      </div>
        </>
      )}
    </div>
  );
}
