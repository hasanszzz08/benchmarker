import Anthropic from "@anthropic-ai/sdk";
import { GoogleGenAI } from "@google/genai";
import OpenAI from "openai";
import {
  AIProviderId,
  DiscoveredModel,
  LLMConfigOverride,
  LLMProvider,
  ProvidersAvailabilityResponse,
  ProviderStatusResponse,
} from "@/types";
import {
  BENCHMARKR_SYSTEM_PROMPT,
  BenchMarkrRawPayload,
  parseStrictJsonResponse,
} from "@/lib/ai/sanitizer";

function buildDefaultModels(
  envModel: string | undefined,
  primaryDefault: string,
  fallbacks: string[]
): string[] {
  const ordered = [
    ...(envModel?.trim() ? [envModel.trim()] : []),
    primaryDefault,
    ...fallbacks,
  ];
  return Array.from(new Set(ordered));
}

export function getGeminiModels(): string[] {
  return buildDefaultModels(process.env.GEMINI_MODEL, "gemini-4-hydrogen", [
    "gemini-3.5-flash-lite",
    "gemini-3.8-flash",
    "gemini-3.1-flash-lite",
    "gemini-3.7-flash",
    "gemini-3.6-flash",
  ]);
}

export function getAnthropicModels(): string[] {
  return buildDefaultModels(process.env.ANTHROPIC_MODEL, "claude-sonnet-5-5", [
    "claude-sonnet-4-5",
    "claude-sonnet-4-20250514",
    "claude-3-7-sonnet-latest",
    "claude-3-5-sonnet-latest",
  ]);
}

export function getOpenAIModels(): string[] {
  return buildDefaultModels(process.env.OPENAI_MODEL, "gpt-6.2-sol", [
    "gpt-4o-mini",
    "gpt-4o",
  ]);
}

const PREFERRED_OPENAI_MODEL_ORDER = [
  "gpt-6.2-sol",
  "gpt-4o-mini",
  "gpt-4o",
  "gpt-oss-120b",
  "llama-3.3-70b",
  "qwen3.8-27b",
  "qwen3.5-397b",
  "qwen3.6-27b",
  "gemma-4-31b",
  "nemotron-3.5-lightning",
  "mistral-small-3.2-24b",
];

const NOISY_MODEL_PATTERNS = [
  /prompt-guard/i,
  /guard-gen/i,
  /sea-guard/i,
  /pythia-70m/i,
  /cerebras-gpt/i,
  /uncensored/i,
  /heretic/i,
  /stheno/i,
  /nymphaea/i,
  /forgotten-safeword/i,
  /bloodmoon/i,
  /magnum/i,
  /lotus/i,
  /angelic/i,
  /thea-rp/i,
  /super-nova/i,
  /cydonia/i,
  /skyfall/i,
  /behemoth/i,
  /magidonia/i,
  /impish/i,
  /-(0\.6b|0\.8b|1b|3b|4b)\b/i,
  /fusion/i,
  /^auto:/i,
];

export interface ProviderExecutionOptions {
  apiKey?: string;
  baseUrl?: string;
  model?: string;
  timeoutMs?: number;
}

export interface ProviderRunResult {
  data: BenchMarkrRawPayload;
  modelUsed: string;
}

export interface FallbackRouterResult {
  data: BenchMarkrRawPayload;
  providerUsed: AIProviderId;
  modelUsed: string;
  fallbackTriggered: boolean;
}

interface DerivedGatewayEndpoints {
  rootUrl: string;
  v1Url: string;
  modelsUrl: string;
}

function isLocalUrl(url?: string): boolean {
  return Boolean(
    url && /^https?:\/\/(127\.0\.0\.1|localhost|0\.0\.0\.0)(:\d+)?/i.test(url)
  );
}

function sanitizeEnvUrl(url?: string): string | undefined {
  if (!url) return undefined;
  if (process.env.VERCEL === "1" && isLocalUrl(url)) {
    return undefined;
  }
  return url;
}

