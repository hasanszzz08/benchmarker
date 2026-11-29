import { AnalysisResponse } from "@/types";

export const SAMPLE_DEMO_REPORT: AnalysisResponse = {
  id: "sample-supabase-demo",
  analyzed_at: "2026-11-29T09:30:00.000Z",
  mode: "consensus",
  provider_used: "consensus",
  providers_used: ["gemini", "anthropic", "openai"],
  model_used: "gemini-2.5-flash + claude-3-5-haiku + gpt-4o-mini",
  consensus_confidence: 92,
  consensus_notice:
    "Interactive Sample Demo · 3-Model Consensus converged with 92% score agreement.",
  user_product: {
    name: "Supabase",
    url: "https://supabase.com",
    positioning:
      "The open-source Postgres development platform uniting database, auth, storage, edge functions, realtime, and vector search in one stack.",
    target_icp:
      "Full-stack developers, AI startups, and high-growth SaaS engineering teams migrating off proprietary BaaS vendors.",
    key_differentiators: [
      "True relational Postgres with zero vendor lock-in",
      "Built-in Row Level Security (RLS) coupled directly to Auth",
      "Native pgvector AI embeddings alongside transactional app data",
    ],
  },
  competitors: [
    {
      name: "Firebase",
      url: "https://firebase.google.com",
      category: "Direct",
      target_icp: "Mobile-first startups and Google Cloud web teams needing rapid NoSQL prototyping.",
      positioning: "Google-backed app development suite built around Firestore NoSQL and managed SDKs.",
      pricing_model: "Spark Free Tier + Pay-as-you-go Blaze usage pricing (reads/writes/egress).",
      strengths: [
        "Mature mobile SDKs (iOS/Android/Flutter) and Crashlytics",
        "Zero-config offline sync for mobile clients",
        "Deep Google Cloud & Analytics ecosystem integration",
      ],
      weaknesses: [
        "Proprietary NoSQL document model lacks complex SQL joins",
        "Cost spikes unpredictably on high-read Firestore workloads",
        "Vendor lock-in makes enterprise migration costly",
      ],
      winning_angle:
        "Win on relational SQL freedom, predictable Postgres scaling, and zero vendor lock-in.",
    },
    {
      name: "Neon",
      url: "https://neon.tech",
      category: "Direct",
      target_icp: "Serverless backend engineers and AI coding platforms needing fast database branching.",
      positioning: "Serverless Postgres separating storage and compute for instant scale-to-zero and branching.",
      pricing_model: "Launch & Scale tiers billed on compute hours, storage GB, and data transfer.",
      strengths: [
        "Sub-second copy-on-write Postgres branching for CI previews",
        "Scale-to-zero compute efficiency for idle databases",
        "Ultra-low latency serverless connection pooling",
      ],
      weaknesses: [
        "Database-only scope — lacks native Auth, Storage buckets, and Realtime engine",
        "Teams must wire third-party Auth, Storage, and Edge runtime separately",
        "Fewer turnkey full-stack BaaS primitives out of the box",
      ],
      winning_angle:
        "Out-execute Neon as a complete Postgres BaaS suite (Database + Auth + Storage + Realtime + Edge) vs. bare DB.",
    },
  ],
  comparison_matrix: {
    features: [
      {
        feature: "Relational SQL & Foreign Keys",
        category: "Data Layer",
        description: "Full ANSI SQL joins, triggers, views, and ACID transactions.",
        user_product: "Yes",
        competitors: { Firebase: "No", Neon: "Yes" },
        notes: "Supabase & Neon run full Postgres; Firebase Firestore is document NoSQL.",
      },
      {
        feature: "Integrated Auth + Row Level Security",
        category: "Security",
        description: "Native JWT identity mapped straight into SQL policies.",
        user_product: "Yes",
        competitors: { Firebase: "Partial", Neon: "Partial" },
        notes: "Firebase uses custom Firestore JSON rules; Neon requires external Auth.",
      },
      {
        feature: "Zero-Config Database Branching",
        category: "DX & CI/CD",
        description: "Copy-on-write isolated preview databases per PR branch.",
        user_product: "Yes",
        competitors: { Firebase: "No", Neon: "Yes" },
      },
      {
        feature: "Scale-to-Zero Serverless Compute",
        category: "Infrastructure",
        description: "Suspend idle compute instances automatically to save cost.",
        user_product: "Partial",
        competitors: { Firebase: "Yes", Neon: "Yes" },
      },
      {
        feature: "Native Vector Embeddings (pgvector)",
        category: "AI Readiness",
        description: "Hybrid vector similarity search co-located with core records.",
        user_product: "Yes",
        competitors: { Firebase: "Partial", Neon: "Yes" },
      },
      {
        feature: "Built-in Object Storage + CDN",
        category: "Full-Stack BaaS",
        description: "Signed URLs, image transforms, and RLS-protected S3 storage.",
        user_product: "Yes",
        competitors: { Firebase: "Yes", Neon: "No" },
      },
      {
        feature: "Edge Functions & Realtime Pub/Sub",
        category: "Compute & Events",
        description: "Low-latency serverless functions and database CDC broadcasts.",
        user_product: "Yes",
        competitors: { Firebase: "Yes", Neon: "No" },
      },
      {
        feature: "100% Open-Source Self-Hosting",
        category: "Portability",
        description: "Run identical stack locally or inside private VPC via Docker/K8s.",
        user_product: "Yes",
        competitors: { Firebase: "No", Neon: "Partial" },
      },
    ],
  },
  cpm_scores: {
    factors: [
      {
        factor: "Complete Full-Stack BaaS Scope",
        weight: 0.25,
        user_score: 4,
        user_weighted_score: 1.0,
        competitor_scores: {
          Firebase: { rating: 3.5, weighted_score: 0.88 },
          Neon: { rating: 2, weighted_score: 0.5 },
        },
        rationale:
          "Supabase bundles Postgres, Auth, Storage, Edge Functions, and Realtime cleanly under one billing unit.",
      },
      {
        factor: "Relational Data Power & SQL Portability",
        weight: 0.2,
        user_score: 4,
        user_weighted_score: 0.8,
        competitor_scores: {
          Firebase: { rating: 1.5, weighted_score: 0.3 },
          Neon: { rating: 4, weighted_score: 0.8 },
        },
        rationale:
          "Standard Postgres eliminates proprietary data modeling and future migration rewrites.",
      },
      {
        factor: "Developer Velocity & AI Stack Fit",
        weight: 0.15,
        user_score: 3.8,
        user_weighted_score: 0.57,
        competitor_scores: {
          Firebase: { rating: 3, weighted_score: 0.45 },
          Neon: { rating: 3.7, weighted_score: 0.56 },
        },
        rationale:
          "Strong TypeScript codegen, Studio dashboard, and pgvector templates accelerate AI shipping.",
      },
      {
        factor: "Serverless Elasticity & Cold-Start Cost",
        weight: 0.15,
        user_score: 3.2,
        user_weighted_score: 0.48,
        competitor_scores: {
          Firebase: { rating: 3.8, weighted_score: 0.57 },
          Neon: { rating: 4, weighted_score: 0.6 },
        },
        rationale:
          "Neon leads pure compute scale-to-zero branching for ephemeral agent sandboxes.",
      },
      {
        factor: "Pricing Predictability at Scale",
        weight: 0.15,
        user_score: 3.6,
        user_weighted_score: 0.54,
        competitor_scores: {
          Firebase: { rating: 2.2, weighted_score: 0.33 },
          Neon: { rating: 3.5, weighted_score: 0.53 },
        },
        rationale:
          "Fixed Postgres compute tiers prevent surprise per-document read bills common on Firestore.",
      },
      {
        factor: "Enterprise Security & Compliance",
        weight: 0.1,
        user_score: 3.7,
        user_weighted_score: 0.37,
        competitor_scores: {
          Firebase: { rating: 3.8, weighted_score: 0.38 },
          Neon: { rating: 3.4, weighted_score: 0.34 },
        },
        rationale:
          "SOC2 Type II, HIPAA add-ons, and SQL-level RLS give enterprise infosec auditable guarantees.",
      },
    ],
    totals: {
      user_total: 3.76,
      competitor_totals: {
        Firebase: 2.91,
        Neon: 3.33,
      },
    },
    winner: "Supabase",
    insights:
      "Supabase achieves the highest overall weighted score (3.76 vs. Neon 3.33 and Firebase 2.91) by combining Neon-grade SQL portability with Firebase-level developer immediacy.",
  },
  battlecards: [
    {
      competitor_name: "Firebase",
      competitor_url: "https://firebase.google.com",
      quick_pitch:
        "Supabase delivers the 10-minute developer velocity teams love from Firebase—backed by real open-source Postgres so you never hit a NoSQL wall.",
      trap_question:
        "When your app needs complex reporting queries across users, orders, and permissions next quarter, how many extra sync jobs will Firestore require?",
      landmine_question:
        "Have you modeled what a viral read loop or unindexed dashboard query costs under Firestore pay-per-document-read pricing?",
      proof_point:
        "Teams migrating off Firestore eliminate 60%+ redundant client-side join code while keeping Auth + Storage inside a single SQL transaction boundary.",
      objection_script:
        "Prospect: 'Firebase has great offline mobile sync.' -> You: 'Great point for consumer offline apps. Supabase integrates seamlessly with PowerSync and SQLite on-device sync while keeping your source-of-truth on standard portable Postgres.'",
      when_we_win: [
        "B2B SaaS & AI apps needing relational joins + pgvector",
        "CTOs blocking proprietary cloud lock-in",
        "Teams burnt by unpredictable read/write metering",
      ],
      when_they_win: [
        "Pure consumer mobile apps prioritizing Google Analytics/AdMob out-of-the-box",
        "Small teams strictly committed to Google Cloud App Engine workflows",
      ],
    },
    {
      competitor_name: "Neon",
      competitor_url: "https://neon.tech",
      quick_pitch:
        "Neon gives you serverless Postgres; Supabase gives you the entire backend—Postgres plus native Auth, RLS, Storage CDN, Realtime, and Edge Functions.",
      trap_question:
        "If you adopt bare serverless Postgres, who on your team is building and maintaining the Auth provider sync, signed S3 uploads, and WebSocket push layer?",
      landmine_question:
        "How long did it take to wire JWT claims from an external auth vendor securely into every microservice connection pool?",
      proof_point:
        "Consolidating DB + Auth + Storage + Realtime on Supabase saves typical seed-to-Series-B teams 4–6 weeks of boilerplate glue engineering.",
      objection_script:
        "Prospect: 'Neon branches spin up faster for our preview environments.' -> You: 'Neon's storage engine shines for raw ephemeral forks. When you need full-stack previews including Auth redirects, Edge Functions, and Postgres together, Supabase Branching tests the entire app end-to-end.'",
      when_we_win: [
        "Product teams shipping end-to-end features fast without stitching 4 SaaS vendors",
        "Apps requiring DB-driven WebSockets & RLS-backed file uploads",
      ],
      when_they_win: [
        "Multi-tenant AI code-gen platforms spinning up 50,000 idle Postgres shards/day",
        "Pure-SQL microservice teams that already have custom enterprise Auth/Storage",
      ],
    },
  ],
  visual_analytics: {
    positioning_map: [
      { name: "Supabase", price_score: 8.6, innovation_score: 9.2, is_user: true },
      { name: "Firebase", price_score: 6.4, innovation_score: 7.5, is_user: false },
      { name: "Neon", price_score: 8.2, innovation_score: 8.7, is_user: false },
    ],
    blue_ocean_curve: [
      {
        factor: "Ease of Setup",
        user_score: 9.3,
        competitor_scores: { Firebase: 9.0, Neon: 8.5 },
      },
      {
        factor: "Pricing Predictability",
        user_score: 8.5,
        competitor_scores: { Firebase: 5.8, Neon: 8.1 },
      },
      {
        factor: "Full-Stack Scope",
        user_score: 9.5,
        competitor_scores: { Firebase: 8.6, Neon: 5.2 },
      },
      {
        factor: "AI & Vector Readiness",
        user_score: 9.1,
        competitor_scores: { Firebase: 6.9, Neon: 8.8 },
      },
      {
        factor: "SQL Customization",
        user_score: 9.4,
        competitor_scores: { Firebase: 3.5, Neon: 9.5 },
      },
      {
        factor: "Portability & Open Source",
        user_score: 9.6,
        competitor_scores: { Firebase: 2.8, Neon: 7.4 },
      },
    ],
    strategic_insights: {
      white_space_opportunity:
        "Own the 'Elastic BaaS + Branching' quadrant by pairing sub-second serverless Postgres compute elasticity with integrated Auth, Storage, and Vector workflows. Neither Firebase (proprietary NoSQL) nor Neon (database-only) covers both portability and full-stack orchestration cleanly.",
      biggest_threat:
        "Neon's ultra-fast scale-to-zero branching captures high-volume AI agent sandboxes before full-stack BaaS tooling becomes necessary.",
      top_3_moves: [
        {
          title: "Launch Sub-Second Ephemeral Agent Sandboxes",
          impact: "High",
          action:
            "Ship an API-first branching tier targeting AI coding assistants so autonomous agents default to Supabase for instant preview + Auth environments.",
        },
        {
          title: "Publish Transparent Firestore TCO Calculator",
          impact: "High",
          action:
            "Embed an interactive workload estimator comparing Firestore read-heavy billing against fixed Postgres compute tiers in enterprise sales cycles.",
        },
        {
          title: "1-Click Full-Stack Starter Kits for Multi-AI Apps",
          impact: "Medium",
          action:
            "Bundle pgvector + Edge Functions + Realtime streaming starters directly into the onboarding flow to compress time-to-first-production-deploy.",
        },
      ],
    },
  },
  swot: {
    strengths: [
      "Full open-source Postgres core avoids proprietary NoSQL or cloud lock-in",
      "Unified Auth, RLS, Storage, Realtime, and Edge Functions replace 4–5 glue vendors",
      "Native pgvector co-locates transactional records with AI semantic search",
      "Strong bottom-up developer brand velocity and ecosystem starter kits",
    ],
    weaknesses: [
      "Higher database-only compute idle baseline compared to Neon scale-to-zero branching",
      "Complex enterprise VPC peering and SOC2/HIPAA configurations require paid add-ons",
      "Steeper SQL/RLS learning curve than document stores for junior mobile developers",
    ],
    opportunities: [
      "Become the default stateful backend for AI coding agents via instant branching APIs",
      "Win mid-market Firebase refugees suffering unpredictable Firestore read-heavy bills",
      "Bundle automated schema observability & multi-region read replicas cleanly",
    ],
    threats: [
      "Neon capturing high-volume ephemeral database branching traffic for AI sandboxes",
      "Cloud hyperscalers bundling serverless Postgres directly into managed Kubernetes tiers",
      "Independent auth specialists eroding full-stack BaaS consolidation deals",
    ],
  },
  porters_five_forces: {
    rivalry: {
      score: 8.4,
      explanation:
        "Intense head-to-head competition between serverless Postgres platforms and hyperscaler BaaS offerings drives rapid feature parity.",
    },
    new_entrants: {
      score: 6.2,
      explanation:
        "Managed Postgres orchestration is technically complex to scale reliably with 99.99% SLA, creating moderate operational moats.",
    },
    buyer_power: {
      score: 7.5,
      explanation:
        "Engineering teams easily benchmark compute pricing and portability during POCs, keeping switching sensitivity elevated.",
    },
    supplier_power: {
      score: 5.8,
      explanation:
        "Dependence on underlying AWS/GCP bare-metal storage and network egress creates moderate cloud infrastructure leverage.",
    },
    substitutes: {
      score: 6.8,
      explanation:
        "Stitching RDS Postgres with standalone Clerk Auth, Cloudflare R2, and Redis remains a frequent DIY alternative.",
    },
  },
  executive_summary:
    "Supabase holds a decisive 3.76 overall CPM lead over Neon (3.33) and Firebase (2.91), owning the intersection of SQL portability, AI vector readiness, and full-stack developer velocity. Sales teams should attack Firebase on NoSQL lock-in and runaway read costs, while countering Neon on full-stack integration overhead.",
  strategic_recommendations: [
    "Lead competitive deals against Firebase with TCO stability and zero NoSQL lock-in.",
    "Counter Neon head-to-head by quantifying weeks saved on Auth, Storage, and Realtime.",
    "Promote pgvector hybrid search + RLS security as the default Enterprise AI architecture.",
  ],
  provider_breakdown: {
    gemini: {
      provider: "gemini",
      label: "Gemini",
      modelUsed: "gemini-2.5-flash",
      cpm_user_total: 3.8,
      white_space_opportunity:
        "Dominate AI startup scaffolding where pgvector, Edge Functions, and RLS eliminate separate vector + backend infrastructure.",
      biggest_threat:
        "Neon captures hyperscale agentic sandbox traffic via instant scale-to-zero cold forks.",
      top_3_moves: [
        {
          title: "Agent-Native Postgres API",
          impact: "High",
          action: "Expose zero-config ephemeral project provisioning for AI SDKs.",
        },
        {
          title: "Firestore Read Cost Benchmarking",
          impact: "High",
          action: "Publish verifiable p95 cost comparisons for SaaS multi-tenant apps.",
        },
        {
          title: "Zero-Downtime Branch Merging",
          impact: "Medium",
          action: "Streamline schema diffing between staging and production branches.",
        },
      ],
      battlecards: [],
    },
    anthropic: {
      provider: "anthropic",
      label: "Claude",
      modelUsed: "claude-3-5-haiku",
      cpm_user_total: 3.72,
      white_space_opportunity:
        "Enterprise teams want Firebase speed with strict SQL auditability and self-hostable fallback guarantees.",
      biggest_threat:
        "Teams already standardized on Auth0 + S3 may isolate evaluation strictly to Neon serverless DB metrics.",
      top_3_moves: [
        {
          title: "Full-Stack Time-to-Ship Audit",
          impact: "High",
          action: "Equip AEs with an engineering-hours calculator comparing BaaS vs. piecemeal stacks.",
        },
        {
          title: "SOC2 + HIPAA Reference Blueprints",
          impact: "Medium",
          action: "Turn SQL RLS policies into downloadable compliance checklists for CISOs.",
        },
        {
          title: "Native Edge AI Caching",
          impact: "Medium",
          action: "Add built-in semantic embedding caching helpers in Edge Functions.",
        },
      ],
      battlecards: [],
    },
    openai: {
      provider: "openai",
      label: "OpenAI",
      modelUsed: "gpt-4o-mini",
      cpm_user_total: 3.76,
      white_space_opportunity:
        "Bridge the gap between mobile BaaS simplicity and production Postgres performance without multi-vendor glue code.",
      biggest_threat:
        "Serverless-first Postgres specialists undercutting idle dev environment pricing.",
      top_3_moves: [
        {
          title: "Aggressive Dev Tier Elasticity",
          impact: "High",
          action: "Auto-pause idle staging projects cleanly to remove Neon's primary pricing objection.",
        },
        {
          title: "Firestore Migration CLI",
          impact: "High",
          action: "Automate collection-to-Postgres schema inference for faster mid-market switches.",
        },
        {
          title: "Unified Telemetry Export",
          impact: "Medium",
          action: "Stream Postgres, Auth, and Edge logs straight to customer Datadog/OTel endpoints.",
        },
      ],
      battlecards: [],
    },
  },
};
