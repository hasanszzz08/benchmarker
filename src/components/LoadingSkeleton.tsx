"use client";

import { useEffect, useState } from "react";
import {
  Loader2,
  CheckCircle2,
  Globe,
  Sparkles,
  Shield,
  BarChart3,
  Swords,
  GitMerge,
} from "lucide-react";
import { AIProviderId, LLMProvider, ProvidersAvailabilityResponse } from "@/types";

interface LoadingSkeletonProps {
  providerMode?: LLMProvider;
  configuredProviders?: ProvidersAvailabilityResponse | null;
}

const STAGES = [
  {
    icon: Globe,
    title: "Parallel Web Scraping with Jina Reader",
    description:
      "Extracting clean markdown content and tech specs from all URLs simultaneously...",
  },
  {
    icon: Sparkles,
    title: "Synthesizing Positioning & Target ICP",
    description:
      "Categorizing competitors into Direct, Indirect, and Emerging tech players...",
  },
  {
    icon: BarChart3,
    title: "Building 8-Feature Matrix & Strategy Charts",
    description:
      "Scoring architectural parity, positioning map coordinates, and Blue Ocean curves...",
  },
  {
    icon: Shield,
    title: "Calculating CPM & Consensus Agreement",
    description:
      "Normalizing weights to 1.00 and scoring 6 strategic Key Success Factors...",
  },
  {
    icon: Swords,
    title: "Generating Tactical Sales Battlecards",
    description:
      "Drafting discovery trap questions, landmines, proof points, and objection scripts...",
  },
];

const PROVIDER_PILLS: Array<{ id: AIProviderId; label: string; modelHint: string }> = [
  { id: "gemini", label: "Google Gemini", modelHint: "gemini-2.5-flash" },
  { id: "anthropic", label: "Anthropic Claude", modelHint: "claude-3-5-haiku-latest" },
  { id: "openai", label: "OpenAI", modelHint: "gpt-4o-mini" },
];

export function LoadingSkeleton({
  providerMode = "auto",
  configuredProviders,
}: LoadingSkeletonProps) {
  const [currentStage, setCurrentStage] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentStage((prev) => (prev < STAGES.length - 1 ? prev + 1 : prev));
    }, 4500);
    return () => clearInterval(interval);
  }, []);

  const isConsensus = providerMode === "consensus";

  return (
    <div className="w-full max-w-5xl mx-auto space-y-8 py-6">
      {/* Progress tracker box */}
      <div className="glass-panel-strong p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#5df0a8]/15 border border-[#5df0a8]/25 text-[#5df0a8] flex items-center justify-center">
              {isConsensus ? (
                <GitMerge className="w-5 h-5 animate-pulse" />
              ) : (
                <Loader2 className="w-5 h-5 animate-spin" />
              )}
            </div>
            <div>
              <h3 className="font-bold text-[#f3f6ff] text-base sm:text-lg">
                {isConsensus
                  ? "Running Multi-AI Consensus Engine"
                  : "Analyzing Tech Competitors"}
              </h3>
              <p className="text-xs text-[#9aa6c4]">
                {isConsensus
                  ? "Executing Gemini, Claude & OpenAI in parallel and merging scores mathematically"
                  : "Running parallel web extraction and multi-model intelligence synthesis"}
              </p>
            </div>
          </div>
          <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-[#5df0a8]/12 text-[#5df0a8] border border-[#5df0a8]/25">
            Step {currentStage + 1} of {STAGES.length}
          </span>
        </div>

        {/* Live Multi-Provider Status Pills */}
        <div className="mb-6 p-3.5 rounded-xl bg-[#040a1e]/60 border border-[var(--line)]">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#9aa6c4] mb-2.5">
            <span>
              {isConsensus
                ? "Parallel Provider Dispatch (45s timeout per engine)"
                : `Active Routing Mode: ${providerMode.toUpperCase()}`}
            </span>
            <span className="font-mono text-[#5df0a8]">Promise.allSettled</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {PROVIDER_PILLS.map((pill) => {
              const isConfigured = configuredProviders
                ? configuredProviders[pill.id]
                : true;
              const isActive =
                (isConsensus && isConfigured) ||
                providerMode === pill.id ||
                (providerMode === "auto" && isConfigured);

              return (
                <div
                  key={pill.id}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg border text-xs transition-all ${
                    isActive
                      ? "bg-[#5df0a8]/10 border-[#5df0a8]/35 text-[#f3f6ff]"
                      : "bg-[#060a18]/50 border-[var(--line)] text-[#6b7796] opacity-65"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {isActive ? (
                      <Loader2 className="w-3.5 h-3.5 text-[#5df0a8] animate-spin shrink-0" />
                    ) : (
                      <span className="w-2 h-2 rounded-full bg-[#6b7796] shrink-0" />
                    )}
                    <div className="truncate">
                      <p className="font-bold truncate">{pill.label}</p>
                      <p className="text-[10px] opacity-75 font-mono truncate">
                        {pill.modelHint}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase shrink-0 ${
                      isActive
                        ? "bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018]"
                        : "bg-white/5 text-[#6b7796]"
                    }`}
                  >
                    {isActive
                      ? isConsensus
                        ? "Parallel"
                        : providerMode === "auto"
                        ? "Ready"
                        : "Active"
                      : "Standby"}
                  </span>
                </div>
              );
            })}
          </div>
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
                    ? "bg-[#5df0a8]/10 border-[#5df0a8]/35 shadow-sm"
                    : isDone
                    ? "bg-[#040a1e]/40 border-[var(--line)] opacity-85"
                    : "opacity-40 border-transparent"
                }`}
              >
                <div className="mt-0.5">
                  {isDone ? (
                    <CheckCircle2 className="w-4 h-4 text-[#5df0a8]" />
                  ) : isCurrent ? (
                    <Loader2 className="w-4 h-4 text-[#5df0a8] animate-spin" />
                  ) : (
                    <Icon className="w-4 h-4 text-[#6b7796]" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p
                      className={`text-xs sm:text-sm font-semibold ${
                        isCurrent
                          ? "text-[#5df0a8]"
                          : isDone
                          ? "text-[#f3f6ff]"
                          : "text-[#6b7796]"
                      }`}
                    >
                      {stage.title}
                    </p>
                    {isCurrent && (
                      <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018] rounded-full">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] sm:text-xs text-[#9aa6c4] mt-0.5">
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-32 glass-panel p-4 space-y-3 animate-shimmer"
            >
              <div className="h-4 w-24 bg-white/10 rounded-md" />
              <div className="h-6 w-3/4 bg-white/10 rounded-md" />
              <div className="h-3 w-1/2 bg-white/10 rounded-md" />
            </div>
          ))}
        </div>

        <div className="glass-panel p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="h-6 w-48 bg-white/10 rounded-md animate-pulse" />
            <div className="h-6 w-24 bg-white/10 rounded-md animate-pulse" />
          </div>
          <div className="space-y-3 pt-2">
            {[1, 2, 3, 4, 5, 6].map((row) => (
              <div
                key={row}
                className="h-10 bg-white/5 rounded-xl animate-pulse flex items-center px-4 justify-between"
              >
                <div className="h-4 w-40 bg-white/10 rounded" />
                <div className="flex gap-4">
                  <div className="h-5 w-16 bg-white/10 rounded-full" />
                  <div className="h-5 w-16 bg-white/10 rounded-full" />
                  <div className="h-5 w-16 bg-white/10 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