export function deriveGatewayUrls(rawBaseUrl: string): DerivedGatewayEndpoints {
  const trimmed = rawBaseUrl.trim().replace(/\/+$/, "");
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(
      `Invalid BASE_URL "${rawBaseUrl}". Expected http(s)://host[:port][/v1].`
    );
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`Unsupported protocol in BASE_URL "${rawBaseUrl}".`);
  }

  const cleanPath = parsed.pathname
    .replace(/\/chat\/completions$/i, "")
    .replace(/\/messages$/i, "")
    .replace(/\/models$/i, "")
    .replace(/\/+$/, "");

  const originWithPath = `${parsed.origin}${cleanPath}`;
  const endsWithVersion = /\/v\d+(beta)?$/i.test(cleanPath);

  const rootUrl = cleanPath.toLowerCase().endsWith("/v1")
    ? `${parsed.origin}${cleanPath.slice(0, -3)}`.replace(/\/+$/, "")
    : originWithPath;

  const v1Url = endsWithVersion ? originWithPath : `${originWithPath}/v1`;

  return {
    rootUrl,
    v1Url,
    modelsUrl: `${v1Url}/models`,
  };
}

async function fetchGatewayModels(
  baseUrl: string,
  apiKey: string,
  timeoutMs = 800
): Promise<{ reachable: boolean; models: DiscoveredModel[] }> {
  const { modelsUrl } = deriveGatewayUrls(baseUrl);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(modelsUrl, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "x-api-key": apiKey,
        Accept: "application/json",
      },
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timer);

    if (!res.ok) return { reachable: true, models: [] };

    const payload = await res.json();
    const list = Array.isArray(payload?.data) ? payload.data : [];
    const results: DiscoveredModel[] = [];

    for (const item of list) {
      const id = typeof item?.id === "string" ? item.id.trim() : "";
      if (!id) continue;

      const isAvailable =
        item.available !== undefined
          ? Boolean(item.available)
          : item.execution_status !== "needsKey";

      if (!isAvailable || NOISY_MODEL_PATTERNS.some((rx) => rx.test(id))) {
        continue;
      }

      const supportedParams: string[] = Array.isArray(item.supported_parameters)
        ? item.supported_parameters
        : [];

      results.push({
        id,
        name: String(item.name || id),
        provider: /^claude/i.test(id) ? "anthropic" : "openai",
        available: true,
        supportsJsonFormat:
          supportedParams.length === 0
            ? undefined
            : supportedParams.includes("response_format"),
        reason: item.unavailable_reason ?? null,
      });
    }

    results.sort((a, b) => {
      const rank = (m: DiscoveredModel) => {
        if (m.id === "claude-sonnet-5-5") return 1;
        if (m.id === "claude-sonnet-4-5") return 2;
        if (m.id === "claude-opus-4-5") return 3;
        const idx = PREFERRED_OPENAI_MODEL_ORDER.indexOf(m.id);
        if (idx !== -1) return 10 + idx;
        if (m.id === "auto") return 200;
        return 100;
      };
      return rank(a) - rank(b);
    });

    return { reachable: true, models: results };
  } catch {
    clearTimeout(timer);
    return { reachable: false, models: [] };
  }
}

export function getEnvCredentials(override?: LLMConfigOverride) {
  const overrideProvider = override?.provider;
  const overrideKey = override?.apiKey?.trim() || undefined;
  const overrideBase = override?.baseUrl?.trim() || undefined;

  const gatewayBase = overrideBase || sanitizeEnvUrl(process.env.BASE_URL?.trim());
  const gatewayKey = overrideKey || process.env.API_KEY?.trim() || undefined;

  const geminiKey =
    (overrideProvider === "gemini" ? overrideKey : undefined) ||
    process.env.GEMINI_API_KEY?.trim() ||
    undefined;

  const directAnthropicKey =
    (overrideProvider === "anthropic" ? overrideKey : undefined) ||
    process.env.ANTHROPIC_API_KEY?.trim() ||
    undefined;

  const directAnthropicBase =
    (overrideProvider === "anthropic" ? overrideBase : undefined) ||
    sanitizeEnvUrl(process.env.ANTHROPIC_BASE_URL?.trim()) ||
    undefined;

  const directOpenAIKey =
    (overrideProvider === "openai" ? overrideKey : undefined) ||
    process.env.OPENAI_API_KEY?.trim() ||
    undefined;

  const directOpenAIBase =
    (overrideProvider === "openai" ? overrideBase : undefined) ||
    sanitizeEnvUrl(process.env.OPENAI_BASE_URL?.trim()) ||
    undefined;

  return {
    gatewayBase,
    gatewayKey,
    geminiKey,
    directAnthropicKey,
    directAnthropicBase,
    directOpenAIKey,
    directOpenAIBase,
  };
}

