"use client";

import { useEffect, useState } from "react";
import { Loader2, CheckCircle2, Globe, Sparkles, Shield, BarChart3, Swords } from "lucide-react";

const STAGES = [
  {
    icon: Globe,
    title: "Parallel Web Scraping with Jina Reader",
    description: "Extracting clean markdown content and tech specs from all URLs simultaneously...",
  },
  {
    icon: Sparkles,
    title: "Synthesizing Positioning & Target ICP",
    description: "Categorizing competitors into Direct, Indirect, and Emerging tech players...",
  },
  {
    icon: BarChart3,
    title: "Building 8-Feature Comparison Matrix",
    description: "Scoring architectural parity, APIs, enterprise SSO, and developer tooling...",
  },
  {
    icon: Shield,
    title: "Calculating CPM (Competitive Profile Matrix)",
    description: "Normalizing weights to 1.00 and scoring 6 strategic Key Success Factors...",
  },
  {
    icon: Swords,
    title: "Generating Tactical Sales Battlecards",
    description: "Drafting discovery trap questions, landmines, proof points, and objection scripts...",
  },
];

export function LoadingSkeleton() {
  const [currentStage, setCurrentStage] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentStage((prev) => (prev < STAGES.length - 1 ? prev + 1 : prev));
    }, 4500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="w-full max-w-5xl mx-auto space-y-8 py-6">
      {/* Progress tracker box */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl shadow-indigo-500/5">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Loader2 className="w-5 h-5 animate-spin" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base sm:text-lg">
                Analyzing Tech Competitors
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Running real-time extraction and multi-model AI intelligence synthesis
              </p>
            </div>
          </div>
          <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/60">
            Step {currentStage + 1} of {STAGES.length}
          </span>
        </div>

        {/* Steps display */}
        <div className="space-y-3.5">
          {STAGES.map((stage, idx) => {
            const Icon = stage.icon;
            const isDone = idx < currentStage;
            const isCurrent = idx === currentStage;

            return (
              <div
                key={stage.title}
                className={`flex items-start gap-3 p-3 rounded-xl border transition-all duration-300 ${
                  isCurrent
                    ? "bg-indigo-50/60 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800/80 shadow-sm"
                    : isDone
                    ? "bg-slate-50 dark:bg-slate-950/40 border-slate-200/50 dark:border-slate-800/50 opacity-80"
                    : "opacity-40 border-transparent"
                }`}
              >
                <div className="mt-0.5">
                  {isDone ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  ) : isCurrent ? (
                    <Loader2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 animate-spin" />
                  ) : (
                    <Icon className="w-4 h-4 text-slate-400" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p
                      className={`text-xs sm:text-sm font-semibold ${
                        isCurrent
                          ? "text-indigo-900 dark:text-indigo-200"
                          : isDone
                          ? "text-slate-700 dark:text-slate-300"
                          : "text-slate-400 dark:text-slate-500"
                      }`}
                    >
                      {stage.title}
                    </p>
                    {isCurrent && (
                      <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.2 bg-indigo-600 text-white rounded">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {stage.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Shimmer Skeletons for UI Dashboard */}
      <div className="space-y-6">
        {/* Metric cards skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-32 rounded-2xl bg-slate-200/60 dark:bg-slate-800/50 animate-pulse p-4 space-y-3"
            >
              <div className="h-4 w-24 bg-slate-300 dark:bg-slate-700 rounded-md" />
              <div className="h-6 w-3/4 bg-slate-300 dark:bg-slate-700 rounded-md" />
              <div className="h-3 w-1/2 bg-slate-300 dark:bg-slate-700 rounded-md" />
            </div>
          ))}
        </div>

        {/* Matrix table skeleton */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="h-6 w-48 bg-slate-200 dark:bg-slate-800 rounded-md animate-pulse" />
            <div className="h-6 w-24 bg-slate-200 dark:bg-slate-800 rounded-md animate-pulse" />
          </div>
          <div className="space-y-3 pt-2">
            {[1, 2, 3, 4, 5, 6].map((row) => (
              <div
                key={row}
                className="h-10 bg-slate-100 dark:bg-slate-800/40 rounded-xl animate-pulse flex items-center px-4 justify-between"
              >
                <div className="h-4 w-40 bg-slate-200 dark:bg-slate-700 rounded" />
                <div className="flex gap-4">
                  <div className="h-5 w-16 bg-slate-200 dark:bg-slate-700 rounded-full" />
                  <div className="h-5 w-16 bg-slate-200 dark:bg-slate-700 rounded-full" />
                  <div className="h-5 w-16 bg-slate-200 dark:bg-slate-700 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
