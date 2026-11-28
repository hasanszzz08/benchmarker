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

const PROVIDER_TIMEOUT_MS = 45000;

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
  return buildDefaultModels(process.env.GEMINI_MODEL, "gemini-2.5-flash", [
    "gemini-3.5-flash-lite",
    "gemini-3.8-flash",
    "gemini-3.1-flash-lite",
    "gemini-3.7-flash",
    "gemini-3.6-flash",
  ]);
}

export function getAnthropicModels(): string[] {
  return buildDefaultModels(
    process.env.ANTHROPIC_MODEL,
    "claude-3-5-haiku-latest",
    [
      "claude-sonnet-4-5",
      "claude-3-7-sonnet-latest",
      "claude-sonnet-4-20250514",
      "claude-3-5-sonnet-latest",
    ]
  );
}

export function getOpenAIModels(): string[] {
  return buildDefaultModels(process.env.OPENAI_MODEL, "gpt-4o-mini", ["gpt-4o"]);
}

const PREFERRED_OPENAI_MODEL_ORDER = [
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

/**
 * Validates that rawBaseUrl is an explicit, non-empty http:// or https:// URL
 * (never returns "" or invalid strings, and strips localhost URLs on Vercel).
 */
function resolveValidBaseUrl(raw?: string): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) {
    return undefined;
  }
  if (process.env.VERCEL === "1" && isLocalUrl(trimmed)) {
    return undefined;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return undefined;
    }
    return trimmed.replace(/\/+$/, "");
  } catch {
    return undefined;
  }
}

/**
 * Extracts real diagnostic details from SDK / network errors instead of opaque "Connection error".
 */
function formatProviderError(providerLabel: string, err: unknown): Error {
  if (!(err instanceof Error)) {
    return new Error(`${providerLabel} error: ${String(err)}`);
  }

  const anyErr = err as Error & {
    status?: number;
    code?: string;
    type?: string;
    cause?: unknown;
  };

  const details: string[] = [];
  if (anyErr.status !== undefined) details.push(`status=${anyErr.status}`);
  if (anyErr.code) details.push(`code=${anyErr.code}`);
  if (anyErr.type) details.push(`type=${anyErr.type}`);

  // Walk nested err.cause chain (e.g. OpenAI APIConnectionError -> TypeError: fetch failed -> AggregateError/ECONNREFUSED)
  let currentCause: unknown = anyErr.cause;
  let lastCauseMsg = "";
  for (let depth = 0; depth < 4 && currentCause; depth++) {
    const c = currentCause as {
      code?: string;
      message?: string;
      cause?: unknown;
      errors?: Array<{ code?: string; message?: string }>;
    };
    if (c.code && !details.includes(`causeCode=${c.code}`)) {
      details.push(`causeCode=${c.code}`);
    }
    if (Array.isArray(c.errors) && c.errors.length > 0) {
      const sub = c.errors[0];
      if (sub.code && !details.includes(`causeCode=${sub.code}`)) {
        details.push(`causeCode=${sub.code}`);
      }
      if (sub.message) lastCauseMsg = sub.message;
    } else if (c.message && c.message !== anyErr.message) {
      lastCauseMsg = c.message;
    }
    currentCause = c.cause;
  }

  if (lastCauseMsg) {
    details.push(`cause=${lastCauseMsg}`);
  }

  const detailSuffix = details.length > 0 ? ` [${details.join(", ")}]` : "";
  const formatted = new Error(`${anyErr.message}${detailSuffix}`) as Error & {
    status?: number;
    code?: string;
    cause?: unknown;
  };
  formatted.status = anyErr.status;
  formatted.code = anyErr.code;
  formatted.cause = anyErr.cause;
  return formatted;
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
  const validBase = resolveValidBaseUrl(baseUrl);
  if (!validBase) return { reachable: false, models: [] };

  const { modelsUrl } = deriveGatewayUrls(validBase);

  try {
    const res = await fetch(modelsUrl, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "x-api-key": apiKey,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });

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
        if (m.id === "claude-3-5-haiku-latest") return 1;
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
    return { reachable: false, models: [] };
  }
}