export async function getConfiguredProviders(
  override?: LLMConfigOverride
): Promise<ProvidersAvailabilityResponse> {
  const creds = getEnvCredentials(override);

  let gatewayReachable = false;
  if (creds.gatewayBase && creds.gatewayKey) {
    if (isLocalUrl(creds.gatewayBase)) {
      const probe = await fetchGatewayModels(creds.gatewayBase, creds.gatewayKey, 600);
      gatewayReachable = probe.reachable;
    } else {
      gatewayReachable = true;
    }
  }

  const gemini = Boolean(creds.geminiKey);
  const anthropic = Boolean(creds.directAnthropicKey || gatewayReachable);
  const openai = Boolean(creds.directOpenAIKey || gatewayReachable);

  return {
    gemini,
    anthropic,
    openai,
    anyConfigured: gemini || anthropic || openai,
  };
}

export async function getProviderStatusAndModels(
  override?: LLMConfigOverride
): Promise<ProviderStatusResponse> {
  const creds = getEnvCredentials(override);
  const availability = await getConfiguredProviders(override);

  let discoveredModels: DiscoveredModel[] = [];
  if (creds.gatewayBase && creds.gatewayKey) {
    const res = await fetchGatewayModels(creds.gatewayBase, creds.gatewayKey, 1500);
    discoveredModels = res.models;
  }

  const seenIds = new Set(discoveredModels.map((m) => m.id));
  if (availability.anthropic) {
    for (const m of getAnthropicModels()) {
      if (!seenIds.has(m)) {
        seenIds.add(m);
        discoveredModels.push({
          id: m,
          name: m,
          provider: "anthropic",
          available: true,
        });
      }
    }
  }

  if (availability.openai && !creds.gatewayBase) {
    for (const m of getOpenAIModels()) {
      if (!seenIds.has(m)) {
        seenIds.add(m);
        discoveredModels.push({
          id: m,
          name: m,
          provider: "openai",
          available: true,
          supportsJsonFormat: true,
        });
      }
    }
  }

  if (availability.gemini) {
    for (const m of getGeminiModels()) {
      if (!seenIds.has(m)) {
        seenIds.add(m);
        discoveredModels.push({
          id: m,
          name: m,
          provider: "gemini",
          available: true,
          supportsJsonFormat: true,
        });
      }
    }
  }

  const gatewayHost = creds.gatewayBase
    ? deriveGatewayUrls(creds.gatewayBase).rootUrl
    : null;

  return {
    configuredProviders: {
      gateway: Boolean(creds.gatewayBase && creds.gatewayKey),
      anthropic: availability.anthropic,
      openai: availability.openai,
      gemini: availability.gemini,
    },
    gatewayHost,
    defaultProvider: "auto",
    defaultModel: process.env.LLM_MODEL?.trim() || "",
    models: discoveredModels,
  };
}

function isModelNotFoundError(err: unknown): boolean {
  const msg = (err as Error)?.message || "";
  const status = (err as { status?: number })?.status;
  return status === 404 || /NOT_FOUND|model_not_found|does not exist/i.test(msg);
}

/**
 * Runs competitor analysis using Google Gemini (@google/genai) in JSON mode.
 */
