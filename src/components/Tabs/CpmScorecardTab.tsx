"use client";

import { useState } from "react";
import { CPMScorecard, CompetitorProfile, UserProductProfile } from "@/types";
import {
  Trophy,
  Shield,
  HelpCircle,
  BarChart2,
  CheckCircle2,
  TrendingUp,
  Award,
  Sparkles,
  Info,
} from "lucide-react";

interface CpmScorecardTabProps {
  cpm: CPMScorecard;
  competitors: CompetitorProfile[];
  userProduct: UserProductProfile;
}

export function CpmScorecardTab({
  cpm,
  competitors,
  userProduct,
}: CpmScorecardTabProps) {
  const [activeFactorIndex, setActiveFactorIndex] = useState<number | null>(null);

  // Leaderboard ranking calculation
  const scoresList = [
    {
      name: userProduct.name,
      isUser: true,
      score: cpm.totals.user_total,
    },
    ...competitors.map((c) => ({
      name: c.name,
      isUser: false,
      score: cpm.totals.competitor_totals[c.name] || 0,
    })),
  ].sort((a, b) => b.score - a.score);

  const highestScore = scoresList[0]?.score || 4.0;

  const renderRatingBadge = (rating: number) => {
    const displayVal = rating % 1 === 0 ? rating.toString() : rating.toFixed(1);
    if (rating >= 3.5) {
      return (
        <span className="inline-flex items-center justify-center px-2 py-0.5 rounded text-xs font-black bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
          {displayVal} · Major Strength
        </span>
      );
    }
    if (rating >= 2.5) {
      return (
        <span className="inline-flex items-center justify-center px-2 py-0.5 rounded text-xs font-bold bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
          {displayVal} · Minor Strength
        </span>
      );
    }
    if (rating >= 1.5) {
      return (
        <span className="inline-flex items-center justify-center px-2 py-0.5 rounded text-xs font-bold bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
          {displayVal} · Minor Weakness
        </span>
      );
    }
    return (
      <span className="inline-flex items-center justify-center px-2 py-0.5 rounded text-xs font-bold bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
        {displayVal} · Major Weakness
      </span>
    );
  };

  return (
    <div className="space-y-8">
      {/* Educational Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Shield className="w-5 h-5 text-indigo-500" />
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Competitive Profile Matrix (CPM) Framework
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/60">
                Strategic Management
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl leading-relaxed">
              The CPM evaluates market power across 6 strategic Key Success Factors (KSFs).
              Weights sum exactly to 1.00 (100%). Scores range from 1 (Major Weakness) to 4
              (Major Strength). Weighted Score = Weight × Rating.
            </p>
          </div>

          {/* Rating Scale Legend Pill */}
          <div className="flex flex-wrap items-center gap-2 p-2 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 text-[11px]">
            <span className="font-semibold text-slate-700 dark:text-slate-300 px-1">Scale:</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-bold">4 = Major Strength</span>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <span className="text-blue-600 dark:text-blue-400 font-bold">3 = Minor Strength</span>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <span className="text-amber-600 dark:text-amber-400 font-bold">2 = Minor Weakness</span>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <span className="text-rose-600 dark:text-rose-400 font-bold">1 = Major Weakness</span>
          </div>
        </div>
      </div>

      {/* Leaderboard Podium & Standings */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Winner Highlight Box */}
        <div className="lg:col-span-1 bg-gradient-to-br from-indigo-900/40 via-slate-900 to-slate-950 rounded-2xl border-2 border-indigo-500/40 p-6 flex flex-col justify-between shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 -mr-10 -mt-10 w-40 h-40 bg-indigo-500/10 rounded-full blur-2xl" />

          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
                <Trophy className="w-4 h-4 text-amber-400" />
              </span>
              <span className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                Strategic Market Leader
              </span>
            </div>

            <h4 className="text-2xl font-black text-white mt-1">
              {cpm.winner}
            </h4>
            <p className="text-xs text-slate-300 mt-2 leading-relaxed">
              {cpm.insights}
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
              <span>Winning Weighted Score</span>
              <span className="font-mono font-bold text-white text-base">
                {highestScore.toFixed(2)} / 4.00
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-amber-400 rounded-full transition-all duration-500"
                style={{ width: `${(highestScore / 4) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Score comparison meters */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-indigo-500" />
              Total Weighted Performance Standings
            </h4>

            <div className="space-y-4">
              {scoresList.map((item, idx) => {
                const percentage = Math.min(100, Math.round((item.score / 4) * 100));
                const isWinner = idx === 0;

                return (
                  <div key={item.name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-5 h-5 rounded-md flex items-center justify-center font-mono font-bold text-[11px] ${
                            isWinner
                              ? "bg-amber-500 text-slate-950 font-black"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <span className="font-bold text-slate-900 dark:text-slate-100">
                          {item.name}
                        </span>
                        {item.isUser && (
                          <span className="px-1.5 py-0.2 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-400 text-[10px] font-bold">
                            You
                          </span>
                        )}
                        {isWinner && (
                          <span className="flex items-center gap-0.5 text-amber-500 text-[11px] font-bold">
                            <Trophy className="w-3 h-3" /> Winner
                          </span>
                        )}
                      </div>
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        {item.score.toFixed(2)}{" "}
                        <span className="text-slate-400 text-[10px] font-normal">/ 4.00</span>
                      </span>
                    </div>

                    <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden p-0.5">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${
                          item.isUser
                            ? "bg-gradient-to-r from-indigo-600 to-indigo-400"
                            : isWinner
                            ? "bg-gradient-to-r from-amber-500 to-amber-300"
                            : "bg-slate-400 dark:bg-slate-600"
                        }`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>Higher weighted score indicates overall strategic superiority.</span>
            <span className="font-mono">Sum of Weights = 1.00</span>
          </div>
        </div>
      </div>

      {/* 6 Key Success Factors CPM Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-lg shadow-slate-200/50 dark:shadow-none">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              CPM Factor Matrix: 6 Strategic Dimensions
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Click any factor row to inspect detailed scoring rationale and evidence
            </p>
          </div>
          <span className="text-xs font-mono font-bold px-2.5 py-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-slate-600 dark:text-slate-300">
            6 KSFs Loaded
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50/80 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-4 min-w-[220px]">Key Success Factor (KSF)</th>
                <th className="py-3.5 px-4 text-center min-w-[80px]">Weight</th>
                <th className="py-3.5 px-4 text-center min-w-[150px] bg-indigo-50/60 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300 border-x border-indigo-200/50 dark:border-indigo-900/50">
                  {userProduct.name} (You)
                </th>
                {competitors.map((c) => (
                  <th key={c.name} className="py-3.5 px-4 text-center min-w-[150px]">
                    {c.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {cpm.factors.map((factor, idx) => {
                const isSelected = activeFactorIndex === idx;

                return (
                  <tr
                    key={factor.factor}
                    onClick={() => setActiveFactorIndex(isSelected ? null : idx)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-indigo-50/40 dark:bg-indigo-950/20"
                        : "hover:bg-slate-50/50 dark:hover:bg-slate-800/30"
                    }`}
                  >
                    {/* Factor Name */}
                    <td className="py-4 px-4">
                      <div className="flex items-start gap-2">
                        <span className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[10px] font-mono flex items-center justify-center font-bold shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-slate-100">
                            {factor.factor}
                          </p>
                          <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 line-clamp-1">
                            {factor.rationale}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Weight */}
                    <td className="py-4 px-4 text-center font-mono font-bold text-slate-700 dark:text-slate-300">
                      {(factor.weight * 100).toFixed(0)}%
                    </td>

                    {/* User Product Score */}
                    <td className="py-4 px-4 text-center bg-indigo-50/40 dark:bg-indigo-950/20 border-x border-indigo-200/40 dark:border-indigo-900/40">
                      <div className="flex flex-col items-center gap-1">
                        {renderRatingBadge(factor.user_score)}
                        <span className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400 font-bold">
                          WS: {factor.user_weighted_score.toFixed(2)}
                        </span>
                      </div>
                    </td>

                    {/* Competitor Scores */}
                    {competitors.map((c) => {
                      const scoreData = factor.competitor_scores[c.name] || {
                        rating: 3,
                        weighted_score: Number((factor.weight * 3).toFixed(2)),
                      };
                      return (
                        <td key={c.name} className="py-4 px-4 text-center">
                          <div className="flex flex-col items-center gap-1">
                            {renderRatingBadge(scoreData.rating)}
                            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 font-bold">
                              WS: {scoreData.weighted_score.toFixed(2)}
                            </span>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}

              {/* Total Row */}
              <tr className="bg-slate-100/90 dark:bg-slate-950 font-bold border-t-2 border-slate-300 dark:border-slate-700">
                <td className="py-4 px-4 text-slate-900 dark:text-white uppercase tracking-wider text-xs">
                  Total Weighted Score
                </td>
                <td className="py-4 px-4 text-center font-mono text-slate-900 dark:text-white">
                  1.00 (100%)
                </td>
                <td className="py-4 px-4 text-center bg-indigo-100/80 dark:bg-indigo-950/50 border-x border-indigo-300 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 font-mono text-base">
                  {cpm.totals.user_total.toFixed(2)}
                </td>
                {competitors.map((c) => (
                  <td
                    key={c.name}
                    className="py-4 px-4 text-center font-mono text-slate-900 dark:text-white text-base"
                  >
                    {(cpm.totals.competitor_totals[c.name] || 0).toFixed(2)}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        {/* Selected Factor Detail Callout */}
        {activeFactorIndex !== null && (
          <div className="p-4 bg-indigo-50/60 dark:bg-indigo-950/40 border-t border-indigo-200 dark:border-indigo-800/80">
            <div className="flex items-start gap-2">
              <Info className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <h5 className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
                  Rationale for &ldquo;{cpm.factors[activeFactorIndex].factor}&rdquo; (Weight:{" "}
                  {(cpm.factors[activeFactorIndex].weight * 100).toFixed(0)}%)
                </h5>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  {cpm.factors[activeFactorIndex].rationale}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
