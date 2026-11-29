"use client";

import { AnalysisResponse } from "@/types";
import { ensureFrameworks } from "@/lib/ai/frameworks";
import {
  AlertTriangle,
  Compass,
  Flame,
  Gauge,
  Rocket,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";

interface FrameworksTabProps {
  data: AnalysisResponse;
}

const FORCE_META = [
  {
    key: "rivalry" as const,
    label: "Competitive Rivalry",
    subtitle: "Direct feature & price wars among active incumbents",
  },
  {
    key: "new_entrants" as const,
    label: "Threat of New Entrants",
    subtitle: "Ease for AI-native startups or platforms to enter",
  },
  {
    key: "buyer_power" as const,
    label: "Buyer Bargaining Power",
    subtitle: "Switching leverage, POCs, and procurement pushback",
  },
  {
    key: "supplier_power" as const,
    label: "Supplier Bargaining Power",
    subtitle: "Reliance on cloud infra, foundation models, or APIs",
  },
  {
    key: "substitutes" as const,
    label: "Threat of Substitutes",
    subtitle: "DIY scripts, legacy tooling, or bundled hyperscaler suites",
  },
];

function getForceStyle(score: number): {
  label: string;
  barClass: string;
  badgeClass: string;
} {
  if (score >= 7.5) {
    return {
      label: "High Pressure",
      barClass: "bg-gradient-to-r from-[#ffd27a] to-rose-400",
      badgeClass:
        "bg-rose-500/15 text-rose-300 border-rose-500/30",
    };
  }
  if (score >= 4.5) {
    return {
      label: "Moderate Pressure",
      barClass: "bg-gradient-to-r from-[#3a6cff] to-[#ffd27a]",
      badgeClass:
        "bg-[#ffd27a]/15 text-[#ffd27a] border-[#ffd27a]/30",
    };
  }
  return {
    label: "Favorable / Low Risk",
    barClass: "bg-gradient-to-r from-[#2fd38a] to-[#5df0a8]",
    badgeClass:
      "bg-[#5df0a8]/15 text-[#5df0a8] border-[#5df0a8]/30",
  };
}

export function FrameworksTab({ data }: FrameworksTabProps) {
  const { swot, porters_five_forces } = ensureFrameworks(data);
  const avgForce =
    (porters_five_forces.rivalry.score +
      porters_five_forces.new_entrants.score +
      porters_five_forces.buyer_power.score +
      porters_five_forces.supplier_power.score +
      porters_five_forces.substitutes.score) /
    5;

  return (
    <div className="space-y-8">
      {/* Section Header */}
      <div className="print-card glass-panel p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Compass className="w-5 h-5 text-[#5df0a8]" />
            <h2 className="text-lg sm:text-xl font-extrabold text-[#f3f6ff]">
              Strategic Frameworks: SWOT &amp; Porter&apos;s Five Forces
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#9aa6c4]">
            Structured internal/external capability analysis and industry force pressure assessment for{" "}
            <strong className="text-[#f3f6ff]">{data.user_product.name}</strong>.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#040a1e]/75 border border-[var(--line-strong)] text-xs font-bold">
          <Gauge className="w-4 h-4 text-[#5df0a8]" />
          <span className="text-[#9aa6c4]">Avg Industry Pressure:</span>
          <span className="font-mono text-[#5df0a8]">
            {avgForce.toFixed(1)} / 10
          </span>
        </div>
      </div>

      {/* 2x2 Glassmorphism SWOT Matrix Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base sm:text-lg font-bold text-[#f3f6ff]">
            2x2 Strategic SWOT Matrix ({data.user_product.name})
          </h3>
          <span className="text-[11px] font-mono text-[#6b7796] uppercase tracking-wider">
            Internal vs. External Factors
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Strengths */}
          <div className="print-card glass-panel !border-[#5df0a8]/30 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-[#5df0a8]/15 border border-[#5df0a8]/30 text-[#5df0a8] flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4" />
                </span>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#5df0a8] block">
                    Internal Advantage
                  </span>
                  <h4 className="text-base font-extrabold text-[#f3f6ff]">
                    Strengths
                  </h4>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#5df0a8]/12 text-[#5df0a8]">
                {swot.strengths.length} Signals
              </span>
            </div>

            <ul className="space-y-2.5">
              {swot.strengths.map((item, idx) => (
                <li
                  key={idx}
                  className="p-3 rounded-xl bg-[#040a1e]/60 border border-[var(--line)] text-xs sm:text-sm text-[#f3f6ff]/90 flex items-start gap-2.5"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#5df0a8] shrink-0 mt-1.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Weaknesses */}
          <div className="print-card glass-panel !border-[#ffd27a]/30 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-[#ffd27a]/15 border border-[#ffd27a]/30 text-[#ffd27a] flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4" />
                </span>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#ffd27a] block">
                    Internal Gap
                  </span>
                  <h4 className="text-base font-extrabold text-[#f3f6ff]">
                    Weaknesses
                  </h4>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#ffd27a]/12 text-[#ffd27a]">
                {swot.weaknesses.length} Gaps
              </span>
            </div>

            <ul className="space-y-2.5">
              {swot.weaknesses.map((item, idx) => (
                <li
                  key={idx}
                  className="p-3 rounded-xl bg-[#040a1e]/60 border border-[var(--line)] text-xs sm:text-sm text-[#f3f6ff]/90 flex items-start gap-2.5"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#ffd27a] shrink-0 mt-1.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Opportunities */}
          <div className="print-card glass-panel !border-[#3a6cff]/35 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-[#3a6cff]/15 border border-[#3a6cff]/35 text-[#9fc4ff] flex items-center justify-center">
                  <Rocket className="w-4 h-4" />
                </span>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#9fc4ff] block">
                    External Upside
                  </span>
                  <h4 className="text-base font-extrabold text-[#f3f6ff]">
                    Opportunities
                  </h4>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#3a6cff]/15 text-[#9fc4ff]">
                {swot.opportunities.length} Vectors
              </span>
            </div>

            <ul className="space-y-2.5">
              {swot.opportunities.map((item, idx) => (
                <li
                  key={idx}
                  className="p-3 rounded-xl bg-[#040a1e]/60 border border-[var(--line)] text-xs sm:text-sm text-[#f3f6ff]/90 flex items-start gap-2.5"
                >
                  <TrendingUp className="w-3.5 h-3.5 text-[#3a6cff] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Threats */}
          <div className="print-card glass-panel !border-rose-500/30 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 flex items-center justify-center">
                  <Flame className="w-4 h-4" />
                </span>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-rose-300 block">
                    External Risk
                  </span>
                  <h4 className="text-base font-extrabold text-[#f3f6ff]">
                    Threats
                  </h4>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/15 text-rose-300">
                {swot.threats.length} Risks
              </span>
            </div>

            <ul className="space-y-2.5">
              {swot.threats.map((item, idx) => (
                <li
                  key={idx}
                  className="p-3 rounded-xl bg-[#040a1e]/60 border border-[var(--line)] text-xs sm:text-sm text-[#f3f6ff]/90 flex items-start gap-2.5"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400 shrink-0 mt-1.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* 5-Bar Porter's Five Forces Risk Meter */}
      <div className="print-card glass-panel-strong p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-4">
          <div>
            <h3 className="text-lg font-extrabold text-[#f3f6ff] flex items-center gap-2">
              <Gauge className="w-5 h-5 text-[#5df0a8]" />
              Porter&apos;s Five Forces Competitive Risk Meter
            </h3>
            <p className="text-xs text-[#9aa6c4] mt-0.5">
              Scored 1–10 where higher intensity reflects stronger margin compression or competitive pressure.
            </p>
          </div>
          <span className="text-[11px] font-mono text-[#9aa6c4]">
            Scale 1.0 (Favorable) → 10.0 (Severe)
          </span>
        </div>

        <div className="space-y-5">
          {FORCE_META.map((force) => {
            const item = porters_five_forces[force.key];
            const style = getForceStyle(item.score);
            const pct = Math.min(100, Math.max(8, (item.score / 10) * 100));

            return (
              <div
                key={force.key}
                className="p-4 rounded-2xl bg-[#040a1e]/60 border border-[var(--line)] space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm sm:text-base font-bold text-[#f3f6ff]">
                      {force.label}
                    </h4>
                    <p className="text-[11px] text-[#6b7796]">{force.subtitle}</p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${style.badgeClass}`}
                    >
                      {style.label}
                    </span>
                    <span className="font-mono font-extrabold text-sm sm:text-base text-[#f3f6ff] min-w-[54px] text-right">
                      {item.score.toFixed(1)}
                      <span className="text-[11px] text-[#6b7796] font-normal">
                        /10
                      </span>
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="w-full h-3 rounded-full bg-[#060a18] border border-[var(--line)] overflow-hidden p-0.5">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${style.barClass}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <p className="text-xs text-[#9aa6c4] leading-relaxed">
                  {item.explanation}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