export async function runGemini(
  prompt: string,
  options?: ProviderExecutionOptions
): Promise<BenchMarkrRawPayload> {
  const result = await runGeminiWithMeta(prompt, options);
  return result.data;
}

export async function runGeminiWithMeta(
  prompt: string,
  options?: ProviderExecutionOptions
): Promise<ProviderRunResult> {
  const apiKey = options?.apiKey?.trim() || process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  const ai = new GoogleGenAI({ apiKey });
  const modelsToTry = options?.model?.trim()
    ? [options.model.trim()]
    : getGeminiModels();

  const totalBudgetMs = options?.timeoutMs ?? 25000;
  const geminiDeadline = Date.now() + totalBudgetMs;
  let lastError: Error | null = null;

  for (let i = 0; i < modelsToTry.length; i++) {
    const model = modelsToTry[i];
    const remaining = geminiDeadline - Date.now();
    if (remaining < 2000) break;

    const perCallTimeout =
      modelsToTry.length - i > 1 ? Math.min(10000, remaining) : remaining;

    try {
      const response = await Promise.race([
        ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            systemInstruction: BENCHMARKR_SYSTEM_PROMPT,
            responseMimeType: "application/json",
            temperature: 0.2,
          },
        }),
        new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(new Error(`Gemini (${model}) request timed out.`)),
            perCallTimeout
          )
        ),
      ]);

      const rawText = response.text?.trim() || "";
      const parsed = parseStrictJsonResponse(rawText);
      return { data: parsed, modelUsed: model };
    } catch (err: unknown) {
      lastError = err as Error;
      console.warn(`[Gemini Provider] ${model} failed:`, lastError.message);
    }
  }

  throw lastError || new Error("Gemini analysis failed.");
}

/**
 * Runs competitor analysis using Anthropic Claude (@anthropic-ai/sdk).
 */
export async function runAnthropic(
  prompt: string,
  options?: ProviderExecutionOptions
): Promise<BenchMarkrRawPayload> {
  const result = await runAnthropicWithMeta(prompt, options);
  return result.data;
}

export async function runAnthropicWithMeta(
  prompt: string,
  options?: ProviderExecutionOptions
): Promise<ProviderRunResult> {
  const apiKey =
    options?.apiKey?.trim() ||
    process.env.ANTHROPIC_API_KEY?.trim() ||
    process.env.API_KEY?.trim();

  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is not configured.");
  }

  const rawBaseUrl =
    options?.baseUrl?.trim() ||
    sanitizeEnvUrl(process.env.ANTHROPIC_BASE_URL?.trim()) ||
    sanitizeEnvUrl(process.env.BASE_URL?.trim());

  const baseURL = rawBaseUrl ? deriveGatewayUrls(rawBaseUrl).rootUrl : undefined;
  const timeout = options?.timeoutMs ?? 35000;

  const client = new Anthropic({
    apiKey,
    ...(baseURL ? { baseURL } : {}),
    timeout,
    maxRetries: 0,
  });

  const modelsToTry = options?.model?.trim()
    ? [options.model.trim()]
    : getAnthropicModels();

  let lastError: Error | null = null;

  for (const model of modelsToTry) {
    try {
      const message = await client.messages.create({
        model,
        max_tokens: 8192,
        system: BENCHMARKR_SYSTEM_PROMPT,
        messages: [{ role: "user", content: prompt }],
      });

      const text = message.content
        .filter((block): block is Anthropic.TextBlock => block.type === "text")
        .map((block) => block.text)
        .join("\n")
        .trim();

      const parsed = parseStrictJsonResponse(text);
      return { data: parsed, modelUsed: model };
    } catch (err: unknown) {
      lastError = err as Error;
      console.warn(`[Anthropic Provider] ${model} failed:`, lastError.message);
      if (!isModelNotFoundError(err)) {
        throw lastError;
      }
    }
  }

  throw lastError || new Error("Anthropic analysis failed.");
}

/**
 * Runs competitor analysis using OpenAI (openai SDK) in JSON object mode.
 */
