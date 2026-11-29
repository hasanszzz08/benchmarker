import Link from "next/link";
import { ArrowRight, Code2, Compass, Cpu, Layers, ShieldCheck, UserCheck } from "lucide-react";

const METHODOLOGY_STEPS = [
  {
    icon: Compass,
    title: "Decision-First Competitive Intelligence",
    text: "Traditional market research decks rot the week they're exported into slides. BenchMarkr anchors every analysis in verifiable pricing, feature parity, and sales talk tracks designed to decide positioning and win active deals today.",
  },
  {
    icon: Cpu,
    title: "Cross-Model Truth Seeking",
    text: "Single-LLM evaluations amplify blind spots. Running Gemini, Claude, and OpenAI concurrently and mathematically reconciling Key Success Factors surfaces both consensus fundamentals and outlier insights.",
  },
  {
    icon: ShieldCheck,
    title: "Continuous Orbit Surveillance",
    text: "Markets don't stand still between quarterly board meetings. Automated weekly diffing flags when competitors quietly gate features, raise prices, or pivot messaging.",
  },
];

const TECH_STACK = [
  "Next.js 15 App Router",
  "React 19",
  "TypeScript Strict",
  "Three.js r0.143.0 WebGL",
  "Lenis Smooth Scroll",
  "Jina Reader API",
  "Google Gemini SDK",
  "Anthropic Claude SDK",
  "OpenAI SDK",
  "Recharts Analytics",
  "Supabase Auth & RLS",
  "Vercel Cron Jobs",
];

export default function AboutPage() {
  return (
    <div className="max-w-[1180px] mx-auto px-6 py-14 sm:py-20 space-y-16">
      {/* Mission Header */}
      <div className="text-center max-w-3xl mx-auto space-y-5">
        <span data-reveal className="eyebrow">
          Mission &amp; Methodology
        </span>
        <h1
          data-reveal
          style={{ ["--rd" as string]: "80ms" }}
          className="text-[clamp(32px,4.8vw,56px)] font-extrabold leading-[1.06] tracking-[-0.03em] text-[#f3f6ff]"
        >
          Built for builders who refuse to compete{" "}
          <span className="mint-gradient-text">blind</span>
        </h1>
        <p
          data-reveal
          style={{ ["--rd" as string]: "160ms" }}
          className="text-base sm:text-lg text-[#9aa6c4] leading-relaxed"
        >
          BenchMarkr transforms weeks of manual spreadsheet teardowns into an
          instant multi-model intelligence workspace grounded in live web data.
        </p>
      </div>

      {/* Methodology Principles */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {METHODOLOGY_STEPS.map((step, idx) => {
          const Icon = step.icon;
          return (
            <article
              key={step.title}
              data-reveal
              style={{ ["--rd" as string]: `${idx * 90}ms` }}
              className="card"
            >
              <div className="card-icon mb-5">
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-[#f3f6ff] mb-2.5">
                {step.title}
              </h2>
              <p className="text-sm text-[#9aa6c4] leading-relaxed">
                {step.text}
              </p>
            </article>
          );
        })}
      </div>

      {/* Tech Stack + Builder Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Tech Stack */}
        <div className="lg:col-span-7 glass-panel p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2.5">
            <span className="card-icon !w-9 !h-9">
              <Code2 className="w-4 h-4" />
            </span>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#5df0a8] block">
                Architecture
              </span>
              <h2 className="text-xl font-extrabold text-[#f3f6ff]">
                Full-Stack Intelligence Architecture
              </h2>
            </div>
          </div>

          <p className="text-sm text-[#9aa6c4] leading-relaxed">
            Engineered cleanly with Next.js App Router Route Groups separating
            static marketing storytelling from interactive client workspaces,
            secured with Postgres Row Level Security and serverless edge/node APIs.
          </p>

          <div className="flex flex-wrap gap-2">
            {TECH_STACK.map((badge) => (
              <span
                key={badge}
                className="px-3 py-1.5 rounded-full text-xs font-semibold bg-[#040a1e]/75 border border-[var(--line-strong)] text-[#f3f6ff]"
              >
                {badge}
              </span>
            ))}
          </div>
        </div>

        {/* Author Card */}
        <div className="lg:col-span-5 glass-panel-strong cta-glow p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="w-12 h-12 rounded-2xl bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018] font-black text-lg flex items-center justify-center shadow-lg shadow-[#5df0a8]/30">
                SH
              </span>
              <div>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-[#5df0a8]">
                  <UserCheck className="w-3 h-3" />
                  Creator &amp; Architect
                </span>
                <h2 className="text-xl font-extrabold text-[#f3f6ff]">
                  Sayed Hasan
                </h2>
              </div>
            </div>

            <p className="text-sm text-[#9aa6c4] leading-relaxed">
              Designed and engineered BenchMarkr to give technical founders,
              product managers, and GTM operators institutional-grade
              competitive intelligence—spanning live scraping, multi-LLM
              consensus math, visual strategy canvases, and continuous monitoring.
            </p>
          </div>

          <div className="pt-4 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs text-[#9aa6c4]">
              <Layers className="w-3.5 h-3.5 text-[#5df0a8]" />
              <span>BenchMarkr SaaS Workspace</span>
            </span>
            <Link href="/analyzer" className="btn btn-primary !py-2 !px-4 text-xs">
              <span>Launch App</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
