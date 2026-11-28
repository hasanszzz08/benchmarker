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

interface VisualAnalyticsTabProps {
  data: AnalysisResponse;
}

const USER_COLOR = "#6366f1"; // Indigo-500 accent for user's product
const RIVAL_COLORS = ["#f43f5e", "#f59e0b", "#10b981"]; // Rose, Amber, Emerald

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
}

function DashboardTooltip({
  active,
  payload,
  label,
  unitLabel = "",
}: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-700/80 rounded-xl p-3 shadow-xl text-xs text-slate-800 dark:text-slate-100 min-w-[160px]">
      {label !== undefined && label !== "" && (
        <p className="font-bold text-slate-900 dark:text-white mb-1.5 pb-1 border-b border-slate-100 dark:border-slate-800">
          {String(payload[0]?.payload?.fullFactor || label)}
        </p>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: entry.color || USER_COLOR }}
              />
              <span className="font-medium truncate max-w-[140px]">
                {entry.name}
              </span>
            </span>
            <span className="font-mono font-bold text-slate-900 dark:text-white">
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
}

function PositioningTooltip({ active, payload }: ScatterTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0]?.payload;
  if (!pt) return null;

  return (
    <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-700/80 rounded-xl p-3 shadow-xl text-xs text-slate-800 dark:text-slate-100">
      <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white mb-1.5 pb-1 border-b border-slate-100 dark:border-slate-800">
        <span
          className="w-2.5 h-2.5 rounded-full"
          style={{ backgroundColor: pt.color || USER_COLOR }}
        />
        <span>{pt.name}</span>
        {pt.is_user && (
          <span className="px-1.5 py-0.2 text-[10px] bg-indigo-600 text-white rounded">
            You
          </span>
        )}
      </div>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500 dark:text-slate-400">
            Price Accessibility:
          </span>
          <span className="font-mono font-bold">
            {Number(pt.price_score).toFixed(1)} / 10
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500 dark:text-slate-400">
            Innovation &amp; Depth:
          </span>
          <span className="font-mono font-bold">
            {Number(pt.innovation_score).toFixed(1)} / 10
          </span>
        </div>
      </div>
    </div>
  );
}

