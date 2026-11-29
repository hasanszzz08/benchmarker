"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  Crosshair,
  GitMerge,
  Globe,
  Play,
  Radio,
  SlidersHorizontal,
} from "lucide-react";
import { SAMPLE_DEMO_REPORT } from "@/lib/sampleReport";

const FEATURE_ORBIT = [
  {
    icon: Globe,
    title: "Live Jina Scraping",
    description:
      "Extracts clean, LLM-ready Markdown directly from competitor homepages, pricing tables, and docs in seconds.",
  },
  {
    icon: GitMerge,
    title: "Multi-AI Consensus",
    description:
      "Dispatches Gemini, Claude, and OpenAI simultaneously, merges CPM weights mathematically, and quantifies model agreement.",
  },
  {
    icon: BarChart3,
    title: "Visual Strategy Charts",
    description:
      "Interactive quadrant positioning maps, Blue Ocean strategy curves, and Recharts score comparisons built for leadership decks.",
  },
  {
    icon: Crosshair,
    title: "Lethal Sales Battlecards",
    description:
      "Generates deal-winning elevator killshots, trap questions, landmines, and objection scripts per competitor.",
  },
  {
    icon: SlidersHorizontal,
    title: "CPM & Strategic Frameworks",
    description:
      "Benchmarks products across 6 Key Success Factors plus automated SWOT quadrants and Porter's Five Forces.",
  },
  {
    icon: Radio,
    title: "Weekly Change Radar",
    description:
      "Tracks live competitor URL hashes in Supabase via Vercel Cron and diffs messaging or pricing shifts automatically.",
  },
];

const ORBIT_STATS = [
  { value: "3×", label: "Multi-Model Consensus" },
  { value: "8+", label: "Parity Dimensions" },
  { value: "67%", label: "Higher Win-Rate Potential" },
  { value: "<45s", label: "Full Intel Generation" },
];

