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
      <div className="p-8 text-center text-[#9aa6c4]">
        No battlecards available.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Competitor Selector Pills */}
      <div className="glass-panel p-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-bold text-[#9aa6c4] px-3 uppercase tracking-wider flex items-center gap-1.5">
            <Swords className="w-3.5 h-3.5 text-[#5df0a8]" /> Target:
          </span>
          {battlecards.map((b) => {
            const isSelected = b.competitor_name === activeCard.competitor_name;
            return (
              <button
                key={b.competitor_name}
                type="button"
                onClick={() => setSelectedCompetitor(b.competitor_name)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all flex items-center gap-2 ${
                  isSelected
                    ? "bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018] shadow-md shadow-[#5df0a8]/25"
                    : "text-[#9aa6c4] hover:text-[#f3f6ff] hover:bg-white/5"
                }`}
              >
                <span>vs. {b.competitor_name}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {perspectives.length > 0 && (
            <div className="no-print inline-flex rounded-full bg-[#040a1e]/75 p-1 border border-[var(--line)]">
              <button
                type="button"
                onClick={() => setViewMode("consensus")}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all ${
                  viewMode === "consensus"
                    ? "bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018]"
                    : "text-[#9aa6c4] hover:text-[#f3f6ff]"
                }`}
              >
                <GitMerge className="w-3 h-3" />
                <span>Consensus Playbook</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("perspectives")}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all ${
                  viewMode === "perspectives"
                    ? "bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018]"
                    : "text-[#9aa6c4] hover:text-[#f3f6ff]"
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
            className="text-xs text-[#9aa6c4] hover:text-[#5df0a8] flex items-center gap-1 px-2 py-1 truncate"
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
                className="print-card glass-panel p-5 space-y-4"
              >
                <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
                  <div>
                    <h4 className="text-sm font-extrabold text-[#f3f6ff]">
                      {p.label} Battlecard
                    </h4>
                    <p className="text-[10px] font-mono text-[#6b7796]">
                      {p.modelUsed}
                    </p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#5df0a8]/12 text-[#5df0a8] border border-[#5df0a8]/25 text-[10px] font-bold">
                    vs. {activeCard.competitor_name}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#5df0a8] block mb-1">
                    Quick Killshot Pitch
                  </span>
                  <p className="text-xs font-semibold italic text-[#f3f6ff] bg-[#040a1e]/60 p-2.5 rounded-xl border border-[var(--line)]">
                    &ldquo;{modelCard.quick_pitch}&rdquo;
                  </p>
                </div>

                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#ffd27a] block mb-1">
                    Discovery Trap Question
                  </span>
                  <p className="text-xs text-[#f3f6ff]/90 bg-[#ffd27a]/10 p-2.5 rounded-xl border border-[#ffd27a]/25">
                    {modelCard.trap_question}
                  </p>
                </div>

                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-rose-300 block mb-1">
                    Architecture Landmine
                  </span>
                  <p className="text-xs text-rose-200 bg-rose-500/10 p-2.5 rounded-xl border border-rose-500/25">
                    {modelCard.landmine_question}
                  </p>
                </div>

                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#5df0a8] block mb-1">
                    Proof Point
                  </span>
                  <p className="text-xs text-[#5df0a8] bg-[#5df0a8]/10 p-2.5 rounded-xl border border-[#5df0a8]/25">
                    {modelCard.proof_point}
                  </p>
                </div>

                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#9aa6c4] block mb-1">
                    Objection Talk Track
                  </span>
                  <p className="text-[11px] font-mono whitespace-pre-wrap text-[#9aa6c4] bg-[#040a1e]/75 p-2.5 rounded-xl border border-[var(--line)]">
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
        <div className="print-card glass-panel-strong cta-glow p-5 sm:p-6 relative overflow-hidden">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-[#ffd27a] bg-[#ffd27a]/12 border border-[#ffd27a]/30 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 mb-2.5">
                <Sparkles className="w-3 h-3" />
                Elevator Killshot Positioning
              </span>
              <p className="text-base sm:text-lg font-bold text-[#f3f6ff] italic leading-relaxed">
                &ldquo;{activeCard.quick_pitch}&rdquo;
              </p>
            </div>
            <button
              onClick={() => handleCopy(activeCard.quick_pitch, "pitch")}
              className="btn-ghost inline-flex items-center gap-1.5 !py-1.5 !px-3 text-xs font-semibold shrink-0"
              title="Copy Pitch"
            >
              {copiedKey === "pitch" ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#5df0a8]" />
                  <span className="text-[#5df0a8]">Copied</span>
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
          <div className="print-card glass-panel p-5 sm:p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#ffd27a]/15 border border-[#ffd27a]/25 text-[#ffd27a] flex items-center justify-center font-bold">
                    <Target className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-[#f3f6ff]">
                      Discovery Trap Question
                    </h4>
                    <span className="text-[10px] text-[#9aa6c4]">
                      Guides prospect to expose competitor&apos;s blind spot
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => handleCopy(activeCard.trap_question, "trap")}
                  className="p-1.5 text-[#9aa6c4] hover:text-[#5df0a8] rounded-lg transition-colors"
                  title="Copy question"
                >
                  {copiedKey === "trap" ? (
                    <Check className="w-4 h-4 text-[#5df0a8]" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>

              <div className="p-4 rounded-xl bg-[#ffd27a]/10 border border-[#ffd27a]/25 text-[#f3f6ff] text-sm font-medium italic">
                {activeCard.trap_question}
              </div>
            </div>

            <p className="text-[11px] text-[#9aa6c4] mt-4">
              <strong className="text-[#f3f6ff]">Rep Tip:</strong> Ask this early during discovery. Never mention the competitor
              by name—let the prospect bring up the friction themselves.
            </p>
          </div>

          {/* Landmine Question */}
          <div className="print-card glass-panel p-5 sm:p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-rose-500/15 border border-rose-500/25 text-rose-300 flex items-center justify-center font-bold">
                    <Bomb className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-[#f3f6ff]">
                      Architecture Landmine Question
                    </h4>
                    <span className="text-[10px] text-[#9aa6c4]">
                      Plants technical doubt about scale and pricing limits
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => handleCopy(activeCard.landmine_question, "landmine")}
                  className="p-1.5 text-[#9aa6c4] hover:text-[#5df0a8] rounded-lg transition-colors"
                  title="Copy question"
                >
                  {copiedKey === "landmine" ? (
                    <Check className="w-4 h-4 text-[#5df0a8]" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>

              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/25 text-[#f3f6ff] text-sm font-medium italic">
                {activeCard.landmine_question}
              </div>
            </div>

            <p className="text-[11px] text-[#9aa6c4] mt-4">
              <strong className="text-[#f3f6ff]">Rep Tip:</strong> Ideal when speaking with technical evaluators (VP of Eng,
              Lead Architect) who fear future operational bottlenecks.
            </p>
          </div>
        </div>

        {/* Proof Point Highlight */}
        <div className="print-card glass-panel p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-[#5df0a8]/15 border border-[#5df0a8]/25 text-[#5df0a8] flex items-center justify-center font-bold shrink-0 mt-0.5">
                <FileCheck className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-[#f3f6ff]">
                  Quantifiable Proof Point to Cite
                </h4>
                <p className="text-xs text-[#9aa6c4] mb-2">
                  Concrete metric or customer benchmark to build instant credibility
                </p>
                <p className="text-sm font-semibold text-[#5df0a8] bg-[#5df0a8]/10 border border-[#5df0a8]/25 p-3 rounded-xl">
                  {activeCard.proof_point}
                </p>
              </div>
            </div>
            <button
              onClick={() => handleCopy(activeCard.proof_point, "proof")}
              className="p-1.5 text-[#9aa6c4] hover:text-[#5df0a8] rounded-lg transition-colors shrink-0"
              title="Copy proof point"
            >
              {copiedKey === "proof" ? (
                <Check className="w-4 h-4 text-[#5df0a8]" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Objection Script Terminal Card */}
        <div className="print-card glass-panel p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--line)] mb-4">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#5df0a8]" />
              <span className="text-xs font-bold uppercase tracking-wider text-[#5df0a8]">
                Objection Handling Talk Track: When buyer favors {activeCard.competitor_name}
              </span>
            </div>
            <button
              onClick={() => handleCopy(activeCard.objection_script, "script")}
              className="btn-ghost !py-1.5 !px-3 text-xs font-semibold flex items-center gap-1.5"
            >
              {copiedKey === "script" ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#5df0a8]" />
                  <span className="text-[#5df0a8]">Copied Script</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#9aa6c4]" />
                  <span>Copy Script</span>
                </>
              )}
            </button>
          </div>

          <div className="font-mono text-xs sm:text-sm whitespace-pre-wrap leading-relaxed text-[#f3f6ff]/90 bg-[#040a1e]/75 p-4 rounded-xl border border-[var(--line)]">
            {activeCard.objection_script}
          </div>
        </div>

        {/* When We Win vs When They Win */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* When We Win */}
          <div className="print-card glass-panel !border-[#5df0a8]/25 p-5">
            <div className="flex items-center gap-2 mb-3">
              <span className="w-7 h-7 rounded-lg bg-[#5df0a8]/15 border border-[#5df0a8]/25 text-[#5df0a8] flex items-center justify-center font-bold text-xs">
                🏆
              </span>
              <h4 className="text-sm font-bold text-[#f3f6ff]">
                When We Win (Ideal Scenario)
              </h4>
            </div>
            <ul className="space-y-2 text-xs text-[#9aa6c4]">
              {activeCard.when_we_win.map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-[#5df0a8] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* When They Win */}
          <div className="print-card glass-panel !border-[#ffd27a]/25 p-5">
            <div className="flex items-center gap-2 mb-3">
              <span className="w-7 h-7 rounded-lg bg-[#ffd27a]/15 border border-[#ffd27a]/25 text-[#ffd27a] flex items-center justify-center font-bold text-xs">
                ⚠️
              </span>
              <h4 className="text-sm font-bold text-[#f3f6ff]">
                When They Win (Watch-outs)
              </h4>
            </div>
            <ul className="space-y-2 text-xs text-[#9aa6c4]">
              {activeCard.when_they_win.map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#ffd27a] shrink-0 mt-1.5" />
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
