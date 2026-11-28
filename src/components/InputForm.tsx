"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Globe,
  Plus,
  Trash2,
  Sparkles,
  Zap,
  FileText,
  ArrowRight,
  Cpu,
  KeyRound,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import {
  AIProviderId,
  DiscoveredModel,
  LLMConfigOverride,
  LLMProvider,
  ProvidersAvailabilityResponse,
  ProviderStatusResponse,
} from "@/types";

interface InputFormProps {
  onSubmit: (data: {
    userUrl: string;
    userDescription?: string;
    competitorUrls: string[];
    provider: LLMProvider;
    llmConfig?: LLMConfigOverride;
    availability?: ProvidersAvailabilityResponse | null;
  }) => void;
  isLoading: boolean;
}

interface Preset {
  label: string;
  category: string;
  userUrl: string;
  userDescription: string;
  competitorUrls: string[];
}

const PRESETS: Preset[] = [
  {
    label: "Supabase vs. Firebase & Neon",
    category: "Backend & DB",
    userUrl: "https://supabase.com",
    userDescription:
      "Open-source Postgres platform offering instant REST/GraphQL APIs, Auth, Edge Functions, Realtime subscriptions, and Vector embeddings.",
    competitorUrls: ["https://firebase.google.com", "https://neon.tech"],
  },
  {
    label: "Linear vs. Jira & ClickUp",
    category: "Dev Tools / PM",
    userUrl: "https://linear.app",
    userDescription:
      "High-performance issue tracking and product planning tool built for modern high-growth software teams with keyboard-first navigation and Git sync.",
    competitorUrls: ["https://www.atlassian.com/software/jira", "https://clickup.com"],
  },
  {
    label: "Portkey vs. Helicone & Langfuse",
    category: "AI Infra / LLMOps",
    userUrl: "https://portkey.ai",
    userDescription:
      "Enterprise AI Gateway with intelligent routing, fallbacks, semantic caching, guardrails, and unified observability for production LLM applications.",
    competitorUrls: ["https://www.helicone.ai", "https://langfuse.com"],
  },
];

const ENGINE_OPTIONS: Array<{
  id: LLMProvider;
  label: string;
  subtitle: string;
}> = [
  { id: "auto", label: "Auto (Smart Fallback)", subtitle: "Gemini → Claude → OpenAI" },
  { id: "gemini", label: "Gemini", subtitle: "Google @google/genai" },
  { id: "anthropic", label: "Claude (Anthropic)", subtitle: "@anthropic-ai/sdk" },
  { id: "openai", label: "OpenAI", subtitle: "openai SDK / Gateway" },
];

const SESSION_CONFIG_KEY = "benchmarkr_llm_override_v1";

