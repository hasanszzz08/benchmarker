# 🚀 BenchMarkr — Tech Competitor Analysis MVP

An AI-powered B2B Tech Competitor Intelligence web application built with **Next.js (App Router)**, **TypeScript**, and **Tailwind CSS**, designed for seamless **Vercel** serverless deployment.

BenchMarkr ingests live website URLs, scrapes clean technical content in parallel using **Jina Reader**, and feeds the extracted context to **Google Gemini** (`@google/genai`) to generate structured competitive intelligence, architectural matrices, CPM scorecards, and enterprise sales battlecards.

---

## 🌟 Core Features & User Flow

### 1. Intuitive Input & 1-Click Test Scenarios
- **Product Input**: Enter your product URL with optional custom positioning context.
- **Competitors**: Analyze 1 to 3 competitors simultaneously.
- **1-Click Presets**: Pre-configured test scenarios ready to test immediately:
  - *Backend & DB*: Supabase vs. Firebase & Neon
  - *Dev Tools & PM*: Linear vs. Jira & ClickUp
  - *AI Infra & LLMOps*: Portkey vs. Helicone & Langfuse

### 2. High-Performance API Route (`/api/analyze`)
- **Vercel Serverless Ready**: Configured with `export const maxDuration = 60;` for generous compute time.
- **Parallel Extraction**: Scrapes the user's site and all competitor sites concurrently using `Promise.all` via Jina Reader (`https://r.jina.ai/${url}`).
- **Robust Fault Tolerance**: If a site blocks scraping, times out, or triggers bot mitigation, fallback extraction and domain-level intelligence ensure the analysis completes without crashing.
- **Strict Structured JSON**: Directly calls the Google Gen AI SDK (`@google/genai`) requesting strict JSON schemas.

### 3. Structured Output & Interactive Dashboard
- **Tab 1: Overview & 8-Feature Comparison Matrix**
  - Executive synthesis & strategic action directives.
  - Competitor profile cards: Category classification (*Direct Rival*, *Indirect Alternative*, *Emerging Threat*), target ICP, positioning statement, pricing model, strengths, vulnerabilities, and winning angle.
  - Interactive 8-Feature Matrix comparing capabilities with **Yes**, **No**, and **Partial** status badges, search filtering, and technical notes.
- **Tab 2: Competitive Profile Matrix (CPM) Scorecard**
  - 6 strategic Key Success Factors (KSFs) with weights strictly summing to **1.00 (100%)**.
  - 1–4 rating scale (*Major Weakness*, *Minor Weakness*, *Minor Strength*, *Major Strength*).
  - Total weighted scores, winner podium banner, visual standings meters, and factor-by-factor scoring rationale.
- **Tab 3: Sales Battlecards & Objection Playbooks**
  - **Quick Killshot Pitch**: 1-sentence elevator positioning.
  - **Discovery Trap Question**: Subtly guides prospects to expose the competitor's known limitation.
  - **Architecture Landmine Question**: Plants doubt regarding their scalability, long-term costs, or vendor lock-in.
  - **Quantifiable Proof Point**: Concrete metric to cite during discovery calls.
  - **Objection Handling Talk Track**: Turn-by-turn counter script formatted for quick sales reference.
  - **When We Win vs. When They Win**: Clear win/loss triggers.
- **Tab 4: Visual Analytics & Strategy Canvas (`recharts`)**
  - **Executive Strategic Insights**: Market white-space opportunity, biggest rival threat alert, and prioritized Top 3 Strategic Moves (*High / Medium Impact*).
  - **CPM Overall Score Bar Chart**: Composite score comparison out of 4.00.
  - **Capability Radar Chart**: 6-KSF polygon overlay comparing your product vs. rivals.
  - **Perceptual Positioning Map**: 2x2 quadrant scatter plot (*Price Accessibility vs. Feature Innovation*) with visible brand labels.
  - **Blue Ocean Value Curve**: Multi-line industry factor curve to identify strategic differentiation.

### 4. Productivity & Persistence
- **Export as Markdown**: Download a comprehensive `.md` report with 1 click.
- **Copy Report to Clipboard**: Copy formatted GitHub Flavored Markdown for Slack, Notion, or Google Docs.
- **Local Storage History**: Automatically saves recent analyses with a slide-over history drawer to switch between or delete reports.
- **Dark & Light Mode**: Tailored SaaS theme with smooth transitions.

---

## 🛠️ Tech Stack