export async function runOpenAI(
  prompt: string,
  options?: ProviderExecutionOptions
): Promise<BenchMarkrRawPayload> {
  const result = await runOpenAIWithMeta(prompt, options);
  return result.data;
}

export async function runOpenAIWithMeta(
  prompt: string,
  options?: ProviderExecutionOptions
): Promise<ProviderRunResult> {
  const apiKey =
    options?.apiKey?.trim() ||
    process.env.OPENAI_API_KEY?.trim() ||
    process.env.API_KEY?.trim();

  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured.");
  }

  const rawBaseUrl =
    options?.baseUrl?.trim() ||
    sanitizeEnvUrl(process.env.OPENAI_BASE_URL?.trim()) ||
    sanitizeEnvUrl(process.env.BASE_URL?.trim());

  const baseURL = rawBaseUrl ? deriveGatewayUrls(rawBaseUrl).v1Url : undefined;
  const timeout = options?.timeoutMs ?? 35000;

  const client = new OpenAI({
    apiKey,
    ...(baseURL ? { baseURL } : {}),
    timeout,
    maxRetries: 0,
  });

  let candidateModels: Array<{ id: string; supportsJsonFormat?: boolean }> = [];
  if (options?.model?.trim()) {
    candidateModels = [{ id: options.model.trim() }];
  } else if (baseURL && !/api\.openai\.com/i.test(baseURL)) {
    const catalog = await fetchGatewayModels(baseURL, apiKey, 1500);
    const openAiCatalog = catalog.models.filter(
      (m) => m.provider === "openai" && m.id !== "auto"
    );
    candidateModels =
      openAiCatalog.length > 0
        ? openAiCatalog.slice(0, 4).map((m) => ({
            id: m.id,
            supportsJsonFormat: m.supportsJsonFormat,
          }))
        : getOpenAIModels().map((id) => ({ id }));
  } else {
    candidateModels = getOpenAIModels().map((id) => ({
      id,
      supportsJsonFormat: true,
    }));
  }

  let lastError: Error | null = null;

  for (const candidate of candidateModels) {
    const sendCompletion = async (withResponseFormat: boolean) => {
      return client.chat.completions.create({
        model: candidate.id,
        temperature: 0.2,
        max_tokens: 8192,
        ...(withResponseFormat ? { response_format: { type: "json_object" } } : {}),
        messages: [
          { role: "system", content: BENCHMARKR_SYSTEM_PROMPT },
          { role: "user", content: prompt },
        ],
      });
    };

    try {
      const completion = await (candidate.supportsJsonFormat === false
        ? sendCompletion(false)
        : sendCompletion(true).catch((err: unknown) => {
            const msg = (err as Error)?.message || "";
            const status = (err as { status?: number })?.status;
            if (
              status === 400 &&
              /response_format|json_object|unsupported/i.test(msg)
            ) {
              return sendCompletion(false);
            }
            throw err;
          }));

      const message = completion.choices?.[0]?.message as
        | { content?: string | null; reasoning?: string | null }
        | undefined;
      const rawText =
        message?.content?.trim() || message?.reasoning?.trim() || "";

      const parsed = parseStrictJsonResponse(rawText);
      return { data: parsed, modelUsed: candidate.id };
    } catch (err: unknown) {
      lastError = err as Error;
      console.warn(`[OpenAI Provider] ${candidate.id} failed:`, lastError.message);
    }
  }

  throw lastError || new Error("OpenAI analysis failed.");
}

/**
 * Multi-provider sequential router with automatic fallback:
 * - "auto": Gemini -> Anthropic -> OpenAI across configured providers.
 * - Specific provider: tries preferredProvider first, falling back to others if it fails.
 */