export default function MarketingHomePage() {
  const router = useRouter();

  const handleTrySampleDemo = () => {
    try {
      sessionStorage.setItem(
        "benchmarkr_active_report_v1",
        JSON.stringify(SAMPLE_DEMO_REPORT)
      );
    } catch {
      // Proceed cleanly even if sessionStorage is restricted
    }
    router.push("/analytics");
  };

  return (
    <>
      {/* Hero Section */}
      <section className="min-h-[86vh] flex flex-col justify-between px-6 pt-8 pb-10 max-w-[1180px] mx-auto">
        <div className="flex-1 flex flex-col items-center justify-center text-center -translate-y-[4vh] sm:-translate-y-[5vh]">
          <span
            data-reveal
            style={{ ["--rd" as string]: "20ms" }}
            className="eyebrow"
          >
            Automated B2B Competitive Intelligence
          </span>

          <h1
            data-reveal
            style={{ ["--rd" as string]: "60ms" }}
            className="text-[clamp(34px,5.2vw,64px)] font-extrabold leading-[1.04] tracking-[-0.03em] max-w-[15ch] text-[#f3f6ff] drop-shadow-[0_2px_50px_rgba(0,0,0,0.55)]"
          >
            Outmaneuver Your Tech{" "}
            <span className="mint-gradient-text">Competitors</span>
          </h1>

          <p
            data-reveal
            style={{ ["--rd" as string]: "180ms" }}
            className="mt-6 max-w-[590px] text-[clamp(16px,2vw,19px)] leading-[1.6] text-[#9aa6c4] drop-shadow-[0_1px_24px_rgba(0,0,0,0.55)]"
          >
            Scrape live pricing and positioning with Jina Reader, synthesize
            Multi-AI Consensus across Gemini, Claude &amp; OpenAI, and inspect
            interactive strategy graphs, SWOT matrices, and battlecards in dedicated workspaces.
          </p>

          <div
            data-reveal
            style={{ ["--rd" as string]: "300ms" }}
            className="mt-9 flex flex-wrap items-center justify-center gap-3.5"
          >
            <Link href="/analyzer" className="btn btn-primary">
              <span>Launch Live Analysis</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={handleTrySampleDemo}
              className="btn btn-outline"
            >
              <Play className="w-4 h-4 text-[#5df0a8]" />
              <span>Explore Demo Graphs</span>
            </button>
          </div>
        </div>

        {/* Powered-by Tech Strip */}
        <div
          data-reveal
          style={{ ["--rd" as string]: "420ms" }}
          className="text-center pt-4 pb-4"
        >
          <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#6b7796] mb-3.5">
            Powered by multi-model intelligence &amp; cloud infra
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2.5 text-[15px] sm:text-[17px] font-bold text-[#6b7796]">
            <span className="hover:text-[#f3f6ff] transition-colors">Jina Reader</span>
            <span className="text-[#5df0a8]/40">·</span>
            <span className="hover:text-[#f3f6ff] transition-colors">Gemini</span>
            <span className="text-[#5df0a8]/40">·</span>
            <span className="hover:text-[#f3f6ff] transition-colors">Claude</span>
            <span className="text-[#5df0a8]/40">·</span>
            <span className="hover:text-[#f3f6ff] transition-colors">OpenAI</span>
            <span className="text-[#5df0a8]/40">·</span>
            <span className="hover:text-[#f3f6ff] transition-colors">Recharts</span>
            <span className="text-[#5df0a8]/40">·</span>
            <span className="hover:text-[#f3f6ff] transition-colors">Supabase</span>
          </div>
        </div>
      </section>

      {/* Feature Orbit Grid */}
      <section className="section-wrap">
        <div className="text-center max-w-[680px] mx-auto mb-12 sm:mb-16">
          <span data-reveal className="eyebrow">
            Everything in orbit
          </span>
          <h2
            data-reveal
            style={{ ["--rd" as string]: "80ms" }}
            className="text-[clamp(30px,4.4vw,50px)] font-extrabold leading-[1.05] tracking-[-0.02em] text-[#f3f6ff] drop-shadow-[0_2px_40px_rgba(0,0,0,0.6)]"
          >
            One workspace to decode your competitive landscape
          </h2>
          <p
            data-reveal
            style={{ ["--rd" as string]: "160ms" }}
            className="mt-4 text-[17px] sm:text-[18px] leading-[1.65] text-[#9aa6c4]"
          >
            Unify live scraping, multi-model consensus math, visual strategy
            mapping, SWOT frameworks, and weekly change tracking in one surface.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[18px]">
          {FEATURE_ORBIT.map((item, idx) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                data-reveal
                style={{ ["--rd" as string]: `${idx * 90}ms` }}
                className="card"
              >
                <div className="card-icon mb-5">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-[19px] font-bold text-[#f3f6ff] mb-2.5">
                  {item.title}
                </h3>
                <p className="text-[15px] leading-[1.6] text-[#9aa6c4]">
                  {item.description}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* Stats Strip */}
      <section className="section-wrap !pt-0">
        <div className="text-center max-w-[640px] mx-auto mb-10">
          <span data-reveal className="eyebrow">
            Built for velocity
          </span>
          <h2
            data-reveal
            style={{ ["--rd" as string]: "80ms" }}
            className="text-[clamp(26px,3.8vw,42px)] font-extrabold leading-[1.08] tracking-[-0.02em] text-[#f3f6ff]"
          >
            Signal over noise, across every deal
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[18px]">
          {ORBIT_STATS.map((stat, idx) => (
            <div
              key={stat.label}
              data-reveal
              style={{ ["--rd" as string]: `${idx * 80}ms` }}
              className="stat"
            >
              <div className="stat-value">{stat.value}</div>
              <div className="stat-label">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Final CTA Card */}
      <section className="section-wrap !pt-4">
        <div className="glass-panel-strong cta-glow max-w-[780px] mx-auto px-7 sm:px-14 py-12 sm:py-16 text-center space-y-6">
          <span data-reveal className="eyebrow !mb-0">
            Ready when you are
          </span>
          <h2
            data-reveal
            style={{ ["--rd" as string]: "80ms" }}
            className="text-[clamp(28px,4.2vw,46px)] font-extrabold leading-[1.06] tracking-[-0.02em] text-[#f3f6ff]"
          >
            Put your GTM strategy in clear orbit
          </h2>
          <p
            data-reveal
            style={{ ["--rd" as string]: "160ms" }}
            className="text-base sm:text-lg text-[#9aa6c4] max-w-xl mx-auto leading-relaxed"
          >
            Run a live competitor analysis in under 45 seconds, sign in with
            Google to sync your cloud report library, and export Excel-ready matrices.
          </p>
          <div
            data-reveal
            style={{ ["--rd" as string]: "240ms" }}
            className="flex flex-wrap items-center justify-center gap-3.5 pt-2"
          >
            <Link href="/analyzer" className="btn btn-primary">
              <span>Start Free Analysis</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/pricing" className="btn btn-outline">
              <span>Compare Plans</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
