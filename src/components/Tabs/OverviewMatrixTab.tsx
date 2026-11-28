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
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/50">
            Direct Rival
          </span>
        );
      case "Indirect":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-900/50">
            Indirect Alternative
          </span>
        );
      case "Emerging":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900/50">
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
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60 shadow-xs">
          <Check className="w-3.5 h-3.5 stroke-[3]" />
          Yes
        </span>
      );
    }
    if (status === "No") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60 shadow-xs">
          <X className="w-3.5 h-3.5 stroke-[3]" />
          No
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/60 shadow-xs">
        <Minus className="w-3.5 h-3.5 stroke-[3]" />
        Partial
      </span>
    );
  };

  return (
    <div className="space-y-8">
      {/* Executive Summary Card */}
      <div className="bg-gradient-to-br from-indigo-950/30 via-slate-900/60 to-slate-950 border border-indigo-500/20 dark:border-indigo-900/40 rounded-2xl p-6 sm:p-8 backdrop-blur-sm relative overflow-hidden shadow-xl">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center gap-2 mb-3">
          <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-400 text-xs font-extrabold uppercase tracking-wider border border-indigo-500/30 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            Executive Synthesis
          </span>
          <span className="text-xs text-slate-400">
            Analysis of {competitors.length} competitors against {user_product.name}
          </span>
        </div>

        <p className="text-sm sm:text-base text-slate-200 leading-relaxed font-normal">
          {executive_summary}
        </p>

        {/* Strategic Recommendations */}
        {strategic_recommendations && strategic_recommendations.length > 0 && (
          <div className="mt-5 pt-5 border-t border-slate-800/80">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
              <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
              Strategic Action Directives
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {strategic_recommendations.map((rec, i) => (
                <div
                  key={i}
                  className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 text-xs text-slate-300 flex items-start gap-2.5"
                >
                  <span className="w-5 h-5 rounded-full bg-indigo-600/30 text-indigo-400 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <span>{rec}</span>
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
            <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Target className="w-5 h-5 text-indigo-500" />
              Competitor Positioning Profiles
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Detailed breakdown of market positioning, target ICP, pricing models, and key weaknesses
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* User's Own Product Card */}
          <div className="bg-white dark:bg-slate-900/90 rounded-2xl border-2 border-indigo-500/60 dark:border-indigo-500/40 p-5 shadow-lg shadow-indigo-500/10 flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 px-3 py-1 bg-indigo-600 text-white text-[10px] font-black uppercase tracking-wider rounded-bl-xl shadow-sm">
              Your Product (Subject)
            </div>

            <div>
              <div className="mb-3">
                <h4 className="text-lg font-black text-slate-900 dark:text-white tracking-tight">
                  {user_product.name}
                </h4>
                <a
                  href={user_product.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 mt-0.5 truncate"
                >
                  {user_product.url}
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-slate-400 font-medium block mb-0.5">Positioning:</span>
                  <p className="text-slate-700 dark:text-slate-300 font-medium">
                    {user_product.positioning}
                  </p>
                </div>

                <div>
                  <span className="text-slate-400 font-medium block mb-0.5">Target ICP:</span>
                  <p className="text-slate-700 dark:text-slate-300 font-medium">
                    {user_product.target_icp}
                  </p>
                </div>

                <div>
                  <span className="text-slate-400 font-medium block mb-1">Key Differentiators:</span>
                  <ul className="space-y-1">
                    {user_product.key_differentiators.map((diff, i) => (
                      <li key={i} className="flex items-start gap-1.5 text-slate-700 dark:text-slate-300">
                        <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{diff}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
              <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                Core Benchmark Anchor
              </span>
            </div>
          </div>

          {/* Competitors Cards */}
          {competitors.map((comp) => (
            <div
              key={comp.name}
              className="bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <h4 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                      {comp.name}
                    </h4>
                    <a
                      href={comp.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1 mt-0.5 truncate"
                    >
                      {comp.url}
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  </div>
                  {getCategoryBadge(comp.category)}
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <span className="text-slate-400 font-medium block mb-0.5">Positioning:</span>
                    <p className="text-slate-700 dark:text-slate-300 font-medium">
                      {comp.positioning}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <DollarSign className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span className="text-slate-400">Pricing:</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {comp.pricing_model}
                    </span>
                  </div>

                  {/* Strengths */}
                  <div>
                    <span className="text-slate-400 font-medium block mb-1">Strengths:</span>
                    <ul className="space-y-1">
                      {comp.strengths.slice(0, 3).map((st, i) => (
                        <li key={i} className="flex items-start gap-1.5 text-slate-700 dark:text-slate-300">
                          <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                          <span>{st}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Weaknesses */}
                  <div>
                    <span className="text-slate-400 font-medium block mb-1">Vulnerabilities:</span>
                    <ul className="space-y-1">
                      {comp.weaknesses.slice(0, 3).map((wk, i) => (
                        <li key={i} className="flex items-start gap-1.5 text-slate-700 dark:text-slate-300">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                          <span>{wk}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Winning Angle & Watch Toggle */}
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 block mb-1">
                    How To Win:
                  </span>
                  <p className="text-xs text-slate-600 dark:text-slate-300 italic bg-slate-50 dark:bg-slate-950/60 p-2 rounded-lg border border-slate-200/60 dark:border-slate-800/60">
                    &ldquo;{comp.winning_angle}&rdquo;
                  </p>
                </div>

                {!readOnly && onToggleWatch && (
                  <button
                    type="button"
                    disabled={watchingBusyUrl === comp.url}
                    onClick={() => onToggleWatch(comp.url)}
                    className={`no-print w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                      watchedUrls?.has(comp.url)
                        ? "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60"
                        : "bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400"
                    }`}
                  >
                    {watchingBusyUrl === comp.url ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Updating Watch...</span>
                      </>
                    ) : watchedUrls?.has(comp.url) ? (
                      <>
                        <BellRing className="w-3.5 h-3.5 text-emerald-500" />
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
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-lg shadow-slate-200/50 dark:shadow-none">
        {/* Table Header & Search */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-indigo-500" />
              8-Feature Technical Comparison Matrix
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Direct architectural and feature parity scoring across 8 critical dimensions
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter features..."
                className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {/* Category Dropdown */}
            {categories.length > 2 && (
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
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
              <tr className="bg-slate-50/80 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-4 min-w-[240px]">Feature & Description</th>
                <th className="py-3.5 px-4 text-center min-w-[140px] bg-indigo-50/60 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300 border-x border-indigo-200/50 dark:border-indigo-900/50">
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
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {filteredFeatures.map((row, idx) => (
                <tr
                  key={row.feature}
                  className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors"
                >
                  {/* Feature info */}
                  <td className="py-4 px-4">
                    <div className="flex items-start gap-2">
                      <span className="w-5 h-5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[10px] font-mono flex items-center justify-center font-bold shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-slate-900 dark:text-slate-100">
                            {row.feature}
                          </p>
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                            {row.category}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {row.description}
                        </p>
                        {row.notes && (
                          <p className="text-[11px] text-slate-400 dark:text-slate-500 italic mt-1 flex items-center gap-1">
                            <Info className="w-3 h-3 text-slate-400 shrink-0" />
                            {row.notes}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* User product status */}
                  <td className="py-4 px-4 text-center bg-indigo-50/40 dark:bg-indigo-950/20 border-x border-indigo-200/40 dark:border-indigo-900/40 font-bold">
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
        <div className="p-4 bg-slate-50 dark:bg-slate-950/80 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between text-xs text-slate-500 gap-3">
          <div className="flex items-center gap-4">
            <span className="font-semibold text-slate-700 dark:text-slate-300">Legend:</span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <strong>Yes</strong> = Native production capability
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              <strong>Partial</strong> = Limited, add-on required, or beta
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              <strong>No</strong> = Unsupported or legacy limitation
            </span>
          </div>
          <span className="text-[11px] text-slate-400">
            Showing {filteredFeatures.length} of 8 technical features
          </span>
        </div>
      </div>
    </div>
  );
}
