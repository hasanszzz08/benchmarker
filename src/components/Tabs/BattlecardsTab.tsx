"use client";

import { useState } from "react";
import { Battlecard, ProviderPerspective } from "@/types";
import {
  Swords,
  Copy,
  Check,
  Target,
  Bomb,
  ExternalLink,
  MessageSquare,
  FileCheck,
  Sparkles,
  GitMerge,
  Columns3,
} from "lucide-react";

interface BattlecardsTabProps {
  battlecards: Battlecard[];
  providerBreakdown?: Record<string, ProviderPerspective>;
}

export function BattlecardsTab({
  battlecards,
  providerBreakdown,
}: BattlecardsTabProps) {
  const [selectedCompetitor, setSelectedCompetitor] = useState<string>(
    battlecards[0]?.competitor_name || ""
  );
  const [viewMode, setViewMode] = useState<"consensus" | "perspectives">("consensus");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const perspectives = providerBreakdown ? Object.values(providerBreakdown) : [];

  const activeCard =
    battlecards.find((b) => b.competitor_name === selectedCompetitor) ||
    battlecards[0];

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  if (!activeCard) {
    return (
      <div className="p-8 text-center text-slate-500">
        No battlecards available.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Competitor Selector Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-2 bg-slate-100 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-bold text-slate-400 px-3 uppercase tracking-wider flex items-center gap-1">
            <Swords className="w-3.5 h-3.5 text-indigo-500" /> Target:
          </span>
          {battlecards.map((b) => {
            const isSelected = b.competitor_name === activeCard.competitor_name;
            return (
              <button
                key={b.competitor_name}
                type="button"
                onClick={() => setSelectedCompetitor(b.competitor_name)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 ${
                  isSelected
                    ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/25"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-slate-800/60"
                }`}
              >
                <span>vs. {b.competitor_name}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {perspectives.length > 0 && (
            <div className="no-print inline-flex rounded-xl bg-white dark:bg-slate-950 p-1 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setViewMode("consensus")}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                  viewMode === "consensus"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <GitMerge className="w-3 h-3" />
                <span>Consensus Playbook</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("perspectives")}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                  viewMode === "perspectives"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Columns3 className="w-3 h-3" />
                <span>Model Perspectives ({perspectives.length})</span>
              </button>
            </div>
          )}

          <a
            href={activeCard.competitor_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-slate-500 hover:text-indigo-500 flex items-center gap-1 px-2 py-1 truncate"
          >
            {activeCard.competitor_url}
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* Model Perspectives Comparison View */}
      {viewMode === "perspectives" && perspectives.length > 0 ? (
        <div
          className={`grid grid-cols-1 ${
            perspectives.length >= 3
              ? "lg:grid-cols-3"
              : perspectives.length === 2
              ? "lg:grid-cols-2"
              : "lg:grid-cols-1"
          } gap-5`}
        >
          {perspectives.map((p) => {
            const modelCard =
              p.battlecards.find(
                (b) =>
                  b.competitor_name.toLowerCase() ===
                  activeCard.competitor_name.toLowerCase()
              ) || p.battlecards[0];

            if (!modelCard) return null;

            return (
              <div
                key={p.provider}
                className="print-card bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4"
              >
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      {p.label} Battlecard
                    </h4>
                    <p className="text-[10px] font-mono text-slate-400">
                      {p.modelUsed}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 text-[10px] font-bold">
                    vs. {activeCard.competitor_name}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400 block mb-1">
                    Quick Killshot Pitch
                  </span>
                  <p className="text-xs font-semibold italic text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-950/60 p-2.5 rounded-xl border border-slate-200/70 dark:border-slate-800/70">
                    &ldquo;{modelCard.quick_pitch}&rdquo;
                  </p>
                </div>

                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400 block mb-1">
                    Discovery Trap Question
                  </span>
                  <p className="text-xs text-slate-700 dark:text-slate-300 bg-amber-50/50 dark:bg-amber-950/20 p-2.5 rounded-xl border border-amber-200/60 dark:border-amber-900/40">
                    {modelCard.trap_question}
                  </p>
                </div>

                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-rose-600 dark:text-rose-400 block mb-1">
                    Architecture Landmine
                  </span>
                  <p className="text-xs text-slate-700 dark:text-slate-300 bg-rose-50/50 dark:bg-rose-950/20 p-2.5 rounded-xl border border-rose-200/60 dark:border-rose-900/40">
                    {modelCard.landmine_question}
                  </p>
                </div>

                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 block mb-1">
                    Proof Point
                  </span>
                  <p className="text-xs text-emerald-800 dark:text-emerald-300 bg-emerald-50/60 dark:bg-emerald-950/20 p-2.5 rounded-xl border border-emerald-200/60 dark:border-emerald-900/40">
                    {modelCard.proof_point}
                  </p>
                </div>

                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">
                    Objection Talk Track
                  </span>
                  <p className="text-[11px] font-mono whitespace-pre-wrap text-slate-700 dark:text-slate-300 bg-slate-100/80 dark:bg-slate-950/80 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                    {modelCard.objection_script}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Main Battlecard Content */
        <div className="space-y-6">
        {/* Quick Pitch Killshot Banner */}
        <div className="bg-gradient-to-r from-indigo-900/60 via-slate-900 to-violet-950/60 border border-indigo-500/30 rounded-2xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 mb-2">
                <Sparkles className="w-3 h-3" />
                Elevator Killshot Positioning
              </span>
              <p className="text-base sm:text-lg font-bold text-white italic leading-relaxed">
                &ldquo;{activeCard.quick_pitch}&rdquo;
              </p>
            </div>
            <button
              onClick={() => handleCopy(activeCard.quick_pitch, "pitch")}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-all border border-white/10"
              title="Copy Pitch"
            >
              {copiedKey === "pitch" ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* 2-Column Tactical Questions: Trap Question vs Landmine Question */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Trap Question */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center font-bold">
                    <Target className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      Discovery Trap Question
                    </h4>
                    <span className="text-[10px] text-slate-400">
                      Guides prospect to expose competitor&apos;s blind spot
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => handleCopy(activeCard.trap_question, "trap")}
                  className="p-1.5 text-slate-400 hover:text-indigo-500 rounded-lg transition-colors"
                  title="Copy question"
                >
                  {copiedKey === "trap" ? (
                    <Check className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>

              <div className="p-4 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 text-slate-800 dark:text-slate-200 text-sm font-medium italic">
                {activeCard.trap_question}
              </div>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-4">
              <strong>Rep Tip:</strong> Ask this early during discovery. Never mention the competitor
              by name—let the prospect bring up the friction themselves.
            </p>
          </div>

          {/* Landmine Question */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center font-bold">
                    <Bomb className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      Architecture Landmine Question
                    </h4>
                    <span className="text-[10px] text-slate-400">
                      Plants technical doubt about scale and pricing limits
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => handleCopy(activeCard.landmine_question, "landmine")}
                  className="p-1.5 text-slate-400 hover:text-indigo-500 rounded-lg transition-colors"
                  title="Copy question"
                >
                  {copiedKey === "landmine" ? (
                    <Check className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>

              <div className="p-4 rounded-xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/60 dark:border-rose-900/40 text-slate-800 dark:text-slate-200 text-sm font-medium italic">
                {activeCard.landmine_question}
              </div>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-4">
              <strong>Rep Tip:</strong> Ideal when speaking with technical evaluators (VP of Eng,
              Lead Architect) who fear future operational bottlenecks.
            </p>
          </div>
        </div>

        {/* Proof Point Highlight */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center font-bold shrink-0 mt-0.5">
                <FileCheck className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Quantifiable Proof Point to Cite
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                  Concrete metric or customer benchmark to build instant credibility
                </p>
                <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/40 p-3 rounded-xl">
                  {activeCard.proof_point}
                </p>
              </div>
            </div>
            <button
              onClick={() => handleCopy(activeCard.proof_point, "proof")}
              className="p-1.5 text-slate-400 hover:text-indigo-500 rounded-lg transition-colors shrink-0"
              title="Copy proof point"
            >
              {copiedKey === "proof" ? (
                <Check className="w-4 h-4 text-emerald-500" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Objection Script Terminal Card */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl text-slate-200">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-indigo-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                Objection Handling Talk Track: When buyer favors {activeCard.competitor_name}
              </span>
            </div>
            <button
              onClick={() => handleCopy(activeCard.objection_script, "script")}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-all text-slate-200"
            >
              {copiedKey === "script" ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copied Script</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-400" />
                  <span>Copy Script</span>
                </>
              )}
            </button>
          </div>

          <div className="font-mono text-xs sm:text-sm whitespace-pre-wrap leading-relaxed text-slate-300 bg-slate-900/60 p-4 rounded-xl border border-slate-800/80">
            {activeCard.objection_script}
          </div>
        </div>

        {/* When We Win vs When They Win */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* When We Win */}
          <div className="bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-950/80 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <span className="w-6 h-6 rounded-md bg-emerald-500/10 text-emerald-500 flex items-center justify-center font-bold text-xs">
                🏆
              </span>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                When We Win (Ideal Scenario)
              </h4>
            </div>
            <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
              {activeCard.when_we_win.map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* When They Win */}
          <div className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-950/80 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <span className="w-6 h-6 rounded-md bg-amber-500/10 text-amber-500 flex items-center justify-center font-bold text-xs">
                ⚠️
              </span>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                When They Win (Watch-outs)
              </h4>
            </div>
            <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
              {activeCard.when_they_win.map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0 mt-1.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      )}
    </div>
  );
}