export function VisualAnalyticsTab({ data }: VisualAnalyticsTabProps) {
  const [viewMode, setViewMode] = useState<"consensus" | "perspectives">("consensus");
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
        <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 sm:px-5 shadow-xs">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <GitMerge className="w-4 h-4 text-indigo-500" />
            <span className="font-semibold">
              Strategy View Mode
              {data.mode === "consensus" && typeof data.consensus_confidence === "number"
                ? ` (${data.consensus_confidence}% Cross-Model Agreement)`
                : ""}
            </span>
          </div>
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-950 p-1 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setViewMode("consensus")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === "consensus"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <GitMerge className="w-3.5 h-3.5" />
              <span>Merged Consensus</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("perspectives")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === "perspectives"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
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
          <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl p-4 text-xs text-slate-600 dark:text-slate-400 flex items-center justify-between gap-3">
            <span>
              Comparing unique market gaps, primary threats, and strategic moves surfaced independently by each AI engine.
            </span>
            {perspectives.length === 1 && (
              <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 font-semibold shrink-0">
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
                className="print-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4"
              >
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                      {p.label} Perspective
                    </h4>
                    <p className="text-[11px] font-mono text-slate-400">
                      {p.modelUsed}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 font-mono font-bold text-xs">
                    CPM: {p.cpm_user_total.toFixed(1)}/4.0
                  </span>
                </div>

                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400 block mb-1">
                    White Space Flagged
                  </span>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {p.white_space_opportunity}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-900/50">
                  <span className="text-[10px] font-black uppercase tracking-wider text-rose-600 dark:text-rose-400 block mb-1">
                    Primary Rival Threat
                  </span>
                  <p className="text-xs text-rose-900 dark:text-rose-200 leading-relaxed">
                    {p.biggest_threat}
                  </p>
                </div>

                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-2">
                    Top Strategic Moves
                  </span>
                  <div className="space-y-2">
                    {p.top_3_moves.map((mv, i) => (
                      <div
                        key={i}
                        className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/70 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                          <span className="font-bold text-slate-900 dark:text-slate-100">
                            {mv.title}
                          </span>
                          <span
                            className={`px-1.5 py-0.2 rounded text-[9px] font-bold uppercase ${
                              mv.impact === "High"
                                ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300"
                                : "bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300"
                            }`}
                          >
                            {mv.impact}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400">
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
          <div className="lg:col-span-2 bg-gradient-to-br from-indigo-50 via-white to-emerald-50/50 dark:from-indigo-950/50 dark:via-slate-900 dark:to-emerald-950/30 border border-indigo-200 dark:border-indigo-800/60 rounded-2xl p-5 sm:p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-2.5">
              <span className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
                <Compass className="w-4 h-4" />
              </span>
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400 block">
                  Positioning Map Finding
                </span>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  White Space Market Opportunity
                </h3>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
              {strategic_insights.white_space_opportunity}
            </p>
          </div>

          {/* Biggest Competitive Threat (1 col) */}
          <div className="bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-2.5">
                <span className="w-8 h-8 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                  <ShieldAlert className="w-4 h-4" />
                </span>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-rose-600 dark:text-rose-400 block">
                    Competitive Risk Watch
                  </span>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Biggest Rival Threat
                  </h3>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-rose-900 dark:text-rose-200 leading-relaxed font-medium">
                {strategic_insights.biggest_threat}
              </p>
            </div>
          </div>
        </div>

        {/* Top 3 Actionable Strategic Moves */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-500" />
              Top 3 Strategic Moves to Capture Market Share
            </h3>
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
              Prioritized Execution Playbook
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {strategic_insights.top_3_moves.map((move, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 flex flex-col justify-between hover:border-indigo-300 dark:hover:border-indigo-700/70 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-mono font-bold text-slate-400">
                      MOVE #{idx + 1}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                        move.impact === "High"
                          ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800"
                          : "bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800"
                      }`}
                    >
                      {move.impact} Impact
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-1.5 flex items-start gap-1.5">
                    <span>{move.title}</span>
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {move.action}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. 2x2 Responsive Recharts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: CPM Overall Score (Bar Chart) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-indigo-500" />
                CPM Overall Weighted Score
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Composite strength out of 4.00 ({user_product.name} highlighted in indigo)
              </p>
            </div>
            <span className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 text-[11px] font-mono font-bold">
              Scale 0–4.0
            </span>
          </div>

          <div className="w-full h-[300px]">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart
                data={cpmBarData}
                margin={{ top: 24, right: 16, left: -12, bottom: 8 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="rgba(148, 163, 184, 0.22)"
                />
                <XAxis
                  dataKey="shortName"
                  tick={{ fill: "#64748b", fontSize: 12 }}
                  axisLine={{ stroke: "rgba(148, 163, 184, 0.3)" }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 4]}
                  ticks={[0, 1, 2, 3, 4]}
                  tick={{ fill: "#64748b", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "rgba(99, 102, 241, 0.08)" }}
                  content={<DashboardTooltip unitLabel=" / 4.00" />}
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
                      fill: "#64748b",
                      fontSize: 12,
                      fontWeight: 700,
                      fontFamily: "monospace",
                    }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Capability Radar (Radar Chart) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <RadarIcon className="w-4 h-4 text-indigo-500" />
                Capability Radar (6 Key Success Factors)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Overlay comparing CPM dimension ratings (1 = Weakness, 4 = Major Strength)
              </p>
            </div>
            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-mono font-bold">
              6 KSFs
            </span>
          </div>

          <div className="w-full h-[300px]">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <RadarChart cx="50%" cy="50%" outerRadius="72%" data={radarData}>
                <PolarGrid stroke="rgba(148, 163, 184, 0.28)" />
                <PolarAngleAxis
                  dataKey="factor"
                  tick={{ fill: "#64748b", fontSize: 11 }}
                />
                <PolarRadiusAxis
                  angle={30}
                  domain={[0, 4]}
                  tickCount={5}
                  tick={{ fill: "#94a3b8", fontSize: 10 }}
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
                      fillOpacity={0.12}
                      strokeWidth={2}
                    />
                  );
                })}
                <Tooltip content={<DashboardTooltip unitLabel=" / 4" />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Perceptual Positioning Map (Scatter Chart) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Target className="w-4 h-4 text-indigo-500" />
                Perceptual Positioning Map
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                2x2 Quadrant: Price Accessibility (X) vs. Feature Innovation (Y)
              </p>
            </div>
            <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold flex items-center gap-1">
              <ArrowUpRight className="w-3 h-3" />
              Top-Right = Sweet Spot
            </span>
          </div>

          <div className="flex items-center justify-between text-[10px] font-semibold text-slate-400 px-8 mb-1">
            <span>↖ Premium / Niche Depth</span>
            <span className="text-emerald-600 dark:text-emerald-400">
              ↗ High Innovation + Accessible Price
            </span>
          </div>

          <div className="w-full h-[270px]">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <ScatterChart
                margin={{ top: 24, right: 28, bottom: 20, left: -4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(148, 163, 184, 0.22)"
                />
                <XAxis
                  type="number"
                  dataKey="price_score"
                  name="Price Accessibility"
                  domain={[0, 10]}
                  ticks={[1, 3, 5, 7, 9]}
                  tick={{ fill: "#64748b", fontSize: 11 }}
                  label={{
                    value: "Price Accessibility (10 = Most Affordable)",
                    position: "bottom",
                    offset: 4,
                    fill: "#64748b",
                    fontSize: 11,
                  }}
                />
                <YAxis
                  type="number"
                  dataKey="innovation_score"
                  name="Innovation & Feature Depth"
                  domain={[0, 10]}
                  ticks={[1, 3, 5, 7, 9]}
                  tick={{ fill: "#64748b", fontSize: 11 }}
                  label={{
                    value: "Innovation",
                    angle: -90,
                    position: "insideLeft",
                    offset: 12,
                    fill: "#64748b",
                    fontSize: 11,
                  }}
                />
                <ZAxis type="number" dataKey="z" range={[160, 280]} />
                <ReferenceLine
                  x={5}
                  stroke="rgba(99, 102, 241, 0.45)"
                  strokeDasharray="4 4"
                />
                <ReferenceLine
                  y={5}
                  stroke="rgba(99, 102, 241, 0.45)"
                  strokeDasharray="4 4"
                />
                <Tooltip
                  cursor={{ strokeDasharray: "3 3" }}
                  content={<PositioningTooltip />}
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

          <div className="flex items-center justify-between text-[10px] font-semibold text-slate-400 px-8 mt-1">
            <span>↙ Legacy / High Friction</span>
            <span>↘ Low Cost / Basic Features</span>
          </div>
        </div>

        {/* Chart 4: Blue Ocean Value Curve (Line Chart) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-500" />
                Blue Ocean Strategy Canvas
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Value curve across 6 industry factors (1–10) to spot clear differentiation
              </p>
            </div>
            <span className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 text-[11px] font-mono font-bold">
              Scale 1–10
            </span>
          </div>

          <div className="w-full h-[300px]">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <LineChart
                data={blueOceanData}
                margin={{ top: 16, right: 20, left: -12, bottom: 16 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(148, 163, 184, 0.22)"
                />
                <XAxis
                  dataKey="factor"
                  tick={{ fill: "#64748b", fontSize: 11 }}
                  interval={0}
                  angle={-12}
                  textAnchor="end"
                  height={44}
                />
                <YAxis
                  domain={[0, 10]}
                  ticks={[0, 2, 4, 6, 8, 10]}
                  tick={{ fill: "#64748b", fontSize: 11 }}
                />
                <Tooltip content={<DashboardTooltip unitLabel=" / 10" />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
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
        </div>
      </div>

      {/* Strategy Summary Note */}
      <div className="bg-slate-100/70 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
        <Sparkles className="w-4 h-4 text-indigo-500 shrink-0" />
        <span>
          <strong>How to read this Strategy Canvas:</strong> Divergence between your{" "}
          <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
            indigo curve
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
