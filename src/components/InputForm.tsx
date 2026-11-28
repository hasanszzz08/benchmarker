"use client";

import { useState } from "react";
import {
  Globe,
  Plus,
  Trash2,
  Sparkles,
  Zap,
  HelpCircle,
  FileText,
  Layers,
  ArrowRight,
} from "lucide-react";

interface InputFormProps {
  onSubmit: (data: {
    userUrl: string;
    userDescription?: string;
    competitorUrls: string[];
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

export function InputForm({ onSubmit, isLoading }: InputFormProps) {
  const [userUrl, setUserUrl] = useState("");
  const [userDescription, setUserDescription] = useState("");
  const [competitorUrls, setCompetitorUrls] = useState<string[]>(["", ""]);
  const [error, setError] = useState<string | null>(null);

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

    const validCompetitors = competitorUrls.map((u) => u.trim()).filter((u) => u.length > 0);

    if (validCompetitors.length === 0) {
      setError("Please enter at least one competitor URL to analyze (up to 3).");
      return;
    }

    onSubmit({
      userUrl: userUrl.trim(),
      userDescription: userDescription.trim() || undefined,
      competitorUrls: validCompetitors,
    });
  };

  return (
    <div className="w-full max-w-4xl mx-auto">
      {/* Presets Bar */}
      <div className="mb-6 bg-slate-100/80 dark:bg-slate-900/60 p-3 sm:p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800/80">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-indigo-500" />
            Quick Test Scenarios (1-Click Fill)
          </span>
          <span className="text-[11px] text-slate-400">Click to autofill sample URLs</span>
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
              <span className="text-xs text-slate-500">Subject of the battlecards</span>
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

            {/* Optional description */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="user-desc"
                  className="text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5 text-slate-400" />
                  Product Description / Key Positioning{" "}
                  <span className="text-slate-400 text-[11px] font-normal">(Optional)</span>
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
                      onChange={(e) => handleCompetitorChange(index, e.target.value)}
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
              {isLoading ? "Running Deep Analysis..." : "Analyze Tech Competitors & Generate Battlecards"}
            </button>

            <div className="flex items-center justify-center gap-4 mt-3 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Parallel Jina Reader Extraction
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                60s Max Duration Ready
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
