"use client";

import { useState } from "react";
import {
  AnalysisResponse,
  CompetitorCategory,
  FeatureStatus,
} from "@/types";
import {
  Check,
  X,
  Minus,
  Sparkles,
  ExternalLink,
  Target,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  Lightbulb,
  Search,
  Layers,
  ChevronDown,
  Info,
  Bell,
  BellRing,
  Loader2,
} from "lucide-react";

interface OverviewMatrixTabProps {
  data: AnalysisResponse;
  readOnly?: boolean;
  watchedUrls?: Set<string>;
  watchingBusyUrl?: string | null;
  onToggleWatch?: (url: string) => void;
}

export function OverviewMatrixTab({
  data,
  readOnly = false,
  watchedUrls,
  watchingBusyUrl,
  onToggleWatch,
}: OverviewMatrixTabProps) {
  const {
    user_product,
    competitors,
    comparison_matrix,
    executive_summary,
    strategic_recommendations,
  } = data;

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  const categories = [
    "All",
    ...Array.from(new Set(comparison_matrix.features.map((f) => f.category))),
  ];

  const filteredFeatures = comparison_matrix.features.filter((f) => {
    const matchesSearch =
      f.feature.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      selectedCategory === "All" || f.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const getCategoryBadge = (category: CompetitorCategory) => {
    switch (category) {
      case "Direct":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#3a6cff]/15 text-[#9fc4ff] border border-[#3a6cff]/30">
            Direct Rival
          </span>
        );
      case "Indirect":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#ffd27a]/15 text-[#ffd27a] border border-[#ffd27a]/30">
            Indirect Alternative
          </span>
        );
      case "Emerging":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#5df0a8]/15 text-[#5df0a8] border border-[#5df0a8]/30">
            Emerging Threat
          </span>
        );
      default:
        return null;
    }
  };

  const renderStatusBadge = (status: FeatureStatus) => {
    if (status === "Yes") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#5df0a8]/12 text-[#5df0a8] border border-[#5df0a8]/30">
          <Check className="w-3.5 h-3.5 stroke-[3]" />
          Yes
        </span>
      );
    }
    if (status === "No") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-500/12 text-rose-300 border border-rose-500/30">
          <X className="w-3.5 h-3.5 stroke-[3]" />
          No
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#ffd27a]/12 text-[#ffd27a] border border-[#ffd27a]/30">
        <Minus className="w-3.5 h-3.5 stroke-[3]" />
        Partial
      </span>
    );
  };

  return (
    <div className="space-y-8">
      {/* Executive Summary Card */}
      <div className="print-card glass-panel-strong cta-glow p-6 sm:p-8 relative overflow-hidden">
        <div className="flex flex-wrap items-center gap-2.5 mb-3">
          <span className="px-2.5 py-0.5 rounded-full bg-[#5df0a8]/15 text-[#5df0a8] text-xs font-extrabold uppercase tracking-wider border border-[#5df0a8]/30 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            Executive Synthesis
          </span>
          <span className="text-xs text-[#9aa6c4]">
            Analysis of {competitors.length} competitors against {user_product.name}
          </span>
        </div>

        <p className="text-sm sm:text-base text-[#f3f6ff] leading-relaxed font-normal">
          {executive_summary}
        </p>

        {/* Strategic Recommendations */}
        {strategic_recommendations && strategic_recommendations.length > 0 && (
          <div className="mt-5 pt-5 border-t border-[var(--line)]">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#9aa6c4] mb-3 flex items-center gap-1.5">
              <Lightbulb className="w-3.5 h-3.5 text-[#ffd27a]" />
              Strategic Action Directives
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {strategic_recommendations.map((rec, i) => (
                <div
                  key={i}
                  className="bg-[#040a1e]/65 border border-[var(--line)] rounded-xl p-3.5 text-xs text-[#9aa6c4] flex items-start gap-2.5"
                >
                  <span className="w-5 h-5 rounded-full bg-[#5df0a8]/15 text-[#5df0a8] border border-[#5df0a8]/30 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <span className="text-[#f3f6ff]/90">{rec}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Competitor Profiles Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-bold text-[#f3f6ff] flex items-center gap-2">
              <Target className="w-5 h-5 text-[#5df0a8]" />
              Competitor Positioning Profiles
            </h3>
            <p className="text-xs text-[#9aa6c4]">
              Detailed breakdown of market positioning, target ICP, pricing models, and key weaknesses
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* User's Own Product Card */}
          <div className="print-card glass-panel-strong p-5 flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 px-3 py-1 bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018] text-[10px] font-black uppercase tracking-wider rounded-bl-xl shadow-sm">
              Your Product (Subject)
            </div>

            <div>
              <div className="mb-3">
                <h4 className="text-lg font-black text-[#f3f6ff] tracking-tight">
                  {user_product.name}
                </h4>
                <a
                  href={user_product.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-[#5df0a8] hover:underline flex items-center gap-1 mt-0.5 truncate"
                >
                  {user_product.url}
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-[#6b7796] font-medium block mb-0.5">Positioning:</span>
                  <p className="text-[#f3f6ff]/90 font-medium">
                    {user_product.positioning}
                  </p>
                </div>

                <div>
                  <span className="text-[#6b7796] font-medium block mb-0.5">Target ICP:</span>
                  <p className="text-[#f3f6ff]/90 font-medium">
                    {user_product.target_icp}
                  </p>
                </div>

                <div>
                  <span className="text-[#6b7796] font-medium block mb-1">Key Differentiators:</span>
                  <ul className="space-y-1">
                    {user_product.key_differentiators.map((diff, i) => (
                      <li key={i} className="flex items-start gap-1.5 text-[#9aa6c4]">
                        <Check className="w-3.5 h-3.5 text-[#5df0a8] shrink-0 mt-0.5" />
                        <span>{diff}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[var(--line)]">
              <span className="text-[11px] text-[#5df0a8] font-semibold flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                Core Benchmark Anchor
              </span>
            </div>
          </div>

          {/* Competitors Cards */}
          {competitors.map((comp) => (
            <div
              key={comp.name}
              className="print-card glass-panel p-5 hover:border-[var(--line-strong)] transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <h4 className="text-lg font-bold text-[#f3f6ff] tracking-tight">
                      {comp.name}
                    </h4>
                    <a
                      href={comp.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-[#9aa6c4] hover:text-[#5df0a8] flex items-center gap-1 mt-0.5 truncate"
                    >
                      {comp.url}
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  </div>
                  {getCategoryBadge(comp.category)}
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <span className="text-[#6b7796] font-medium block mb-0.5">Positioning:</span>
                    <p className="text-[#f3f6ff]/90 font-medium">
                      {comp.positioning}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <DollarSign className="w-3.5 h-3.5 text-[#5df0a8] shrink-0" />
                    <span className="text-[#6b7796]">Pricing:</span>
                    <span className="font-semibold text-[#f3f6ff]">
                      {comp.pricing_model}
                    </span>
                  </div>

                  {/* Strengths */}
                  <div>
                    <span className="text-[#6b7796] font-medium block mb-1">Strengths:</span>
                    <ul className="space-y-1">
                      {comp.strengths.slice(0, 3).map((st, i) => (
                        <li key={i} className="flex items-start gap-1.5 text-[#9aa6c4]">
                          <Check className="w-3.5 h-3.5 text-[#5df0a8] shrink-0 mt-0.5" />
                          <span>{st}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Weaknesses */}
                  <div>
                    <span className="text-[#6b7796] font-medium block mb-1">Vulnerabilities:</span>
                    <ul className="space-y-1">
                      {comp.weaknesses.slice(0, 3).map((wk, i) => (
                        <li key={i} className="flex items-start gap-1.5 text-[#9aa6c4]">
                          <AlertTriangle className="w-3.5 h-3.5 text-[#ffd27a] shrink-0 mt-0.5" />
                          <span>{wk}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Winning Angle & Watch Toggle */}
              <div className="mt-4 pt-3 border-t border-[var(--line)] space-y-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#5df0a8] block mb-1">
                    How To Win:
                  </span>
                  <p className="text-xs text-[#9aa6c4] italic bg-[#040a1e]/65 p-2.5 rounded-lg border border-[var(--line)]">
                    &ldquo;{comp.winning_angle}&rdquo;
                  </p>
                </div>

                {!readOnly && onToggleWatch && (
                  <button
                    type="button"
                    disabled={watchingBusyUrl === comp.url}
                    onClick={() => onToggleWatch(comp.url)}
                    className={`no-print w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-full text-xs font-bold border transition-all ${
                      watchedUrls?.has(comp.url)
                        ? "bg-[#5df0a8]/15 border-[#5df0a8]/45 text-[#5df0a8] hover:bg-[#5df0a8]/25"
                        : "bg-white/5 border-[var(--line-strong)] text-[#f3f6ff] hover:border-[#5df0a8]/50 hover:text-[#5df0a8]"
                    }`}
                  >
                    {watchingBusyUrl === comp.url ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Updating Watch...</span>
                      </>
                    ) : watchedUrls?.has(comp.url) ? (
                      <>
                        <BellRing className="w-3.5 h-3.5 text-[#5df0a8]" />
                        <span>Watching for Changes</span>
                      </>
                    ) : (
                      <>
                        <Bell className="w-3.5 h-3.5" />
                        <span>Watch for Changes</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 8-Feature Comparison Matrix Table */}
      <div className="print-card glass-panel overflow-hidden">
        {/* Table Header & Search */}
        <div className="p-5 border-b border-[var(--line)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-[#f3f6ff] flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#5df0a8]" />
              8-Feature Technical Comparison Matrix
            </h3>
            <p className="text-xs text-[#9aa6c4]">
              Direct architectural and feature parity scoring across {data.comparison_matrix.features.length} critical dimensions
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#6b7796]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter features..."
                className="pl-8 pr-3 py-1.5 text-xs bg-[#040a1e]/75 border border-[var(--line-strong)] rounded-lg text-[#f3f6ff] placeholder-[#6b7796] focus:outline-none focus:ring-1 focus:ring-[#5df0a8]"
              />
            </div>

            {/* Category Dropdown */}
            {categories.length > 2 && (
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-[#040a1e] border border-[var(--line-strong)] rounded-lg text-[#f3f6ff] focus:outline-none focus:ring-1 focus:ring-[#5df0a8]"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-[#040a1e]/75 border-b border-[var(--line)] text-xs font-bold text-[#9aa6c4] uppercase tracking-wider">
                <th className="py-3.5 px-4 min-w-[240px]">Feature &amp; Description</th>
                <th className="py-3.5 px-4 text-center min-w-[140px] bg-[#5df0a8]/10 text-[#5df0a8] border-x border-[#5df0a8]/20">
                  <div className="flex items-center justify-center gap-1">
                    <span>{user_product.name} (You)</span>
                  </div>
                </th>
                {competitors.map((comp) => (
                  <th key={comp.name} className="py-3.5 px-4 text-center min-w-[130px]">
                    {comp.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {filteredFeatures.map((row, idx) => (
                <tr
                  key={row.feature}
                  className="hover:bg-white/[0.03] transition-colors"
                >
                  {/* Feature info */}
                  <td className="py-4 px-4">
                    <div className="flex items-start gap-2">
                      <span className="w-5 h-5 rounded-md bg-white/10 text-[#9aa6c4] text-[10px] font-mono flex items-center justify-center font-bold shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-[#f3f6ff]">
                            {row.feature}
                          </p>
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-white/10 text-[#9aa6c4]">
                            {row.category}
                          </span>
                        </div>
                        <p className="text-xs text-[#9aa6c4] mt-0.5">
                          {row.description}
                        </p>
                        {row.notes && (
                          <p className="text-[11px] text-[#6b7796] italic mt-1 flex items-center gap-1">
                            <Info className="w-3 h-3 text-[#6b7796] shrink-0" />
                            {row.notes}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* User product status */}
                  <td className="py-4 px-4 text-center bg-[#5df0a8]/[0.06] border-x border-[#5df0a8]/15 font-bold">
                    {renderStatusBadge(row.user_product)}
                  </td>

                  {/* Competitors statuses */}
                  {competitors.map((comp) => {
                    const status = row.competitors[comp.name] || "Partial";
                    return (
                      <td key={comp.name} className="py-4 px-4 text-center">
                        {renderStatusBadge(status)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Legend */}
        <div className="p-4 bg-[#040a1e]/60 border-t border-[var(--line)] flex flex-wrap items-center justify-between text-xs text-[#9aa6c4] gap-3">
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-semibold text-[#f3f6ff]">Legend:</span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#5df0a8]" />
              <strong>Yes</strong> = Native production capability
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#ffd27a]" />
              <strong>Partial</strong> = Limited, add-on required, or beta
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
              <strong>No</strong> = Unsupported or legacy limitation
            </span>
          </div>
          <span className="text-[11px] text-[#6b7796]">
            Showing {filteredFeatures.length} of {data.comparison_matrix.features.length} technical features
          </span>
        </div>
      </div>
    </div>
  );
}