export async function runAnalysisWithFallback(
  prompt: string,
  preferredProvider: Exclude<LLMProvider, "consensus"> = "auto",
  options?: {
    llmConfig?: LLMConfigOverride;
    deadlineMs?: number;
  }
): Promise<FallbackRouterResult> {
  const override = options?.llmConfig;
  const deadlineMs = options?.deadlineMs ?? Date.now() + 50000;
  const creds = getEnvCredentials(override);
  const availability = await getConfiguredProviders(override);

  const standardOrder: AIProviderId[] = ["gemini", "anthropic", "openai"];
  const isAvailable = (p: AIProviderId): boolean => {
    if (p === "gemini")
      return availability.gemini || Boolean(override?.provider === "gemini" && override.apiKey);
    if (p === "anthropic")
      return (
        availability.anthropic || Boolean(override?.provider === "anthropic" && override.apiKey)
      );
    return availability.openai || Boolean(override?.provider === "openai" && override.apiKey);
  };

  let executionOrder: AIProviderId[];
  if (preferredProvider === "auto") {
    executionOrder = standardOrder.filter(isAvailable);
  } else {
    const others = standardOrder.filter((p) => p !== preferredProvider && isAvailable(p));
    executionOrder = [preferredProvider, ...others];
  }

  if (executionOrder.length === 0) {
    throw new Error(
      "No AI providers are configured. Please set GEMINI_API_KEY, ANTHROPIC_API_KEY, or OPENAI_API_KEY in .env.local or Vercel Environment Variables."
    );
  }

  const errors: string[] = [];

  for (let idx = 0; idx < executionOrder.length; idx++) {
    const providerId = executionOrder[idx];
    const remainingMs = deadlineMs - Date.now();
    if (remainingMs < 4000) {
      break;
    }

    const perProviderTimeout =
      executionOrder.length - idx > 1
        ? Math.min(22000, remainingMs - 1500)
        : Math.max(4000, remainingMs - 1000);

    const execOpts: ProviderExecutionOptions = {
      timeoutMs: perProviderTimeout,
      model:
        idx === 0 || preferredProvider === providerId
          ? override?.model
          : undefined,
      apiKey:
        override?.provider === providerId || override?.provider === "auto"
          ? override?.apiKey
          : undefined,
      baseUrl:
        override?.provider === providerId || override?.provider === "auto"
          ? override?.baseUrl
          : undefined,
    };

    try {
      console.log(
        `[AI Router] Executing provider=${providerId} (attempt ${idx + 1}/${executionOrder.length})`
      );

      if (providerId === "gemini") {
        if (!execOpts.apiKey && !creds.geminiKey) {
          throw new Error("GEMINI_API_KEY is not configured.");
        }
        const res = await runGeminiWithMeta(prompt, {
          ...execOpts,
          apiKey: execOpts.apiKey || creds.geminiKey,
        });
        return {
          data: res.data,
          providerUsed: "gemini",
          modelUsed: res.modelUsed,
          fallbackTriggered: idx > 0,
        };
      }

      if (providerId === "anthropic") {
        const res = await runAnthropicWithMeta(prompt, {
          ...execOpts,
          apiKey: execOpts.apiKey || creds.directAnthropicKey || creds.gatewayKey,
          baseUrl: execOpts.baseUrl || creds.directAnthropicBase || creds.gatewayBase,
        });
        return {
          data: res.data,
          providerUsed: "anthropic",
          modelUsed: res.modelUsed,
          fallbackTriggered: idx > 0,
        };
      }

      const res = await runOpenAIWithMeta(prompt, {
        ...execOpts,
        apiKey: execOpts.apiKey || creds.directOpenAIKey || creds.gatewayKey,
        baseUrl: execOpts.baseUrl || creds.directOpenAIBase || creds.gatewayBase,
      });
      return {
        data: res.data,
        providerUsed: "openai",
        modelUsed: res.modelUsed,
        fallbackTriggered: idx > 0,
      };
    } catch (err: unknown) {
      const msg = (err as Error)?.message || "Unknown provider error";
      console.warn(`[AI Router] Provider ${providerId} failed:`, msg);
      errors.push(`${providerId}: ${msg}`);
    }
  }

  throw new Error(`All configured AI providers failed. ${errors.join(" | ")}`);
}