export function InputForm({ onSubmit, isLoading }: InputFormProps) {
  const [userUrl, setUserUrl] = useState("");
  const [userDescription, setUserDescription] = useState("");
  const [competitorUrls, setCompetitorUrls] = useState<string[]>(["", ""]);
  const [error, setError] = useState<string | null>(null);

  // Provider & model state
  const [availability, setAvailability] =
    useState<ProvidersAvailabilityResponse | null>(null);
  const [providerStatus, setProviderStatus] =
    useState<ProviderStatusResponse | null>(null);
  const [loadingProviders, setLoadingProviders] = useState(false);
  const [provider, setProvider] = useState<LLMProvider>("auto");
  const [selectedModel, setSelectedModel] = useState<string>("");
  const [customModel, setCustomModel] = useState<string>("");
  const [showCustomCredentials, setShowCustomCredentials] = useState(false);
  const [customBaseUrl, setCustomBaseUrl] = useState("");
  const [customApiKey, setCustomApiKey] = useState("");

  useEffect(() => {
    let savedOverride: LLMConfigOverride | null = null;
    try {
      const raw = sessionStorage.getItem(SESSION_CONFIG_KEY);
      if (raw) {
        savedOverride = JSON.parse(raw) as LLMConfigOverride;
        if (savedOverride.provider) setProvider(savedOverride.provider);
        if (savedOverride.baseUrl) setCustomBaseUrl(savedOverride.baseUrl);
        if (savedOverride.apiKey) setCustomApiKey(savedOverride.apiKey);
        if (savedOverride.model) setSelectedModel(savedOverride.model);
      }
    } catch {
      // Ignore storage errors
    }

    if (savedOverride?.baseUrl || savedOverride?.apiKey) {
      refreshProviderAvailability(savedOverride);
    } else {
      fetchServerProviders();
    }
  }, []);

  const fetchServerProviders = async () => {
    setLoadingProviders(true);
    try {
      const [provRes, modelsRes] = await Promise.all([
        fetch("/api/providers", {
          cache: "no-store",
          headers: { "Cache-Control": "no-cache" },
        }),
        fetch("/api/models", {
          cache: "no-store",
          headers: { "Cache-Control": "no-cache" },
        }),
      ]);
      if (provRes.ok) {
        const provData = (await provRes.json()) as ProvidersAvailabilityResponse;
        setAvailability(provData);
      }
      if (modelsRes.ok) {
        const modData = (await modelsRes.json()) as ProviderStatusResponse;
        setProviderStatus(modData);
      }
    } catch {
      // Non-fatal
    } finally {
      setLoadingProviders(false);
    }
  };

  const refreshProviderAvailability = async (override?: LLMConfigOverride) => {
    const payload = override ?? {
      provider,
      baseUrl: customBaseUrl.trim() || undefined,
      apiKey: customApiKey.trim() || undefined,
    };

    if (!payload.baseUrl && !payload.apiKey) {
      return fetchServerProviders();
    }

    setLoadingProviders(true);
    try {
      const [provRes, modelsRes] = await Promise.all([
        fetch("/api/providers", {
          method: "POST",
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }),
        fetch("/api/models", {
          method: "POST",
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }),
      ]);
      if (provRes.ok) {
        setAvailability((await provRes.json()) as ProvidersAvailabilityResponse);
      }
      if (modelsRes.ok) {
        setProviderStatus((await modelsRes.json()) as ProviderStatusResponse);
      }
    } catch {
      // Non-fatal
    } finally {
      setLoadingProviders(false);
    }
  };

  const configuredProviderCount = useMemo(() => {
    if (!availability) return 0;
    return [availability.gemini, availability.anthropic, availability.openai].filter(
      Boolean
    ).length;
  }, [availability]);

  const isConsensusEnabled = configuredProviderCount >= 2;

  const isProviderConfigured = (id: LLMProvider): boolean => {
    if (id === "consensus") return isConsensusEnabled;
    if (id === "auto") {
      return Boolean(availability?.anyConfigured || customApiKey.trim());
    }
    if (!availability) return true; // Avoid disabling before /api/providers finishes loading
    const serverReady = availability[id as AIProviderId];
    const hasCustomOverride =
      Boolean(customApiKey.trim()) && (provider === id || Boolean(customBaseUrl.trim()));
    return serverReady || hasCustomOverride;
  };

  const availableModelsForProvider = useMemo<DiscoveredModel[]>(() => {
    const all = providerStatus?.models || [];
    if (provider === "auto") return all;
    return all.filter((m) => m.provider === provider);
  }, [providerStatus, provider]);

  const handleAddCompetitor = () => {
    if (competitorUrls.length < 3) {
      setCompetitorUrls([...competitorUrls, ""]);
    }
  };

  const handleRemoveCompetitor = (index: number) => {
    if (competitorUrls.length > 1) {
      setCompetitorUrls(competitorUrls.filter((_, i) => i !== index));
    }
  };

  const handleCompetitorChange = (index: number, value: string) => {
    const updated = [...competitorUrls];
    updated[index] = value;
    setCompetitorUrls(updated);
  };

  const handleApplyPreset = (preset: Preset) => {
    setUserUrl(preset.userUrl);
    setUserDescription(preset.userDescription);
    setCompetitorUrls([...preset.competitorUrls]);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!userUrl.trim()) {
      setError("Please provide your product website URL.");
      return;
    }

    const validCompetitors = competitorUrls
      .map((u) => u.trim())
      .filter((u) => u.length > 0);

    if (validCompetitors.length === 0) {
      setError("Please enter at least one competitor URL to analyze (up to 3).");
      return;
    }

    const resolvedModel =
      selectedModel === "__custom__"
        ? customModel.trim() || undefined
        : selectedModel.trim() || undefined;

    const llmConfig: LLMConfigOverride = {
      provider,
      model: resolvedModel,
      baseUrl: customBaseUrl.trim() || undefined,
      apiKey: customApiKey.trim() || undefined,
    };

    try {
      sessionStorage.setItem(SESSION_CONFIG_KEY, JSON.stringify(llmConfig));
    } catch {
      // Ignore storage errors
    }

    onSubmit({
      userUrl: userUrl.trim(),
      userDescription: userDescription.trim() || undefined,
      competitorUrls: validCompetitors,
      provider,
      llmConfig,
      availability,
    });
  };

  const hasAnyProvider = Boolean(
    availability?.anyConfigured || customApiKey.trim()
  );

  return (
    <div className="w-full max-w-4xl mx-auto">
      {/* Presets Bar */}
      <div className="mb-6 bg-slate-100/80 dark:bg-slate-900/60 p-3 sm:p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800/80">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-indigo-500" />
            Quick Test Scenarios (1-Click Fill)
          </span>
          <span className="text-[11px] text-slate-400">
            Click to autofill sample URLs
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              disabled={isLoading}
              onClick={() => handleApplyPreset(preset)}
              className="text-left px-3 py-2 rounded-xl bg-white dark:bg-slate-800/90 hover:bg-indigo-50/80 dark:hover:bg-indigo-950/40 border border-slate-200 dark:border-slate-700/70 hover:border-indigo-300 dark:hover:border-indigo-600/50 transition-all group disabled:opacity-50"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  {preset.category}
                </span>
                <ArrowRight className="w-3 h-3 text-slate-400 group-hover:text-indigo-500 group-hover:translate-x-0.5 transition-transform" />
              </div>
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 mt-0.5 truncate">
                {preset.label}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Main Form Box */}
      <div className="bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl shadow-slate-200/50 dark:shadow-none p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: User's Product */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label
                htmlFor="user-url"
                className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2"
              >
                <div className="w-6 h-6 rounded-md bg-indigo-600 text-white flex items-center justify-center text-xs font-black">
                  1
                </div>
                Your Product or Website URL
                <span className="text-rose-500 font-bold">*</span>
              </label>
              <span className="text-xs text-slate-500">
                Subject of the battlecards
              </span>
            </div>

            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Globe className="w-4 h-4" />
              </div>
              <input
                id="user-url"
                type="text"
                disabled={isLoading}
                value={userUrl}
                onChange={(e) => setUserUrl(e.target.value)}
                placeholder="https://yourproduct.com"
                className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-950/80 border border-slate-300 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                required
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="user-desc"
                  className="text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5 text-slate-400" />
                  Product Description / Key Positioning{" "}
                  <span className="text-slate-400 text-[11px] font-normal">
                    (Optional)
                  </span>
                </label>
                <span className="text-[11px] text-slate-400">
                  Help the AI understand your unfair advantage
                </span>
              </div>
              <textarea
                id="user-desc"
                disabled={isLoading}
                rows={2}
                value={userDescription}
                onChange={(e) => setUserDescription(e.target.value)}
                placeholder="e.g. Next-gen developer platform with instant vector search, edge sync, and flat-rate pricing without seat markups."
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950/80 border border-slate-300 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all resize-none"
              />
            </div>
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800/80 my-2" />

          {/* Section 2: Competitor URLs */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <div className="w-6 h-6 rounded-md bg-violet-600 text-white flex items-center justify-center text-xs font-black">
                  2
                </div>
                Competitor URLs (1 to 3)
                <span className="text-rose-500 font-bold">*</span>
              </label>
              <span className="text-xs text-slate-500">
                {competitorUrls.length} of 3 maximum
              </span>
            </div>

            <div className="space-y-2.5">
              {competitorUrls.map((url, index) => (
                <div key={index} className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 text-xs font-mono font-bold">
                      #{index + 1}
                    </div>
                    <input
                      type="text"
                      disabled={isLoading}
                      value={url}
                      onChange={(e) =>
                        handleCompetitorChange(index, e.target.value)
                      }
                      placeholder={`https://competitor-${index + 1}.com`}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-950/80 border border-slate-300 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    />
                  </div>

                  {competitorUrls.length > 1 && (
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => handleRemoveCompetitor(index)}
                      className="p-2.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl transition-all"
                      title="Remove competitor"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {competitorUrls.length < 3 && (
              <button
                type="button"
                disabled={isLoading}
                onClick={handleAddCompetitor}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 py-1 px-2.5 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Another Competitor ({3 - competitorUrls.length} remaining)
              </button>
            )}
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800/80 my-2" />

          {/* Section 3: AI Engine Selector (Phase 3 Multi-AI Provider) */}
          <div className="space-y-3.5 bg-slate-50/90 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800/90 rounded-2xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-md bg-emerald-600 text-white flex items-center justify-center text-xs font-black">
                  3
                </div>
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Cpu className="w-4 h-4 text-emerald-500" />
                  AI Engine Selector
                </span>
              </div>

              <div className="flex items-center gap-2">
                {availability === null && loadingProviders ? (
                  <span className="text-[11px] text-slate-400">
                    Checking configured providers...
                  </span>
                ) : hasAnyProvider ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
                    <CheckCircle2 className="w-3 h-3" />
                    Fallback Router Active
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
                    <AlertCircle className="w-3 h-3" />
                    No server API keys configured
                  </span>
                )}

                <button
                  type="button"
                  disabled={loadingProviders || isLoading}
                  onClick={() => refreshProviderAvailability()}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500 hover:text-indigo-500 transition-colors disabled:opacity-50"
                  title="Refresh provider status"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${
                      loadingProviders ? "animate-spin" : ""
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Featured Highlighted Consensus Mode Card (All 3 AIs) */}
            <button
              type="button"
              disabled={isLoading || !isConsensusEnabled}
              onClick={() => {
                setProvider("consensus");
                setSelectedModel("");
              }}
              className={`w-full text-left p-3.5 rounded-xl border transition-all flex flex-wrap items-center justify-between gap-3 ${
                provider === "consensus"
                  ? "bg-gradient-to-r from-indigo-600/15 via-violet-600/15 to-emerald-500/15 border-indigo-500 ring-2 ring-indigo-500/35 shadow-sm"
                  : !isConsensusEnabled
                  ? "bg-slate-100/70 dark:bg-slate-900/40 border-slate-200/70 dark:border-slate-800/70 opacity-65 cursor-not-allowed"
                  : "bg-gradient-to-r from-indigo-50/70 to-violet-50/70 dark:from-indigo-950/30 dark:to-violet-950/30 border-indigo-200 dark:border-indigo-800/70 hover:border-indigo-400 dark:hover:border-indigo-600"
              }`}
            >
              <div className="flex items-start gap-2.5">
                <span className="px-2 py-1 rounded-lg bg-indigo-600 text-white text-[10px] font-black uppercase tracking-wider shrink-0 mt-0.5">
                  Phase 4
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                      Consensus Mode (All 3 AIs)
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                      Parallel Merge
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                    Runs Gemini, Claude &amp; OpenAI in parallel, averages CPM &amp; strategy scores, votes on feature parity, and calculates an Agreement Confidence score.
                  </p>
                </div>
              </div>

              <span
                className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider shrink-0 ${
                  isConsensusEnabled
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                }`}
              >
                {isConsensusEnabled
                  ? `${configuredProviderCount}/3 Engines Ready`
                  : `Needs 2+ Keys (${configuredProviderCount}/3 Ready)`}
              </span>
            </button>

            {/* Segmented Engine Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {ENGINE_OPTIONS.map((opt) => {
                const configured = isProviderConfigured(opt.id);
                const isSelected = provider === opt.id;
                const isDisabled =
                  isLoading || (opt.id !== "auto" && !configured);

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => {
                      setProvider(opt.id);
                      setSelectedModel("");
                    }}
                    className={`text-left p-2.5 rounded-xl border transition-all flex flex-col justify-between gap-1 ${
                      isSelected
                        ? "bg-indigo-600/10 dark:bg-indigo-500/20 border-indigo-500 ring-1 ring-indigo-500/40"
                        : isDisabled
                        ? "bg-slate-100/70 dark:bg-slate-900/40 border-slate-200/70 dark:border-slate-800/60 opacity-55 cursor-not-allowed"
                        : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 w-full">
                      <span
                        className={`text-xs font-bold ${
                          isSelected
                            ? "text-indigo-700 dark:text-indigo-300"
                            : "text-slate-800 dark:text-slate-200"
                        }`}
                      >
                        {opt.label}
                      </span>
                      {opt.id !== "auto" && availability !== null && (
                        <span
                          className={`px-1.5 py-0.2 rounded text-[9px] font-bold uppercase ${
                            configured
                              ? "bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300"
                              : "bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                          }`}
                        >
                          {configured ? "Ready" : "No Key"}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {opt.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Optional Model Picker */}
            {availableModelsForProvider.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label
                    htmlFor="llm-model"
                    className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1"
                  >
                    Model Override (Optional)
                  </label>
                  <select
                    id="llm-model"
                    disabled={isLoading}
                    value={selectedModel}
                    onChange={(e) => setSelectedModel(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Default Best Model for Provider</option>
                    {availableModelsForProvider.map((m) => (
                      <option key={`${m.provider}:${m.id}`} value={m.id}>
                        {m.provider.toUpperCase()} · {m.id}
                      </option>
                    ))}
                    <option value="__custom__">Enter custom model ID...</option>
                  </select>
                </div>

                {selectedModel === "__custom__" && (
                  <div>
                    <label
                      htmlFor="custom-model-id"
                      className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1"
                    >
                      Custom Model ID
                    </label>
                    <input
                      id="custom-model-id"
                      type="text"
                      disabled={isLoading}
                      value={customModel}
                      onChange={(e) => setCustomModel(e.target.value)}
                      placeholder="e.g. claude-sonnet-4-5, gpt-4o-mini, gemini-3.8-flash"
                      className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Optional Custom Credentials Override */}
            <div className="pt-0.5">
              <button
                type="button"
                onClick={() => setShowCustomCredentials((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>
                  {showCustomCredentials
                    ? "Hide Custom API Key / Base URL"
                    : "Optional: Use Custom API Key / Base URL Override"}
                </span>
                {showCustomCredentials ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>

              {showCustomCredentials && (
                <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="custom-base-url"
                      className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1"
                    >
                      BASE_URL (optional)
                    </label>
                    <input
                      id="custom-base-url"
                      type="text"
                      disabled={isLoading}
                      value={customBaseUrl}
                      onChange={(e) => setCustomBaseUrl(e.target.value)}
                      placeholder="http://127.0.0.1:31416/v1"
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 font-mono placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="custom-api-key"
                      className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1"
                    >
                      API_KEY (optional, overrides server env)
                    </label>
                    <input
                      id="custom-api-key"
                      type="password"
                      disabled={isLoading}
                      value={customApiKey}
                      onChange={(e) => setCustomApiKey(e.target.value)}
                      placeholder="AQ.... / sk-ant-... / sk-..."
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 font-mono placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div className="sm:col-span-2 flex items-center justify-between text-[11px] text-slate-400">
                    <span>
                      Keys entered here are kept in sessionStorage only and never exposed in client bundles.
                    </span>
                    <button
                      type="button"
                      disabled={loadingProviders || isLoading}
                      onClick={() => refreshProviderAvailability()}
                      className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
                    >
                      Verify Key / Load Models
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl text-rose-700 dark:text-rose-300 text-xs sm:text-sm font-medium flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              {error}
            </div>
          )}

          {/* Submit Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2.5 py-3.5 px-6 rounded-xl font-bold text-white bg-gradient-to-r from-indigo-600 via-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 active:scale-[0.99] shadow-lg shadow-indigo-500/25 disabled:opacity-50 disabled:pointer-events-none transition-all text-sm sm:text-base"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              {isLoading
                ? "Running Deep Analysis..."
                : "Analyze Tech Competitors & Generate Battlecards"}
            </button>

            <div className="flex flex-wrap items-center justify-center gap-4 mt-3 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Parallel Jina Reader Extraction
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                Gemini + Claude + OpenAI Fallback
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-violet-500" />
                Strict Structured JSON
              </span>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