export function getEnvCredentials(override?: LLMConfigOverride) {
  const overrideProvider = override?.provider;
  const overrideKey = override?.apiKey?.trim() || undefined;
  const overrideBase = resolveValidBaseUrl(override?.baseUrl);

  const gatewayBase = overrideBase || resolveValidBaseUrl(process.env.BASE_URL);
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
    resolveValidBaseUrl(process.env.ANTHROPIC_BASE_URL) ||
    undefined;

  const directOpenAIKey =
    (overrideProvider === "openai" ? overrideKey : undefined) ||
    process.env.OPENAI_API_KEY?.trim() ||
    undefined;

  const directOpenAIBase =
    (overrideProvider === "openai" ? overrideBase : undefined) ||
    resolveValidBaseUrl(process.env.OPENAI_BASE_URL) ||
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

  const totalBudgetMs = options?.timeoutMs ?? PROVIDER_TIMEOUT_MS;
  const geminiDeadline = Date.now() + totalBudgetMs;
  let lastError: Error | null = null;

  for (let i = 0; i < modelsToTry.length; i++) {
    const model = modelsToTry[i];
    const remaining = geminiDeadline - Date.now();
    if (remaining < 2000) break;

    const perCallTimeout =
      modelsToTry.length - i > 1 ? Math.min(20000, remaining) : remaining;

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
            () => reject(new Error(`Gemini (${model}) request timed out after ${perCallTimeout}ms.`)),
            perCallTimeout
          )
        ),
      ]);

      const rawText = response.text?.trim() || "";
      const parsed = parseStrictJsonResponse(rawText);
      return { data: parsed, modelUsed: model };
    } catch (err: unknown) {
      lastError = formatProviderError(`Gemini(${model})`, err);
      console.warn(`[Gemini Provider] ${model} failed:`, lastError.message);
    }
  }

  throw lastError || new Error("Gemini analysis failed.");
}

/**
 * Runs competitor analysis using Anthropic Claude (@anthropic-ai/sdk).
 * Only passes baseURL if an explicit valid http(s):// URL is provided.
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
  const directKey = process.env.ANTHROPIC_API_KEY?.trim();
  const explicitKey = options?.apiKey?.trim();
  const fallbackGatewayKey = process.env.API_KEY?.trim();
  const apiKey = explicitKey || directKey || fallbackGatewayKey;

  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is not configured.");
  }

  const candidateRawBase =
    resolveValidBaseUrl(options?.baseUrl) ||
    resolveValidBaseUrl(process.env.ANTHROPIC_BASE_URL) ||
    (!directKey && !explicitKey ? resolveValidBaseUrl(process.env.BASE_URL) : undefined);

  const normalizedBaseUrl = candidateRawBase
    ? resolveValidBaseUrl(deriveGatewayUrls(candidateRawBase).rootUrl)
    : undefined;

  const timeout = options?.timeoutMs ?? PROVIDER_TIMEOUT_MS;
  const clientConfig: {
    apiKey: string;
    baseURL?: string;
    timeout: number;
    maxRetries: number;
  } = {
    apiKey,
    timeout,
    maxRetries: 0,
  };
  if (normalizedBaseUrl) {
    clientConfig.baseURL = normalizedBaseUrl;
  }

  const client = new Anthropic(clientConfig);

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
      lastError = formatProviderError(`Anthropic(${model})`, err);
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
 * Only passes baseURL if an explicit valid http(s):// URL is provided.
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
  const directKey = process.env.OPENAI_API_KEY?.trim();
  const explicitKey = options?.apiKey?.trim();
  const fallbackGatewayKey = process.env.API_KEY?.trim();
  const apiKey = explicitKey || directKey || fallbackGatewayKey;

  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured.");
  }

  const candidateRawBase =
    resolveValidBaseUrl(options?.baseUrl) ||
    resolveValidBaseUrl(process.env.OPENAI_BASE_URL) ||
    (!directKey && !explicitKey ? resolveValidBaseUrl(process.env.BASE_URL) : undefined);

  const normalizedBaseUrl = candidateRawBase
    ? resolveValidBaseUrl(deriveGatewayUrls(candidateRawBase).v1Url)
    : undefined;

  const timeout = options?.timeoutMs ?? PROVIDER_TIMEOUT_MS;
  const clientConfig: {
    apiKey: string;
    baseURL?: string;
    timeout: number;
    maxRetries: number;
  } = {
    apiKey,
    timeout,
    maxRetries: 0,
  };
  if (normalizedBaseUrl) {
    clientConfig.baseURL = normalizedBaseUrl;
  }

  const client = new OpenAI(clientConfig);

  let candidateModels: Array<{ id: string; supportsJsonFormat?: boolean }> = [];
  if (options?.model?.trim()) {
    candidateModels = [{ id: options.model.trim() }];
  } else if (normalizedBaseUrl && !/api\.openai\.com/i.test(normalizedBaseUrl)) {
    const catalog = await fetchGatewayModels(normalizedBaseUrl, apiKey, 1500);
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
      lastError = formatProviderError(`OpenAI(${candidate.id})`, err);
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
  const deadlineMs = options?.deadlineMs ?? Date.now() + 52000;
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

    // Individual 45-second ceiling per provider capped safely within Vercel deadline
    const perProviderTimeout = Math.min(PROVIDER_TIMEOUT_MS, Math.max(4000, remainingMs - 1000));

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
        const useGatewayFallback = !creds.directAnthropicKey && !execOpts.apiKey;
        const res = await runAnthropicWithMeta(prompt, {
          ...execOpts,
          apiKey: execOpts.apiKey || creds.directAnthropicKey || creds.gatewayKey,
          baseUrl:
            execOpts.baseUrl ||
            creds.directAnthropicBase ||
            (useGatewayFallback ? creds.gatewayBase : undefined),
        });
        return {
          data: res.data,
          providerUsed: "anthropic",
          modelUsed: res.modelUsed,
          fallbackTriggered: idx > 0,
        };
      }

      const useGatewayFallback = !creds.directOpenAIKey && !execOpts.apiKey;
      const res = await runOpenAIWithMeta(prompt, {
        ...execOpts,
        apiKey: execOpts.apiKey || creds.directOpenAIKey || creds.gatewayKey,
        baseUrl:
          execOpts.baseUrl ||
          creds.directOpenAIBase ||
          (useGatewayFallback ? creds.gatewayBase : undefined),
      });
      return {
        data: res.data,
        providerUsed: "openai",
        modelUsed: res.modelUsed,
        fallbackTriggered: idx > 0,
      };
    } catch (err: unknown) {
      const formatted = formatProviderError(providerId, err);
      console.warn(`[AI Router] Provider ${providerId} failed:`, formatted.message);
      errors.push(`${providerId}: ${formatted.message}`);
    }
  }

  throw new Error(`All configured AI providers failed. ${errors.join(" | ")}`);
}

/**
 * Generates a concise 2-sentence diff summary comparing previous and updated competitor snapshots.
 * Falls back cleanly across configured AI providers or returns a deterministic note if none succeed.
 */
