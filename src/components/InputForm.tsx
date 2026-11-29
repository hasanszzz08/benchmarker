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
      <div className="mb-6 glass-panel p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5df0a8] flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-[#5df0a8]" />
            Quick Test Scenarios (1-Click Fill)
          </span>
          <span className="text-[11px] text-[#9aa6c4]">
            Click to autofill sample URLs
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              disabled={isLoading}
              onClick={() => handleApplyPreset(preset)}
              className="text-left px-3.5 py-2.5 rounded-xl bg-[#040a1e]/60 hover:bg-[#5df0a8]/10 border border-[var(--line)] hover:border-[#5df0a8]/40 transition-all group disabled:opacity-50"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#5df0a8]">
                  {preset.category}
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-[#9aa6c4] group-hover:text-[#5df0a8] group-hover:translate-x-0.5 transition-all" />
              </div>
              <p className="text-xs font-semibold text-[#f3f6ff] mt-0.5 truncate">
                {preset.label}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Main Command Center Box */}
      <div className="glass-panel-strong p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: User's Product */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="user-url"
                className="text-sm font-bold text-[#f3f6ff] flex items-center gap-2.5"
              >
                <div className="w-6 h-6 rounded-full bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018] flex items-center justify-center text-xs font-black shadow-sm shadow-[#5df0a8]/40">
                  1
                </div>
                Your Product or Website URL
                <span className="text-[#ffd27a] font-bold">*</span>
              </label>
              <span className="text-xs text-[#9aa6c4]">
                Subject of the battlecards
              </span>
            </div>

            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#6b7796]">
                <Globe className="w-4 h-4" />
              </div>
              <input
                id="user-url"
                type="text"
                disabled={isLoading}
                value={userUrl}
                onChange={(e) => setUserUrl(e.target.value)}
                placeholder="https://yourproduct.com"
                className="w-full pl-10 pr-4 py-3 bg-[#040a1e]/70 border border-[var(--line-strong)] rounded-xl text-[#f3f6ff] placeholder-[#6b7796] text-sm focus:outline-none focus:ring-2 focus:ring-[#5df0a8]/70 focus:border-[#5df0a8] transition-all"
                required
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <label
                  htmlFor="user-desc"
                  className="text-xs font-medium text-[#9aa6c4] flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5 text-[#5df0a8]" />
                  Product Description / Key Positioning{" "}
                  <span className="text-[#6b7796] text-[11px] font-normal">
                    (Optional)
                  </span>
                </label>
                <span className="text-[11px] text-[#6b7796]">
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
                className="w-full px-3.5 py-2.5 bg-[#040a1e]/70 border border-[var(--line-strong)] rounded-xl text-[#f3f6ff] placeholder-[#6b7796] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#5df0a8]/70 focus:border-[#5df0a8] transition-all resize-none"
              />
            </div>
          </div>

          <div className="border-t border-[var(--line)] my-2" />

          {/* Section 2: Competitor URLs */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-sm font-bold text-[#f3f6ff] flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-full bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018] flex items-center justify-center text-xs font-black shadow-sm shadow-[#5df0a8]/40">
                  2
                </div>
                Competitor URLs (1 to 3)
                <span className="text-[#ffd27a] font-bold">*</span>
              </label>
              <span className="text-xs text-[#9aa6c4]">
                {competitorUrls.length} of 3 maximum
              </span>
            </div>

            <div className="space-y-2.5">
              {competitorUrls.map((url, index) => (
                <div key={index} className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#5df0a8]/80 text-xs font-mono font-bold">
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
                      className="w-full pl-10 pr-4 py-2.5 bg-[#040a1e]/70 border border-[var(--line-strong)] rounded-xl text-[#f3f6ff] placeholder-[#6b7796] text-sm focus:outline-none focus:ring-2 focus:ring-[#5df0a8]/70 focus:border-[#5df0a8] transition-all"
                    />
                  </div>

                  {competitorUrls.length > 1 && (
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => handleRemoveCompetitor(index)}
                      className="p-2.5 text-[#9aa6c4] hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all"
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
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5df0a8] hover:text-[#f3f6ff] py-1.5 px-3 rounded-full bg-[#5df0a8]/10 hover:bg-[#5df0a8]/20 border border-[#5df0a8]/25 transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Another Competitor ({3 - competitorUrls.length} remaining)
              </button>
            )}
          </div>

          <div className="border-t border-[var(--line)] my-2" />

          {/* Section 3: AI Engine Selector (Phase 3 & Phase 4 Multi-AI) */}
          <div className="space-y-4 bg-[#040a1e]/55 border border-[var(--line)] rounded-2xl p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-full bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018] flex items-center justify-center text-xs font-black shadow-sm shadow-[#5df0a8]/40">
                  3
                </div>
                <span className="text-sm font-bold text-[#f3f6ff] flex items-center gap-1.5">
                  <Cpu className="w-4 h-4 text-[#5df0a8]" />
                  AI Engine Selector
                </span>
              </div>

              <div className="flex items-center gap-2">
                {availability === null && loadingProviders ? (
                  <span className="text-[11px] text-[#9aa6c4]">
                    Checking configured providers...
                  </span>
                ) : hasAnyProvider ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#5df0a8]/10 text-[#5df0a8] border border-[#5df0a8]/25">
                    <CheckCircle2 className="w-3 h-3" />
                    Fallback Router Active
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#ffd27a]/10 text-[#ffd27a] border border-[#ffd27a]/25">
                    <AlertCircle className="w-3 h-3" />
                    No server API keys configured
                  </span>
                )}

                <button
                  type="button"
                  disabled={loadingProviders || isLoading}
                  onClick={() => refreshProviderAvailability()}
                  className="p-1.5 rounded-lg border border-[var(--line-strong)] bg-[#060a18]/80 text-[#9aa6c4] hover:text-[#5df0a8] hover:border-[#5df0a8]/40 transition-colors disabled:opacity-50"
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
              className={`w-full text-left p-4 rounded-xl border transition-all flex flex-wrap items-center justify-between gap-3 ${
                provider === "consensus"
                  ? "bg-gradient-to-r from-[#5df0a8]/15 via-[#3a6cff]/10 to-[#2fd38a]/15 border-[#5df0a8] ring-1 ring-[#5df0a8]/45 shadow-lg shadow-[#5df0a8]/10"
                  : !isConsensusEnabled
                  ? "bg-[#040a1e]/40 border-[var(--line)] opacity-60 cursor-not-allowed"
                  : "bg-[#060a18]/65 border-[var(--line-strong)] hover:border-[#5df0a8]/55"
              }`}
            >
              <div className="flex items-start gap-2.5">
                <span className="px-2 py-1 rounded-full bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018] text-[10px] font-black uppercase tracking-wider shrink-0 mt-0.5">
                  Consensus
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs sm:text-sm font-extrabold text-[#f3f6ff]">
                      Multi-AI Consensus Mode (All 3 AIs)
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#3a6cff]/15 text-[#9fc4ff] border border-[#3a6cff]/30">
                      Parallel Merge
                    </span>
                  </div>
                  <p className="text-[11px] text-[#9aa6c4] mt-0.5 leading-relaxed">
                    Runs Gemini, Claude &amp; OpenAI in parallel, averages CPM &amp; strategy scores, votes on feature parity, and calculates an Agreement Confidence score.
                  </p>
                </div>
              </div>

              <span
                className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider shrink-0 ${
                  isConsensusEnabled
                    ? "bg-[#5df0a8]/15 text-[#5df0a8] border border-[#5df0a8]/35"
                    : "bg-white/5 text-[#6b7796] border border-[var(--line)]"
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
                    className={`text-left p-3 rounded-xl border transition-all flex flex-col justify-between gap-1 ${
                      isSelected
                        ? "bg-[#5df0a8]/12 border-[#5df0a8] ring-1 ring-[#5df0a8]/40"
                        : isDisabled
                        ? "bg-[#040a1e]/40 border-[var(--line)] opacity-50 cursor-not-allowed"
                        : "bg-[#060a18]/65 border-[var(--line)] hover:border-[var(--line-strong)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 w-full">
                      <span
                        className={`text-xs font-bold ${
                          isSelected ? "text-[#5df0a8]" : "text-[#f3f6ff]"
                        }`}
                      >
                        {opt.label}
                      </span>
                      {opt.id !== "auto" && availability !== null && (
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                            configured
                              ? "bg-[#5df0a8]/15 text-[#5df0a8]"
                              : "bg-white/5 text-[#6b7796]"
                          }`}
                        >
                          {configured ? "Ready" : "No Key"}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-[#9aa6c4] truncate">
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
                    className="block text-[11px] font-semibold text-[#9aa6c4] mb-1"
                  >
                    Model Override (Optional)
                  </label>
                  <select
                    id="llm-model"
                    disabled={isLoading}
                    value={selectedModel}
                    onChange={(e) => setSelectedModel(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#040a1e] border border-[var(--line-strong)] rounded-xl text-[#f3f6ff] focus:outline-none focus:ring-2 focus:ring-[#5df0a8]/70"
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
                      className="block text-[11px] font-semibold text-[#9aa6c4] mb-1"
                    >
                      Custom Model ID
                    </label>
                    <input
                      id="custom-model-id"
                      type="text"
                      disabled={isLoading}
                      value={customModel}
                      onChange={(e) => setCustomModel(e.target.value)}
                      placeholder="e.g. claude-sonnet-4-5, gpt-4o-mini, gemini-2.5-flash"
                      className="w-full px-3 py-2 text-xs bg-[#040a1e] border border-[var(--line-strong)] rounded-xl text-[#f3f6ff] placeholder-[#6b7796] focus:outline-none focus:ring-2 focus:ring-[#5df0a8]/70"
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
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9aa6c4] hover:text-[#5df0a8] transition-colors"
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
                <div className="mt-3 pt-3 border-t border-[var(--line)] grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="custom-base-url"
                      className="block text-[11px] font-medium text-[#9aa6c4] mb-1"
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
                      className="w-full px-3 py-2 text-xs bg-[#040a1e] border border-[var(--line-strong)] rounded-xl text-[#f3f6ff] font-mono placeholder-[#6b7796] focus:outline-none focus:ring-2 focus:ring-[#5df0a8]/70"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="custom-api-key"
                      className="block text-[11px] font-medium text-[#9aa6c4] mb-1"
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
                      className="w-full px-3 py-2 text-xs bg-[#040a1e] border border-[var(--line-strong)] rounded-xl text-[#f3f6ff] font-mono placeholder-[#6b7796] focus:outline-none focus:ring-2 focus:ring-[#5df0a8]/70"
                    />
                  </div>
                  <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6b7796]">
                    <span>
                      Keys entered here are kept in sessionStorage only and never exposed in client bundles.
                    </span>
                    <button
                      type="button"
                      disabled={loadingProviders || isLoading}
                      onClick={() => refreshProviderAvailability()}
                      className="text-[#5df0a8] font-semibold hover:underline"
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
            <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs sm:text-sm font-medium flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-rose-400 shrink-0" />
              {error}
            </div>
          )}

          {/* Submit Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading}
              className="btn btn-primary w-full py-4 text-sm sm:text-base font-bold"
            >
              <Sparkles className="w-4 h-4" />
              {isLoading
                ? "Running Deep Analysis..."
                : "Analyze Tech Competitors & Generate Battlecards"}
            </button>

            <div className="flex flex-wrap items-center justify-center gap-4 mt-4 text-[11px] text-[#9aa6c4]">
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#5df0a8]" />
                Parallel Jina Reader Extraction
              </span>
              <span className="text-[#6b7796]">•</span>
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#3a6cff]" />
                Gemini + Claude + OpenAI Fallback
              </span>
              <span className="text-[#6b7796]">•</span>
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#ffd27a]" />
                Strict Structured JSON
              </span>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