- **Framework**: [Next.js 15 (App Router)](https://nextjs.org/)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **AI SDKs**: [`@google/genai`](https://www.npmjs.com/package/@google/genai), [`@anthropic-ai/sdk`](https://www.npmjs.com/package/@anthropic-ai/sdk), [`openai`](https://www.npmjs.com/package/openai) (Unified Multi-AI Router with Auto-Fallback)
- **Charts**: [`recharts`](https://recharts.org/)
- **Web Content Extraction**: [Jina Reader](https://jina.ai/reader/) (`https://r.jina.ai/`)
- **Icons**: [Lucide React](https://lucide.dev/)

---

## ⚡ Getting Started

### 1. Clone & Install Dependencies

```bash
git clone <repo-url>
cd BenchMarkr
npm install
```

### 2. Configure Environment Variables

Create a `.env.local` file based on `.env.example`:

```bash
cp .env.example .env.local
```

Add any combination of AI provider keys in `.env.local` (all server-side, zero `NEXT_PUBLIC_` exposure):

```env
GEMINI_API_KEY=your_gemini_api_key_here
ANTHROPIC_API_KEY=
OPENAI_API_KEY=
```

When multiple providers are configured, **Auto (Smart Fallback)** runs **Gemini → Claude → OpenAI** in priority order and fails over automatically on errors or rate limits. **Consensus Mode (All 3 AIs)** executes all configured engines in parallel (`Promise.allSettled` with 35s individual timeouts), mathematically merges CPM scores, Positioning Map, and Blue Ocean curves, tallies feature matrix majority votes, and calculates a Consensus Confidence agreement score.

### 3. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Build for Production

```bash
npm run build
```

---

## ☁️ Deploying to Vercel

1. Push your repository to GitHub, GitLab, or Bitbucket.
2. (Optional) Create a Supabase project and execute [supabase/schema.sql](file:///c:/Users/user/Downloads/BenchMarkr/supabase/schema.sql) for shareable `/report/[slug]` cloud reports and weekly competitor monitoring.
3. Import the project in the [Vercel Dashboard](https://vercel.com/new).
4. Under **Environment Variables**, add:
   - AI keys: `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, and/or `OPENAI_API_KEY`.
   - Cloud & Cron (optional): `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `CRON_SECRET`.
5. Deploy! Next.js will automatically handle `maxDuration = 60`, and [vercel.json](file:///c:/Users/user/Downloads/BenchMarkr/vercel.json) configures the weekly Monday `09:00 UTC` schedule targeting `/api/cron/check-changes`.

---

## 📁 Project Structure

```
BenchMarkr/
├── .env.example                    # Environment variable template
├── vercel.json                     # Weekly Vercel Schedule for /api/cron/check-changes
├── supabase/
│   └── schema.sql                  # Supabase tables: reports & watched_competitors
├── package.json                    # Project metadata & dependencies
├── tsconfig.json                   # TypeScript configuration
├── tailwind.config.ts              # Tailwind CSS theme configuration
├── postcss.config.mjs              # PostCSS configuration
├── next.config.mjs                 # Next.js configuration
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── analyze/
│   │   │   │   └── route.ts        # POST endpoint (maxDuration=60, Multi-AI + Supabase save)
│   │   │   ├── cron/
│   │   │   │   └── check-changes/
│   │   │   │       └── route.ts    # CRON_SECRET-protected weekly change monitor
│   │   │   ├── watch/
│   │   │   │   ├── route.ts        # GET/POST/DELETE watched competitors
│   │   │   │   └── check/
│   │   │   │       └── route.ts    # Manual Change Radar "Check Now" endpoint
│   │   │   ├── providers/
│   │   │   │   └── route.ts        # GET endpoint (boolean provider readiness)
│   │   │   └── models/
│   │   │       └── route.ts        # Model catalog discovery
│   │   ├── report/
│   │   │   └── [slug]/
│   │   │       └── page.tsx        # Read-only shareable cloud report view
│   │   ├── globals.css             # Theme styles & print styles
│   │   ├── layout.tsx              # Root HTML layout with theme script
│   │   └── page.tsx                # Main dashboard page
│   ├── components/
│   │   ├── Header.tsx              # Top navigation, Change Radar & History triggers
│   │   ├── InputForm.tsx           # Product URLs, presets & AI Engine Selector
│   │   ├── LoadingSkeleton.tsx     # Progressive multi-stage + parallel loading skeleton
│   │   ├── ReportDashboard.tsx     # Shared 4-tab dashboard container
│   │   ├── ExportToolbar.tsx       # Share link, agreement badge, Export PDF/Markdown
│   │   ├── HistoryDrawer.tsx       # Slide-over recent reports drawer
│   │   ├── ChangeRadarDrawer.tsx   # Live Change Radar watcher & diff monitor
│   │   ├── ThemeToggle.tsx         # Dark / Light theme toggle
│   │   └── Tabs/
│   │       ├── OverviewMatrixTab.tsx   # 8-Feature matrix, profiles & Watch toggles
│   │       ├── CpmScorecardTab.tsx     # 6-Factor Competitive Profile Matrix
│   │       ├── BattlecardsTab.tsx      # Battlecards & Model Perspectives
│   │       └── VisualAnalyticsTab.tsx  # Recharts 2x2 grid & Strategy Insights
│   ├── lib/
│   │   ├── ai/
│   │   │   ├── providers.ts        # Gemini, Claude & OpenAI SDKs + diff generator
│   │   │   ├── consensus.ts        # Parallel Consensus Engine & mathematical merger
│   │   │   └── sanitizer.ts        # Shared JSON prompt & strict output sanitizer
│   │   ├── supabase.ts             # Lazy Supabase client & cloud helpers
│   │   ├── monitor.ts              # Snapshot hashing & change check runner
│   │   ├── visual-analytics.ts     # Visual analytics & strategy helpers
│   │   ├── scraper.ts              # Parallel 8s Jina Reader scraper (5k truncation)
│   │   ├── markdown-export.ts      # Markdown report generator
│   │   ├── storage.ts              # LocalStorage reports & watch fallback manager
│   │   └── utils.ts                # Class merging utility (clsx + twMerge)
│   └── types/
│       └── index.ts                # TypeScript interfaces & types
└── README.md
```

---

## 📄 License

MIT License. Built for tech product teams and competitive intelligence leads.
