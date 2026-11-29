import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Compass,
  Crosshair,
  FileSpreadsheet,
  GitMerge,
  Globe,
  Radio,
} from "lucide-react";

const PILLARS = [
  {
    number: "01",
    icon: Globe,
    name: "Jina Reader Live Extraction",
    headline: "Zero-brittle live Markdown ingestion",
    description:
      "Every analysis fetches clean, rendered Markdown directly from your product page and up to three competitor domains in parallel with 8-second timeouts and noise stripping.",
    highlights: [
      "Extracts positioning hero copy, pricing tiers, and feature specs",
      "Bypasses fragile HTML DOM scraping selectors automatically",
      "Handles protected domains cleanly with intelligent domain inference fallback",
    ],
  },
  {
    number: "02",
    icon: GitMerge,
    name: "Multi-AI Consensus Engine",
    headline: "Three frontier models. One objective score.",
    description:
      "Stop trusting single-model hallucinations. Consensus Mode dispatches Google Gemini, Anthropic Claude, and OpenAI concurrently via Promise.allSettled and mathematically merges their scoring.",
    highlights: [
      "Averages CPM Key Success Factors & visual map scores across models",
      "Uses ordinal majority vote (Yes / Partial / No) on feature matrices",
      "Computes an Agreement Confidence % metric and Model Perspectives tabs",
    ],
  },
  {
    number: "03",
    icon: BarChart3,
    name: "Visual Strategy Charts & Frameworks",
    headline: "Boardroom visuals, SWOT, and Porter's 5 Forces",
    description:
      "Inspect full-screen interactive Recharts dashboards alongside weighted Competitive Profile Matrices (CPM), 2x2 SWOT grids, and Porter's Five Forces competitive pressure meters.",
    highlights: [
      "CPM Weighted Score Bars & 6-KSF Capability Radar",
      "2x2 Perceptual Positioning Map & Blue Ocean Value Curve",
      "One-click Excel/Google Sheets CSV, PDF Print & Markdown export",
    ],
  },
  {
    number: "04",
    icon: Crosshair,
    name: "Lethal Sales Battlecards",
    headline: "Turn positioning gaps into closed-won revenue",
    description:
      "Equip account executives and founders with ready-to-read competitive battlecards tailored specifically to each rival in your market.",
    highlights: [
      "1-sentence elevator killshots & quantifiable proof points",
      "Discovery trap questions & architectural landmines per rival",
      "Turn-by-turn objection handling scripts with one-click copy & print",
    ],
  },
  {
    number: "05",
    icon: Radio,
    name: "Automated Change Radar",
    headline: "Never get blindsided by a competitor repricing",
    description:
      "Watch competitor URLs continuously from your Supabase cloud account. Normalized SHA-256 content snapshots detect messaging pivots and summarize shifts automatically via Vercel Cron.",
    highlights: [
      "User-scoped Supabase Row Level Security (RLS) protection",
      "Automated weekly scheduled scans plus instant manual Check Now",
      "AI-generated 2-sentence diff summaries when snapshots diverge",
    ],
  },
];

export default function FeaturesPage() {
  return (
    <div className="max-w-[1180px] mx-auto px-6 py-14 sm:py-20 space-y-16">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-5">
        <span data-reveal className="eyebrow">
          5 Intelligence Pillars
        </span>
        <h1
          data-reveal
          style={{ ["--rd" as string]: "80ms" }}
          className="text-[clamp(32px,4.8vw,56px)] font-extrabold leading-[1.06] tracking-[-0.03em] text-[#f3f6ff]"
        >
          Built from the telemetry up for{" "}
          <span className="mint-gradient-text">GTM precision</span>
        </h1>
        <p
          data-reveal
          style={{ ["--rd" as string]: "160ms" }}
          className="text-base sm:text-lg text-[#9aa6c4] leading-relaxed"
        >
          Explore every stage of the BenchMarkr pipeline—from parallel web
          scraping and consensus scoring to dedicated visual workspaces and CSV
          spreadsheet exports.
        </p>
      </div>

      {/* 5 Pillars Detailed Cards */}
      <div className="space-y-6">
        {PILLARS.map((pillar, idx) => {
          const Icon = pillar.icon;
          return (
            <article
              key={pillar.number}
              data-reveal
              style={{ ["--rd" as string]: `${idx * 70}ms` }}
              className="glass-panel-strong p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
            >
              <div className="lg:col-span-7 space-y-3">
                <div className="flex items-center gap-3">
                  <span className="card-icon !w-10 !h-10">
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="text-xs font-mono font-bold text-[#5df0a8] tracking-[0.14em] uppercase">
                    Pillar {pillar.number} · {pillar.name}
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#f3f6ff]">
                  {pillar.headline}
                </h2>
                <p className="text-sm sm:text-base text-[#9aa6c4] leading-relaxed">
                  {pillar.description}
                </p>
              </div>

              <div className="lg:col-span-5 bg-[#040a1e]/60 border border-[var(--line)] rounded-2xl p-5 space-y-2.5">
                {pillar.highlights.map((hl) => (
                  <div
                    key={hl}
                    className="flex items-start gap-2.5 text-xs sm:text-sm text-[#f3f6ff]/90"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#5df0a8] shrink-0 mt-0.5" />
                    <span>{hl}</span>
                  </div>
                ))}
              </div>
            </article>
          );
        })}
      </div>

      {/* Bonus Exports Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-panel p-6 flex items-start gap-4">
          <div className="card-icon shrink-0">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-[#f3f6ff]">
              Dedicated SWOT &amp; Porter&apos;s 5 Forces Route
            </h3>
            <p className="text-sm text-[#9aa6c4] mt-1 leading-relaxed">
              Every run synthesizes internal Strengths/Weaknesses, external
              Opportunities/Threats, and 5 competitive force intensity meters
              on <code className="text-[#5df0a8]">/frameworks</code>.
            </p>
          </div>
        </div>

        <div className="glass-panel p-6 flex items-start gap-4">
          <div className="card-icon shrink-0">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-[#f3f6ff]">
              One-Click Excel / Google Sheets CSV Export
            </h3>
            <p className="text-sm text-[#9aa6c4] mt-1 leading-relaxed">
              Export your complete 8-feature Comparison Matrix and weighted CPM
              Scorecard directly to <code className="text-[#5df0a8]">.csv</code>{" "}
              alongside PDF and Markdown briefings.
            </p>
          </div>
        </div>
      </div>

      {/* CTA */}
      <div className="text-center pt-4">
        <Link href="/analyzer" className="btn btn-primary">
          <span>Open Analyzer Workspace</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
