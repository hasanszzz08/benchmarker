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
        <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-xs font-black bg-[#5df0a8]/15 text-[#5df0a8] border border-[#5df0a8]/30">
          {displayVal} · Major Strength
        </span>
      );
    }
    if (rating >= 2.5) {
      return (
        <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#3a6cff]/15 text-[#9fc4ff] border border-[#3a6cff]/30">
          {displayVal} · Minor Strength
        </span>
      );
    }
    if (rating >= 1.5) {
      return (
        <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#ffd27a]/15 text-[#ffd27a] border border-[#ffd27a]/30">
          {displayVal} · Minor Weakness
        </span>
      );
    }
    return (
      <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-500/15 text-rose-300 border border-rose-500/30">
        {displayVal} · Major Weakness
      </span>
    );
  };

  return (
    <div className="space-y-8">
      {/* Educational Header */}
      <div className="print-card glass-panel p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <Shield className="w-5 h-5 text-[#5df0a8]" />
              <h3 className="text-lg font-bold text-[#f3f6ff]">
                Competitive Profile Matrix (CPM) Framework
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#5df0a8]/12 text-[#5df0a8] border border-[#5df0a8]/25">
                Strategic Management
              </span>
            </div>
            <p className="text-xs text-[#9aa6c4] max-w-2xl leading-relaxed">
              The CPM evaluates market power across {cpm.factors.length} strategic Key Success Factors (KSFs).
              Weights sum exactly to 1.00 (100%). Scores range from 1 (Major Weakness) to 4
              (Major Strength). Weighted Score = Weight × Rating.
            </p>
          </div>

          {/* Rating Scale Legend Pill */}
          <div className="flex flex-wrap items-center gap-2 p-2.5 bg-[#040a1e]/65 rounded-xl border border-[var(--line)] text-[11px]">
            <span className="font-semibold text-[#f3f6ff] px-1">Scale:</span>
            <span className="text-[#5df0a8] font-bold">4 = Major Strength</span>
            <span className="text-[#6b7796]">|</span>
            <span className="text-[#9fc4ff] font-bold">3 = Minor Strength</span>
            <span className="text-[#6b7796]">|</span>
            <span className="text-[#ffd27a] font-bold">2 = Minor Weakness</span>
            <span className="text-[#6b7796]">|</span>
            <span className="text-rose-300 font-bold">1 = Major Weakness</span>
          </div>
        </div>
      </div>

      {/* Leaderboard Podium & Standings */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Winner Highlight Box */}
        <div className="print-card lg:col-span-1 glass-panel-strong cta-glow p-6 flex flex-col justify-between relative overflow-hidden">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <span className="w-8 h-8 rounded-xl bg-[#ffd27a]/15 border border-[#ffd27a]/30 text-[#ffd27a] flex items-center justify-center font-bold">
                <Trophy className="w-4 h-4 text-[#ffd27a]" />
              </span>
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#ffd27a]">
                Strategic Market Leader
              </span>
            </div>

            <h4 className="text-2xl font-black text-[#f3f6ff] mt-1">
              {cpm.winner}
            </h4>
            <p className="text-xs text-[#9aa6c4] mt-2 leading-relaxed">
              {cpm.insights}
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-[var(--line)]">
            <div className="flex items-center justify-between text-xs text-[#9aa6c4] mb-1.5">
              <span>Winning Weighted Score</span>
              <span className="font-mono font-bold text-[#5df0a8] text-base">
                {highestScore.toFixed(2)} / 4.00
              </span>
            </div>
            <div className="w-full h-2.5 bg-[#040a1e] border border-[var(--line)] rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#5df0a8] to-[#3a6cff] rounded-full transition-all duration-500"
                style={{ width: `${(highestScore / 4) * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Score comparison meters */}
        <div className="print-card lg:col-span-2 glass-panel p-6 flex flex-col justify-between">
          <div>
            <h4 className="text-sm font-bold text-[#f3f6ff] uppercase tracking-wider mb-4 flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-[#5df0a8]" />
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
                              ? "bg-[#ffd27a] text-[#032018] font-black"
                              : "bg-white/10 text-[#9aa6c4]"
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <span className="font-bold text-[#f3f6ff]">
                          {item.name}
                        </span>
                        {item.isUser && (
                          <span className="px-2 py-0.5 rounded-full bg-[#5df0a8]/15 text-[#5df0a8] border border-[#5df0a8]/30 text-[10px] font-bold">
                            You
                          </span>
                        )}
                        {isWinner && (
                          <span className="flex items-center gap-0.5 text-[#ffd27a] text-[11px] font-bold">
                            <Trophy className="w-3 h-3" /> Winner
                          </span>
                        )}
                      </div>
                      <span className="font-mono font-bold text-[#f3f6ff]">
                        {item.score.toFixed(2)}{" "}
                        <span className="text-[#6b7796] text-[10px] font-normal">/ 4.00</span>
                      </span>
                    </div>

                    <div className="w-full h-3 bg-[#040a1e]/80 border border-[var(--line)] rounded-full overflow-hidden p-0.5">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${
                          item.isUser
                            ? "bg-gradient-to-r from-[#2fd38a] to-[#5df0a8]"
                            : isWinner
                            ? "bg-gradient-to-r from-[#ffd27a] to-amber-300"
                            : "bg-[#3a6cff]"
                        }`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[var(--line)] text-[11px] text-[#9aa6c4] flex flex-wrap items-center justify-between gap-2">
            <span>Higher weighted score indicates overall strategic superiority.</span>
            <span className="font-mono">Sum of Weights = 1.00</span>
          </div>
        </div>
      </div>

      {/* 6 Key Success Factors CPM Table */}
      <div className="print-card glass-panel overflow-hidden">
        <div className="p-5 border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-[#f3f6ff]">
              CPM Factor Matrix: {cpm.factors.length} Strategic Dimensions
            </h3>
            <p className="text-xs text-[#9aa6c4]">
              Click any factor row to inspect detailed scoring rationale and evidence
            </p>
          </div>
          <span className="text-xs font-mono font-bold px-3 py-1 bg-white/10 rounded-full text-[#9aa6c4]">
            {cpm.factors.length} KSFs Loaded
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-[#040a1e]/75 border-b border-[var(--line)] text-xs font-bold text-[#9aa6c4] uppercase tracking-wider">
                <th className="py-3.5 px-4 min-w-[220px]">Key Success Factor (KSF)</th>
                <th className="py-3.5 px-4 text-center min-w-[80px]">Weight</th>
                <th className="py-3.5 px-4 text-center min-w-[150px] bg-[#5df0a8]/10 text-[#5df0a8] border-x border-[#5df0a8]/20">
                  {userProduct.name} (You)
                </th>
                {competitors.map((c) => (
                  <th key={c.name} className="py-3.5 px-4 text-center min-w-[150px]">
                    {c.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {cpm.factors.map((factor, idx) => {
                const isSelected = activeFactorIndex === idx;

                return (
                  <tr
                    key={factor.factor}
                    onClick={() => setActiveFactorIndex(isSelected ? null : idx)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-[#5df0a8]/[0.08]"
                        : "hover:bg-white/[0.03]"
                    }`}
                  >
                    {/* Factor Name */}
                    <td className="py-4 px-4">
                      <div className="flex items-start gap-2">
                        <span className="w-5 h-5 rounded bg-white/10 text-[#9aa6c4] text-[10px] font-mono flex items-center justify-center font-bold shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <div>
                          <p className="font-semibold text-[#f3f6ff]">
                            {factor.factor}
                          </p>
                          <p className="text-[11px] text-[#6b7796] mt-0.5 line-clamp-1">
                            {factor.rationale}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Weight */}
                    <td className="py-4 px-4 text-center font-mono font-bold text-[#f3f6ff]">
                      {(factor.weight * 100).toFixed(0)}%
                    </td>

                    {/* User Product Score */}
                    <td className="py-4 px-4 text-center bg-[#5df0a8]/[0.06] border-x border-[#5df0a8]/15">
                      <div className="flex flex-col items-center gap-1">
                        {renderRatingBadge(factor.user_score)}
                        <span className="text-[11px] font-mono text-[#5df0a8] font-bold">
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
                            <span className="text-[11px] font-mono text-[#9aa6c4] font-bold">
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
              <tr className="bg-[#040a1e]/85 font-bold border-t-2 border-[var(--line-strong)]">
                <td className="py-4 px-4 text-[#f3f6ff] uppercase tracking-wider text-xs">
                  Total Weighted Score
                </td>
                <td className="py-4 px-4 text-center font-mono text-[#f3f6ff]">
                  1.00 (100%)
                </td>
                <td className="py-4 px-4 text-center bg-[#5df0a8]/15 border-x border-[#5df0a8]/30 text-[#5df0a8] font-mono text-base">
                  {cpm.totals.user_total.toFixed(2)}
                </td>
                {competitors.map((c) => (
                  <td
                    key={c.name}
                    className="py-4 px-4 text-center font-mono text-[#f3f6ff] text-base"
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
          <div className="p-4 bg-[#5df0a8]/10 border-t border-[#5df0a8]/25">
            <div className="flex items-start gap-2.5">
              <Info className="w-4 h-4 text-[#5df0a8] shrink-0 mt-0.5" />
              <div>
                <h5 className="text-xs font-bold text-[#5df0a8]">
                  Rationale for &ldquo;{cpm.factors[activeFactorIndex].factor}&rdquo; (Weight:{" "}
                  {(cpm.factors[activeFactorIndex].weight * 100).toFixed(0)}%)
                </h5>
                <p className="text-xs text-[#f3f6ff]/90 mt-1 leading-relaxed">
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