export async function generateCompetitorDiffSummary(
  url: string,
  previousSnapshot: string,
  currentSnapshot: string
): Promise<string> {
  const creds = getEnvCredentials();
  const availability = await getConfiguredProviders();
  const sys =
    "You are a competitive intelligence analyst. Compare the previous and current website markdown snapshots and write EXACTLY 2 crisp sentences summarizing what changed in pricing, positioning, headline, or features.";
  const prompt = `URL: ${url}

### PREVIOUS SNAPSHOT:
${previousSnapshot.slice(0, 2500)}

### CURRENT SNAPSHOT:
${currentSnapshot.slice(0, 2500)}

Summarize the most important change in 2 concise sentences:`;

  if (availability.gemini && creds.geminiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey: creds.geminiKey });
      for (const model of getGeminiModels().slice(0, 3)) {
        try {
          const r = await Promise.race([
            ai.models.generateContent({
              model,
              contents: prompt,
              config: { systemInstruction: sys, temperature: 0.2 },
            }),
            new Promise<never>((_, rej) =>
              setTimeout(() => rej(new Error("timeout")), 10000)
            ),
          ]);
          const txt = r.text?.trim();
          if (txt) return txt;
        } catch {}
      }
    } catch {}
  }

  if (availability.anthropic) {
    try {
      const useGw = !creds.directAnthropicKey;
      const apiKey = creds.directAnthropicKey || creds.gatewayKey;
      const baseRaw = creds.directAnthropicBase || (useGw ? creds.gatewayBase : undefined);
      if (apiKey) {
        const baseURL = baseRaw ? resolveValidBaseUrl(deriveGatewayUrls(baseRaw).rootUrl) : undefined;
        const client = new Anthropic({
          apiKey,
          ...(baseURL ? { baseURL } : {}),
          timeout: 12000,
          maxRetries: 0,
        });
        for (const model of getAnthropicModels().slice(0, 2)) {
          try {
            const msg = await client.messages.create({
              model,
              max_tokens: 256,
              system: sys,
              messages: [{ role: "user", content: prompt }],
            });
            const txt = msg.content
              .filter((b): b is Anthropic.TextBlock => b.type === "text")
              .map((b) => b.text)
              .join(" ")
              .trim();
            if (txt) return txt;
          } catch {}
        }
      }
    } catch {}
  }

  if (availability.openai) {
    try {
      const useGw = !creds.directOpenAIKey;
      const apiKey = creds.directOpenAIKey || creds.gatewayKey;
      const baseRaw = creds.directOpenAIBase || (useGw ? creds.gatewayBase : undefined);
      if (apiKey) {
        const baseURL = baseRaw ? resolveValidBaseUrl(deriveGatewayUrls(baseRaw).v1Url) : undefined;
        const client = new OpenAI({
          apiKey,
          ...(baseURL ? { baseURL } : {}),
          timeout: 12000,
          maxRetries: 0,
        });
        const model = baseURL && !/api\.openai\.com/i.test(baseURL) ? "llama-3.3-70b" : getOpenAIModels()[0];
        const comp = await client.chat.completions.create({
          model,
          max_tokens: 256,
          temperature: 0.2,
          messages: [
            { role: "system", content: sys },
            { role: "user", content: prompt },
          ],
        });
        const txt = comp.choices?.[0]?.message?.content?.trim();
        if (txt) return txt;
      }
    } catch {}
  }

  return `Website copy updated on ${url} (content hash changed compared to the baseline snapshot). Review the competitor landing page for messaging or pricing adjustments.`;
}
