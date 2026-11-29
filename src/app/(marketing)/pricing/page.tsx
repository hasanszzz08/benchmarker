"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown, Sparkles } from "lucide-react";

const TIERS = [
  {
    name: "Starter",
    badge: "Free Forever",
    monthlyPrice: 0,
    annualPrice: 0,
    description:
      "For solo founders and product builders validating positioning with guest or single-provider workflows.",
    cta: "Start Free in Workspace",
    href: "/analyzer",
    featured: false,
    features: [
      "Jina Reader live URL scraping (up to 3 rivals)",
      "Auto / single AI provider analysis mode",
      "8-Feature Parity Matrix & 6-KSF CPM Scorecard",
      "Interactive Visual Graphs, SWOT & 5 Forces",
      "CSV, PDF & Markdown exports + localStorage history",
    ],
  },
  {
    name: "Pro",
    badge: "Most Popular",
    monthlyPrice: 29,
    annualPrice: 23,
    description:
      "For high-velocity founders, PMMs, and AEs running Multi-AI Consensus and cloud report sharing.",
    cta: "Launch Pro Workflow",
    href: "/analyzer",
    featured: true,
    features: [
      "Everything in Starter",
      "Parallel Multi-AI Consensus Mode (Gemini + Claude + OpenAI)",
      "Consensus Agreement Confidence & Model Perspectives",
      "Google OAuth Cloud Sync + Shareable /report/[slug] links",
      "Weekly automated Change Radar up to 15 domains",
    ],
  },
  {
    name: "Team",
    badge: "GTM Scale",
    monthlyPrice: 99,
    annualPrice: 79,
    description:
      "For revenue organizations standardizing competitive battlecards and continuous market monitoring.",
    cta: "Deploy Team Workspace",
    href: "/analyzer",
    featured: false,
    features: [
      "Everything in Pro",
      "Unlimited cloud report library with RLS security",
      "Unlimited Change Radar watches & cron alerting",
      "Custom API Gateway / Base URL & model overrides",
      "Priority executive frameworks & sales enablement exports",
    ],
  },
];

const FAQS = [
  {
    q: "Can I use BenchMarkr without creating an account or paying?",
    a: "Yes. You can load the full Interactive Sample Demo or run analyses directly in guest mode backed by browser localStorage, including CSV/PDF exports and visual charts.",
  },
  {
    q: "How does Multi-AI Consensus Mode prevent bias?",
    a: "BenchMarkr calls Gemini, Anthropic Claude, and OpenAI concurrently with a shared strict schema, averages CPM & Blue Ocean scores mathematically, applies majority voting on parity features, and reports an Agreement Confidence score.",
  },
  {
    q: "Can I bring my own API keys or OpenAI-compatible gateway?",
    a: "Yes. Inside Section 3 of the Analyzer, you can choose Auto Fallback, Consensus, or individual engines and optionally supply custom session-scoped API credentials or gateway BASE_URL overrides.",
  },
  {
    q: "How are my cloud reports and watched URLs secured?",
    a: "All authenticated cloud records in Supabase enforce Row Level Security (RLS) scoped strictly to auth.uid() = user_id, while public /report/[slug] links only expose explicit shared snapshots.",
  },
];

export default function PricingPage() {
  const [annual, setAnnual] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="max-w-[1180px] mx-auto px-6 py-14 sm:py-20 space-y-16">
      {/* Header + Billing Toggle */}
      <div className="text-center max-w-2xl mx-auto space-y-5">
        <span data-reveal className="eyebrow">
          Transparent Pricing
        </span>
        <h1
          data-reveal
          style={{ ["--rd" as string]: "80ms" }}
          className="text-[clamp(32px,4.8vw,56px)] font-extrabold leading-[1.06] tracking-[-0.03em] text-[#f3f6ff]"
        >
          Clear tiers built for{" "}
          <span className="mint-gradient-text">market offense</span>
        </h1>
        <p
          data-reveal
          style={{ ["--rd" as string]: "160ms" }}
          className="text-base sm:text-lg text-[#9aa6c4]"
        >
          Start free immediately with zero lock-in, or unlock Multi-AI Consensus
          cloud sync and continuous Change Radar.
        </p>

        {/* Monthly / Annual Switch */}
        <div
          data-reveal
          style={{ ["--rd" as string]: "220ms" }}
          className="inline-flex items-center gap-2 p-1.5 rounded-full glass-panel border-[var(--line-strong)]"
        >
          <button
            type="button"
            onClick={() => setAnnual(false)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
              !annual
                ? "bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018]"
                : "text-[#9aa6c4] hover:text-[#f3f6ff]"
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setAnnual(true)}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
              annual
                ? "bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018]"
                : "text-[#9aa6c4] hover:text-[#f3f6ff]"
            }`}
          >
            <span>Annual</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[9px] font-black uppercase ${
                annual
                  ? "bg-[#032018]/15 text-[#032018]"
                  : "bg-[#5df0a8]/15 text-[#5df0a8]"
              }`}
            >
              Save 20%
            </span>
          </button>
        </div>
      </div>

      {/* 3 Pricing Tiers */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        {TIERS.map((tier, idx) => {
          const price = annual ? tier.annualPrice : tier.monthlyPrice;
          return (
            <div
              key={tier.name}
              data-reveal
              style={{ ["--rd" as string]: `${idx * 90}ms` }}
              className={`p-7 flex flex-col justify-between ${
                tier.featured ? "glass-panel-strong cta-glow" : "glass-panel"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h2 className="text-xl font-extrabold text-[#f3f6ff]">
                    {tier.name}
                  </h2>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                      tier.featured
                        ? "bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018]"
                        : "bg-white/10 text-[#9aa6c4]"
                    }`}
                  >
                    {tier.badge}
                  </span>
                </div>

                <div className="flex items-baseline gap-1.5 mb-3">
                  <span className="text-4xl font-black text-[#f3f6ff]">
                    ${price}
                  </span>
                  <span className="text-xs text-[#9aa6c4]">
                    / month{annual && price > 0 ? " (billed annually)" : ""}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-[#9aa6c4] leading-relaxed pb-5 border-b border-[var(--line)]">
                  {tier.description}
                </p>

                <ul className="space-y-3 my-6">
                  {tier.features.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-start gap-2.5 text-xs sm:text-sm text-[#f3f6ff]/90"
                    >
                      <Check className="w-4 h-4 text-[#5df0a8] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href={tier.href}
                className={
                  tier.featured
                    ? "btn btn-primary w-full"
                    : "btn btn-outline w-full"
                }
              >
                {tier.featured && <Sparkles className="w-4 h-4" />}
                <span>{tier.cta}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          );
        })}
      </div>

      {/* FAQ Accordion */}
      <div className="max-w-3xl mx-auto space-y-4">
        <div className="text-center mb-8">
          <span className="eyebrow">Questions &amp; Answers</span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#f3f6ff]">
            Frequently asked questions
          </h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                className="glass-panel overflow-hidden border-[var(--line)]"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-white/[0.03] transition-colors"
                >
                  <span className="text-sm sm:text-base font-bold text-[#f3f6ff]">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#5df0a8] shrink-0 transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-xs sm:text-sm text-[#9aa6c4] leading-relaxed border-t border-[var(--line)] pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
