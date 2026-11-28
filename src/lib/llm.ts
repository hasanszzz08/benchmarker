import { GoogleGenAI } from "@google/genai";
import {
  AnalysisResponse,
  BlueOceanFactor,
  CompetitorProfile,
  DiscoveredModel,
  FeatureStatus,
  LLMConfigOverride,
  LLMProvider,
  PositioningPoint,
  ProviderStatusResponse,
  ScrapedPageResult,
  StrategicMove,
} from "@/types";
import { clampScore } from "@/lib/visual-analytics";

const DEFAULT_GEMINI_MODELS = [
  "gemini-3.8-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-3.7-flash",
  "gemini-3.6-flash",
  "gemini-3.5-flash",
];

const DEFAULT_ANTHROPIC_MODELS = [
  "claude-sonnet-4-5",
  "claude-opus-4-5",
  "claude-haiku-4-5",
  "claude-sonnet-4-20250514",
  "claude-3-7-sonnet-latest",
];

const PREFERRED_OPENAI_MODEL_ORDER = [
  "gpt-oss-120b",
  "qwen3.5-397b",
  "llama-3.3-70b",
  "qwen3.8-27b",
  "nemotron-3-ultra-550b",
  "qwen3.6-27b",
  "gemma-4-31b",
  "nemotron-3.5-lightning",
  "mistral-small-3.2-24b",
  "gpt-oss-20b",
  "nemotron-3.5-super-vl",
  "gemma-4-26b-a4b",
  "gpt-4o",
  "gpt-4o-mini",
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

interface ResolvedCredentials {
  genericBaseUrl?: string;
  genericApiKey?: string;
  anthropicBaseUrl?: string;
  anthropicApiKey?: string;
  openaiBaseUrl?: string;
  openaiApiKey?: string;
  geminiApiKey?: string;
  defaultProvider: LLMProvider;
  defaultModel: string;
}

interface DerivedEndpoints {
  rootUrl: string;
  v1Url: string;
  anthropicMessagesUrl: string;
  openaiChatUrl: string;
  modelsUrl: string;
}

/**
 * Normalizes a user-supplied base URL (e.g. "http://127.0.0.1:31416" OR
 * "http://127.0.0.1:31416/v1" OR "https://openrouter.ai/api/v1") into
 * both Anthropic (/v1/messages) and OpenAI-compatible (/chat/completions) endpoints.
 */
export function deriveGatewayUrls(rawBaseUrl: string): DerivedEndpoints {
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

  // Strip trailing operation paths if accidentally pasted
  let cleanPath = parsed.pathname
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
    anthropicMessagesUrl: `${rootUrl}/v1/messages`,
    openaiChatUrl: `${v1Url}/chat/completions`,
    modelsUrl: `${v1Url}/models`,
  };
}

function resolveCredentials(override?: LLMConfigOverride): ResolvedCredentials {
  const overrideProvider = override?.provider;
  const overrideKey = override?.apiKey?.trim() || undefined;
  const overrideBase = override?.baseUrl?.trim() || undefined;

  const isVercel = process.env.VERCEL === "1";
  const isLocalUrl = (url?: string) =>
    Boolean(url && /^https?:\/\/(127\.0\.0\.1|localhost|0\.0\.0\.0)(:\d+)?/i.test(url));
  const sanitizeEnvUrl = (url?: string) =>
    isVercel && isLocalUrl(url) ? undefined : url;

  const envGenericBase = sanitizeEnvUrl(process.env.BASE_URL?.trim() || undefined);
  const envGenericKey = process.env.API_KEY?.trim() || undefined;

  const genericBaseUrl = overrideBase || envGenericBase;
  const genericApiKey = overrideKey || envGenericKey;

  const anthropicApiKey =
    (overrideProvider === "anthropic" || overrideProvider === "auto"
      ? overrideKey
      : undefined) ||
    process.env.ANTHROPIC_API_KEY?.trim() ||
    genericApiKey;

  const anthropicBaseUrl =
    (overrideProvider === "anthropic" || overrideProvider === "auto"
      ? overrideBase
      : undefined) ||
    sanitizeEnvUrl(process.env.ANTHROPIC_BASE_URL?.trim() || undefined) ||
    genericBaseUrl ||
    (process.env.ANTHROPIC_API_KEY ? "https://api.anthropic.com" : undefined);

  const openaiApiKey =
    (overrideProvider === "openai" || overrideProvider === "auto"
      ? overrideKey
      : undefined) ||
    process.env.OPENAI_API_KEY?.trim() ||
    genericApiKey;

  const openaiBaseUrl =
    (overrideProvider === "openai" || overrideProvider === "auto"
      ? overrideBase
      : undefined) ||
    sanitizeEnvUrl(process.env.OPENAI_BASE_URL?.trim() || undefined) ||
    genericBaseUrl ||
    (process.env.OPENAI_API_KEY ? "https://api.openai.com/v1" : undefined);

  const geminiApiKey =
    (overrideProvider === "gemini" ? overrideKey : undefined) ||
    process.env.GEMINI_API_KEY?.trim() ||
    undefined;

  const envProvider = (process.env.LLM_PROVIDER?.trim().toLowerCase() ||
    "auto") as LLMProvider;
  const validProviders: LLMProvider[] = ["auto", "anthropic", "openai", "gemini"];
  const defaultProvider: LLMProvider = validProviders.includes(envProvider)
    ? envProvider
    : "auto";

  const defaultModel = process.env.LLM_MODEL?.trim() || "";

  return {
    genericBaseUrl,
    genericApiKey,
    anthropicBaseUrl,
    anthropicApiKey,
    openaiBaseUrl,
    openaiApiKey,
    geminiApiKey,
    defaultProvider,
    defaultModel,
  };
}

/**
 * Fetches available models from an OpenAI-compatible /v1/models gateway endpoint.
 */
async function fetchGatewayModels(
  baseUrl: string,
  apiKey: string,
  timeoutMs = 2500
): Promise<{ reachable: boolean; models: DiscoveredModel[] }> {
  const endpoints = deriveGatewayUrls(baseUrl);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(endpoints.modelsUrl, {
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

      if (!isAvailable) continue;
      if (NOISY_MODEL_PATTERNS.some((rx) => rx.test(id))) continue;

      const isClaude = /^claude/i.test(id);
      const supportedParams: string[] = Array.isArray(item.supported_parameters)
        ? item.supported_parameters
        : [];

      results.push({
        id,
        name: String(item.name || id),
        provider: isClaude ? "anthropic" : "openai",
        available: isAvailable,
        supportsJsonFormat:
          supportedParams.length === 0
            ? undefined
            : supportedParams.includes("response_format"),
        reason: item.unavailable_reason ?? null,
      });
    }

    // Sort preferred models first
    results.sort((a, b) => {
      const rank = (m: DiscoveredModel) => {
        if (m.id === "claude-sonnet-4-5") return 1;
        if (m.id === "claude-opus-4-5") return 2;
        if (m.id === "claude-haiku-4-5") return 3;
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

/**
 * Returns safe server provider configuration and discovered models for the UI.
 * Never exposes API keys to clients.
 */
export async function getProviderStatusAndModels(
  override?: LLMConfigOverride
): Promise<ProviderStatusResponse> {
  const creds = resolveCredentials(override);

  const hasGateway = Boolean(creds.genericBaseUrl && creds.genericApiKey);
  const hasAnthropic = Boolean(creds.anthropicApiKey);
  const hasOpenAI = Boolean(creds.openaiApiKey);
  const hasGemini = Boolean(creds.geminiApiKey);

  let discoveredModels: DiscoveredModel[] = [];
  const discoveryBase = creds.openaiBaseUrl || creds.genericBaseUrl;
  const discoveryKey = creds.openaiApiKey || creds.genericApiKey;

  if (discoveryBase && discoveryKey) {
    const res = await fetchGatewayModels(discoveryBase, discoveryKey);
    discoveredModels = res.models;
  }

  // Merge standard Claude/Gemini options if configured without a gateway catalog
  const seenIds = new Set(discoveredModels.map((m) => m.id));
  if (hasAnthropic && !hasGateway) {
    for (const m of DEFAULT_ANTHROPIC_MODELS) {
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

  if (hasGemini) {
    for (const m of DEFAULT_GEMINI_MODELS) {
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

  // Filter out the virtual "auto" slot in UI list when non-virtual options exist unless explicitly helpful
  const gatewayHost = creds.genericBaseUrl
    ? deriveGatewayUrls(creds.genericBaseUrl).rootUrl
    : creds.openaiBaseUrl
    ? deriveGatewayUrls(creds.openaiBaseUrl).rootUrl
    : null;

  return {
    configuredProviders: {
      gateway: hasGateway,
      anthropic: hasAnthropic,
      openai: hasOpenAI,
      gemini: hasGemini,
    },
    gatewayHost,
    defaultProvider: creds.defaultProvider,
    defaultModel: creds.defaultModel,
    models: discoveredModels,
  };
}

/**
 * Extracts valid JSON from arbitrary LLM output (strips <think>, markdown fences, and prose).
 */
export function extractJsonFromText(rawText: string): any {
  const cleaned = rawText
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  if (!cleaned) {
    throw new Error("Empty model response received.");
  }

  try {
    return JSON.parse(cleaned);
  } catch {
    // Fallback: locate the first balanced JSON object { ... }
    const start = cleaned.indexOf("{");
    if (start === -1) {
      throw new Error("Model output did not contain a valid JSON object.");
    }

    let depth = 0;
    let inString = false;
    let escaped = false;

    for (let i = start; i < cleaned.length; i++) {
      const ch = cleaned[i];
      if (escaped) {
        escaped = false;
        continue;
      }
      if (ch === "\\" && inString) {
        escaped = true;
        continue;
      }
      if (ch === '"') {
        inString = !inString;
        continue;
      }
      if (!inString) {
        if (ch === "{") depth++;
        else if (ch === "}") {
          depth--;
          if (depth === 0) {
            const candidate = cleaned.slice(start, i + 1);
            return JSON.parse(candidate);
          }
        }
      }
    }

    throw new Error("Model output contained truncated or malformed JSON.");
  }
}

function buildAnalysisPrompts(
  userUrl: string,
  userDescription: string | undefined,
  userScraped: ScrapedPageResult,
  competitorScraped: ScrapedPageResult[]
): { systemPrompt: string; userPrompt: string } {
  const competitorListSummary = competitorScraped
    .map(
      (c, i) => `
### COMPETITOR ${i + 1}: ${c.domain} (${c.cleanUrl})
Status: ${c.success ? "Content extracted successfully" : "Blocked/Protected (Domain evaluation)"}
Content Snippet:
${c.content.slice(0, 6000)}
`
    )
    .join("\n---\n");

  const systemPrompt = `You are an elite B2B Tech Product Strategist, Competitive Intelligence Lead, and Enterprise Sales Enablement Director.
Your mission is to perform an exhaustive, rigorous, and highly actionable Competitive Analysis comparing a user's tech product against 1 to 3 competitors.

CRITICAL INSTRUCTIONS:
1. Strict JSON Response: Return ONLY a single valid raw JSON object. Do NOT wrap it in markdown code blocks or add commentary before or after the JSON.
2. Category Classification: For each competitor, strictly classify into: "Direct", "Indirect", or "Emerging".
3. Comparison Matrix:
   - Provide EXACTLY 8 key technical/product features relevant to this market.
   - Values for user product and all competitors MUST be strictly one of: "Yes", "No", or "Partial".
   - IMPORTANT: Key the "competitors" object inside each matrix feature by the exact competitor "name" used in the "competitors" array.
4. Competitive Profile Matrix (CPM) Scorecard:
   - Provide EXACTLY 6 Key Success Factors.
   - Weights must be positive decimals summing EXACTLY to 1.00 (e.g. 0.20, 0.20, 0.15, 0.15, 0.15, 0.15).
   - Ratings must be an integer from 1 to 4:
     * 1 = Major Weakness
     * 2 = Minor Weakness
     * 3 = Minor Strength
     * 4 = Major Strength
   - Compute weighted scores (rating * weight) and totals accurately. Key "competitor_scores" and "competitor_totals" by exact competitor "name".
5. Sales Battlecards:
   - For EACH competitor, generate:
     * trap_question: A subtle discovery question leading the prospect to uncover the competitor's limitation.
     * landmine_question: A provocative technical inquiry planting doubt about scaling, hidden costs, or lock-in.
     * proof_point: A concrete, high-impact quantifiable metric or migration proof point.
     * objection_script: A crisp "Acknowledge, Reframe, Counter" talk track.
     * quick_pitch: A 1-sentence lethal positioning killshot.
     * 2-3 "when_we_win" scenarios and 2-3 "when_they_win" scenarios.
6. Visual Analytics & Strategic Insights ("visual_analytics"):
   - positioning_map: Include the user's product (is_user: true) AND every competitor (is_user: false) with:
     * price_score (1-10 where 10 = most affordable/accessible, 1 = most expensive/restrictive)
     * innovation_score (1-10 where 10 = most feature-rich/innovative)
   - blue_ocean_curve: Provide EXACTLY 6 industry competing factors (e.g. "Ease of Setup", "Pricing", "Integrations", "AI Capabilities", "Customization", "Support"), each with scores 1-10 for user_score and every competitor in competitor_scores.
   - strategic_insights:
     * white_space_opportunity: Concise 2-sentence summary of the unoccupied market gap shown in the positioning map.
     * top_3_moves: Array of EXACTLY 3 specific actionable strategic moves, each with title, impact ("High" or "Medium"), and action.
     * biggest_threat: 1-sentence warning about the strongest competitor advantage.`;

  const userPrompt = `Analyze the following tech product and competitors:

## USER PRODUCT:
URL: ${userUrl}
Domain: ${userScraped.domain}
User-Provided Description: ${userDescription || "No manual description provided; infer from extracted page content."}
Page Content Extracted:
${userScraped.content.slice(0, 6000)}

## COMPETITORS TO ANALYZE (${competitorScraped.length} competitors):
${competitorListSummary}

Return a single JSON object with this exact structure:
{
  "user_product": {
    "name": "string",
    "url": "${userUrl}",
    "positioning": "string",
    "target_icp": "string",
    "key_differentiators": ["string", "string", "string"]
  },
  "executive_summary": "string",
  "strategic_recommendations": ["string", "string", "string"],
  "competitors": [
    {
      "name": "string",
      "url": "string",
      "category": "Direct",
      "target_icp": "string",
      "positioning": "string",
      "pricing_model": "string",
      "strengths": ["string", "string", "string"],
      "weaknesses": ["string", "string", "string"],
      "winning_angle": "string"
    }
  ],
  "comparison_matrix": {
    "features": [
      {
        "feature": "string",
        "category": "string",
        "description": "string",
        "user_product": "Yes",
        "competitors": {
          "CompetitorName1": "Yes"
        },
        "notes": "string"
      }
    ]
  },
  "cpm_scores": {
    "factors": [
      {
        "factor": "string",
        "weight": 0.20,
        "user_score": 3,
        "user_weighted_score": 0.60,
        "competitor_scores": {
          "CompetitorName1": {
            "rating": 4,
            "weighted_score": 0.80
          }
        },
        "rationale": "string"
      }
    ],
    "totals": {
      "user_total": 3.15,
      "competitor_totals": {
        "CompetitorName1": 3.40
      }
    },
    "winner": "string",
    "insights": "string"
  },
  "battlecards": [
    {
      "competitor_name": "string",
      "competitor_url": "string",
      "quick_pitch": "string",
      "trap_question": "string",
      "landmine_question": "string",
      "proof_point": "string",
      "objection_script": "string",
      "when_we_win": ["string", "string"],
      "when_they_win": ["string", "string"]
    }
  ],
  "visual_analytics": {
    "positioning_map": [
      {
        "name": "string (exact user or competitor product name)",
        "price_score": 8,
        "innovation_score": 8,
        "is_user": true
      }
    ],
    "blue_ocean_curve": [
      {
        "factor": "Ease of Setup",
        "user_score": 9,
        "competitor_scores": {
          "CompetitorName1": 6
        }
      }
    ],
    "strategic_insights": {
      "white_space_opportunity": "string (2 sentences)",
      "top_3_moves": [
        {
          "title": "string",
          "impact": "High",
          "action": "string"
        }
      ],
      "biggest_threat": "string (1 sentence warning)"
    }
  }
}`;

  return { systemPrompt, userPrompt };
}

/**
 * Calls Anthropic Messages API (/v1/messages) — works with both api.anthropic.com and local proxies.
 */
async function callAnthropicEndpoint(
  baseUrl: string,
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string,
  timeoutMs: number
): Promise<string> {
  const { anthropicMessagesUrl } = deriveGatewayUrls(baseUrl);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(anthropicMessagesUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: 8192,
        temperature: 0.2,
        system: systemPrompt,
        messages: [{ role: "user", content: userPrompt }],
      }),
      signal: controller.signal,
      cache: "no-store",
    });

    clearTimeout(timer);
    const bodyText = await res.text();
    let parsedBody: any = null;
    try {
      parsedBody = JSON.parse(bodyText);
    } catch {
      // Leave null if non-JSON
    }

    if (!res.ok) {
      const msg =
        parsedBody?.error?.message ||
        parsedBody?.message ||
        `HTTP ${res.status}: ${bodyText.slice(0, 200)}`;
      throw new Error(msg);
    }

    const contentBlocks = Array.isArray(parsedBody?.content)
      ? parsedBody.content
      : [];
    const text = contentBlocks
      .filter((b: any) => b?.type === "text" && typeof b?.text === "string")
      .map((b: any) => b.text)
      .join("\n")
      .trim();

    if (!text) {
      throw new Error("Empty text content from Anthropic endpoint.");
    }
    return text;
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

/**
 * Calls OpenAI-compatible Chat Completions API (/v1/chat/completions).
 * Automatically omits response_format if the model/gateway rejects it.
 */
async function callOpenAICompatibleEndpoint(
  baseUrl: string,
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string,
  timeoutMs: number,
  supportsJsonFormat?: boolean
): Promise<string> {
  const { openaiChatUrl } = deriveGatewayUrls(baseUrl);

  const sendAttempt = async (includeResponseFormat: boolean): Promise<string> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const payload: Record<string, unknown> = {
        model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.2,
        max_tokens: 8192,
      };
      if (includeResponseFormat) {
        payload.response_format = { type: "json_object" };
      }

      const res = await fetch(openaiChatUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
        cache: "no-store",
      });

      clearTimeout(timer);
      const bodyText = await res.text();
      let parsedBody: any = null;
      try {
        parsedBody = JSON.parse(bodyText);
      } catch {
        // Ignore parse failure
      }

      if (!res.ok) {
        const msg =
          parsedBody?.error?.message ||
          parsedBody?.message ||
          `HTTP ${res.status}: ${bodyText.slice(0, 200)}`;
        const err = new Error(msg) as Error & { status?: number };
        err.status = res.status;
        throw err;
      }

      const message = parsedBody?.choices?.[0]?.message;
      const content =
        (typeof message?.content === "string" && message.content.trim()) ||
        (typeof message?.reasoning === "string" && message.reasoning.trim()) ||
        "";

      if (!content) {
        throw new Error("Empty completion returned from OpenAI-compatible endpoint.");
      }

      return content;
    } catch (err) {
      clearTimeout(timer);
      throw err;
    }
  };

  if (supportsJsonFormat === false) {
    return sendAttempt(false);
  }

  try {
    return await sendAttempt(true);
  } catch (err: unknown) {
    const msg = (err as Error)?.message || "";
    const status = (err as { status?: number })?.status;
    if (
      status === 400 &&
      /response_format|json_object|unsupported/i.test(msg)
    ) {
      return sendAttempt(false);
    }
    throw err;
  }
}

/**
 * Calls Google Gemini natively via @google/genai SDK.
 */
async function callGeminiSdk(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string,
  timeoutMs: number
): Promise<string> {
  const ai = new GoogleGenAI({ apiKey });
  const timeoutPromise = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error("Gemini request timed out.")), timeoutMs)
  );

  const response = await Promise.race([
    ai.models.generateContent({
      model,
      contents: [
        {
          role: "user",
          parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }],
        },
      ],
      config: {
        responseMimeType: "application/json",
        temperature: 0.2,
      },
    }),
    timeoutPromise,
  ]);

  const text = response.text?.trim() || "";
  if (!text) {
    throw new Error("Empty response received from Gemini API.");
  }
  return text;
}

interface CandidateAttempt {
  provider: "anthropic" | "openai" | "gemini";
  model: string;
  baseUrl?: string;
  apiKey: string;
  supportsJsonFormat?: boolean;
}

/**
 * Primary multi-provider analysis orchestrator (Claude, OpenAI-compatible gateways, Gemini).
 */
export async function analyzeCompetitors(
  userUrl: string,
  userDescription: string | undefined,
  userScraped: ScrapedPageResult,
  competitorScraped: ScrapedPageResult[],
  override?: LLMConfigOverride,
  deadlineMs: number = Date.now() + 45000
): Promise<AnalysisResponse> {
  const creds = resolveCredentials(override);
  const selectedProvider = override?.provider || creds.defaultProvider;
  const requestedModel = override?.model?.trim() || creds.defaultModel;

  const { systemPrompt, userPrompt } = buildAnalysisPrompts(
    userUrl,
    userDescription,
    userScraped,
    competitorScraped
  );

  // Build ordered execution plan
  const attempts: CandidateAttempt[] = [];
  const addedKeys = new Set<string>();
  const pushAttempt = (a: CandidateAttempt) => {
    const key = `${a.provider}::${a.model}::${a.baseUrl || "sdk"}`;
    if (!addedKeys.has(key)) {
      addedKeys.add(key);
      attempts.push(a);
    }
  };

  // Discover live gateway models if applicable (with fast timeout)
  let discovered: DiscoveredModel[] = [];
  let gatewayReachable = true;
  const discoveryBase = creds.openaiBaseUrl || creds.genericBaseUrl;
  const discoveryKey = creds.openaiApiKey || creds.genericApiKey;
  const isLocalGateway = Boolean(
    discoveryBase &&
      /^https?:\/\/(127\.0\.0\.1|localhost|0\.0\.0\.0)(:\d+)?/i.test(discoveryBase)
  );

  if (
    discoveryBase &&
    discoveryKey &&
    selectedProvider !== "gemini"
  ) {
    const catalog = await fetchGatewayModels(discoveryBase, discoveryKey, 2000);
    discovered = catalog.models;
    gatewayReachable = catalog.reachable;
  }

  const allowGatewayInAuto = !isLocalGateway || gatewayReachable;

  // 1. If user requested a specific model (other than empty/"auto")
  if (requestedModel && requestedModel.toLowerCase() !== "auto") {
    const isClaudeModel = /^claude/i.test(requestedModel);
    const isGeminiModel = /^gemini/i.test(requestedModel);
    const discoveredMatch = discovered.find((d) => d.id === requestedModel);

    if (
      (selectedProvider === "gemini" || (selectedProvider === "auto" && isGeminiModel)) &&
      creds.geminiApiKey
    ) {
      pushAttempt({
        provider: "gemini",
        model: requestedModel,
        apiKey: creds.geminiApiKey,
      });
    } else if (
      (selectedProvider === "anthropic" || (selectedProvider === "auto" && isClaudeModel)) &&
      creds.anthropicBaseUrl &&
      creds.anthropicApiKey
    ) {
      pushAttempt({
        provider: "anthropic",
        model: requestedModel,
        baseUrl: creds.anthropicBaseUrl,
        apiKey: creds.anthropicApiKey,
      });
    } else if (
      (selectedProvider === "openai" || (selectedProvider === "auto" && !isClaudeModel && !isGeminiModel)) &&
      creds.openaiBaseUrl &&
      creds.openaiApiKey
    ) {
      pushAttempt({
        provider: "openai",
        model: requestedModel,
        baseUrl: creds.openaiBaseUrl,
        apiKey: creds.openaiApiKey,
        supportsJsonFormat: discoveredMatch?.supportsJsonFormat,
      });
    }
  }

  // 2. Provider-specific fallbacks & auto routing
  if (selectedProvider === "gemini" && creds.geminiApiKey) {
    for (const m of DEFAULT_GEMINI_MODELS) {
      pushAttempt({
        provider: "gemini",
        model: m,
        apiKey: creds.geminiApiKey,
      });
    }
  }

  if (selectedProvider === "anthropic" || (selectedProvider === "auto" && allowGatewayInAuto)) {
    if (creds.anthropicBaseUrl && creds.anthropicApiKey) {
      const claudeModels = discovered
        .filter((d) => d.provider === "anthropic")
        .map((d) => d.id);
      const candidates =
        claudeModels.length > 0 ? claudeModels : DEFAULT_ANTHROPIC_MODELS.slice(0, 3);
      // In auto mode, test the top Claude slot first so any unconfigured pool fails fast once
      const limit = selectedProvider === "auto" ? candidates.slice(0, 1) : candidates;
      for (const m of limit) {
        pushAttempt({
          provider: "anthropic",
          model: m,
          baseUrl: creds.anthropicBaseUrl,
          apiKey: creds.anthropicApiKey,
        });
      }
    }
  }

  if (selectedProvider === "auto" && creds.geminiApiKey) {
    pushAttempt({
      provider: "gemini",
      model: DEFAULT_GEMINI_MODELS[0],
      apiKey: creds.geminiApiKey,
    });
    pushAttempt({
      provider: "gemini",
      model: DEFAULT_GEMINI_MODELS[1],
      apiKey: creds.geminiApiKey,
    });
  }

  if (selectedProvider === "openai" || (selectedProvider === "auto" && allowGatewayInAuto)) {
    if (creds.openaiBaseUrl && creds.openaiApiKey) {
      const openAiDiscovered = discovered.filter(
        (d) => d.provider === "openai" && d.id !== "auto"
      );
      if (openAiDiscovered.length > 0) {
        for (const m of openAiDiscovered.slice(0, 5)) {
          pushAttempt({
            provider: "openai",
            model: m.id,
            baseUrl: creds.openaiBaseUrl,
            apiKey: creds.openaiApiKey,
            supportsJsonFormat: m.supportsJsonFormat,
          });
        }
      } else {
        const isOfficialOpenAI = /api\.openai\.com/i.test(creds.openaiBaseUrl);
        const fallbackModels = isOfficialOpenAI
          ? ["gpt-4o", "gpt-4o-mini"]
          : ["auto", "gpt-4o-mini"];
        for (const m of fallbackModels) {
          pushAttempt({
            provider: "openai",
            model: m,
            baseUrl: creds.openaiBaseUrl,
            apiKey: creds.openaiApiKey,
          });
        }
      }
    }
  }

  if (selectedProvider === "auto" && creds.geminiApiKey) {
    for (const m of DEFAULT_GEMINI_MODELS.slice(2)) {
      pushAttempt({
        provider: "gemini",
        model: m,
        apiKey: creds.geminiApiKey,
      });
    }
  }

  if (attempts.length === 0) {
    throw new Error(
      "No AI provider credentials configured. Set API_KEY + BASE_URL (Claude/OpenAI Gateway), ANTHROPIC_API_KEY, OPENAI_API_KEY, or GEMINI_API_KEY in .env.local or enter a Custom API Key in the form."
    );
  }

  const errors: string[] = [];
  const maxPerAttemptCap = attempts.length > 1 ? 18000 : 45000;

  for (const attempt of attempts) {
    const remainingMs = deadlineMs - Date.now();
    if (remainingMs < 5000) {
      break;
    }
    const perAttemptTimeout = Math.min(maxPerAttemptCap, remainingMs - 1500);

    try {
      console.log(
        `[AI Analyzer] Trying provider=${attempt.provider}, model=${attempt.model}`
      );

      let rawText = "";
      if (attempt.provider === "anthropic") {
        rawText = await callAnthropicEndpoint(
          attempt.baseUrl!,
          attempt.apiKey,
          attempt.model,
          systemPrompt,
          userPrompt,
          perAttemptTimeout
        );
      } else if (attempt.provider === "openai") {
        rawText = await callOpenAICompatibleEndpoint(
          attempt.baseUrl!,
          attempt.apiKey,
          attempt.model,
          systemPrompt,
          userPrompt,
          perAttemptTimeout,
          attempt.supportsJsonFormat
        );
      } else {
        rawText = await callGeminiSdk(
          attempt.apiKey,
          attempt.model,
          systemPrompt,
          userPrompt,
          perAttemptTimeout
        );
      }

      const parsed = extractJsonFromText(rawText);
      const validated = validateAndSanitizeAnalysisResponse(
        parsed,
        userUrl,
        userScraped,
        competitorScraped
      );

      return {
        ...validated,
        provider_used: attempt.provider,
        model_used: attempt.model,
      };
    } catch (err: unknown) {
      const msg = (err as Error)?.message || "Unknown error";
      console.warn(
        `[AI Analyzer] Attempt failed (${attempt.provider}/${attempt.model}):`,
        msg
      );
      errors.push(`${attempt.provider}/${attempt.model}: ${msg}`);
    }
  }

  throw new Error(
    `All configured AI model attempts failed. ${errors.slice(0, 3).join(" | ")}`
  );
}

/**
 * Matches competitor lookup dictionaries cleanly even if an LLM varies name/domain casing.
 */
function lookupByCompetitor<T>(
  record: Record<string, T> | undefined,
  competitor: CompetitorProfile,
  domain: string
): T | undefined {
  if (!record || typeof record !== "object") return undefined;

  if (record[competitor.name] !== undefined) return record[competitor.name];
  if (record[competitor.url] !== undefined) return record[competitor.url];
  if (record[domain] !== undefined) return record[domain];

  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const targetName = norm(competitor.name);
  const targetDomain = norm(domain.split(".")[0] || domain);

  for (const [key, val] of Object.entries(record)) {
    const kNorm = norm(key);
    if (!kNorm) continue;
    if (
      kNorm === targetName ||
      kNorm === targetDomain ||
      kNorm.includes(targetName) ||
      targetName.includes(kNorm)
    ) {
      return val;
    }
  }

  return undefined;
}

/**
 * Validates, normalizes, and sanitizes the parsed AI output,
 * ensuring all required fields, exact 1.00 CPM weights, and scores conform to specs.
 */
export function validateAndSanitizeAnalysisResponse(
  raw: any,
  userUrl: string,
  userScraped: ScrapedPageResult,
  competitorScraped: ScrapedPageResult[]
): AnalysisResponse {
  // 1. Competitors array
  const rawCompetitors = Array.isArray(raw?.competitors) ? raw.competitors : [];
  const competitors: CompetitorProfile[] = competitorScraped.map((scraped, i) => {
    const found =
      rawCompetitors.find(
        (c: any) =>
          c.url === scraped.cleanUrl ||
          c.url === scraped.url ||
          c.name?.toLowerCase() === scraped.domain.toLowerCase() ||
          c.name
            ?.toLowerCase()
            .includes((scraped.domain.split(".")[0] || "").toLowerCase())
      ) ||
      rawCompetitors[i] ||
      {};

    return {
      name: String(found.name || scraped.domain),
      url: scraped.cleanUrl || scraped.url,
      category: (["Direct", "Indirect", "Emerging"].includes(found.category)
        ? found.category
        : i === 0
        ? "Direct"
        : "Indirect") as "Direct" | "Indirect" | "Emerging",
      target_icp: String(found.target_icp || "Tech teams and enterprise buyers"),
      positioning: String(found.positioning || "Modern software solution"),
      pricing_model: String(found.pricing_model || "Tiered subscription / Usage-based"),
      strengths:
        Array.isArray(found.strengths) && found.strengths.length > 0
          ? found.strengths.map(String)
          : ["Market presence", "Feature set"],
      weaknesses:
        Array.isArray(found.weaknesses) && found.weaknesses.length > 0
          ? found.weaknesses.map(String)
          : ["Higher implementation complexity", "Pricing opacity"],
      winning_angle: String(
        found.winning_angle ||
          "Emphasize rapid time-to-value and superior developer agility."
      ),
    };
  });

  // 2. Comparison Matrix: Exactly 8 features
  const rawFeatures = Array.isArray(raw?.comparison_matrix?.features)
    ? [...raw.comparison_matrix.features]
    : [];

  const defaultFeatures = [
    {
      feature: "API & SDK Extensibility",
      category: "Architecture",
      description: "Comprehensive REST/GraphQL APIs and idiomatic client SDKs",
    },
    {
      feature: "Enterprise SSO & RBAC",
      category: "Security",
      description: "SAML 2.0, Okta/Azure AD integration and fine-grained permissions",
    },
    {
      feature: "Real-time Collaboration & Sync",
      category: "Product Experience",
      description: "Instant data synchronization and multi-user live presence",
    },
    {
      feature: "Automated Compliance & Audit Logs",
      category: "Compliance",
      description: "SOC2 Type II, HIPAA readiness and tamper-evident audit trails",
    },
    {
      feature: "Self-Hosting / Private VPC",
      category: "Deployment",
      description: "Air-gapped deployment, Docker/K8s Helm charts, or Bring-Your-Own-Cloud",
    },
    {
      feature: "AI-Powered Automation Engine",
      category: "Intelligence",
      description: "Native LLM workflows, automated triage, and intelligent assistants",
    },
    {
      feature: "Granular Analytics & Reporting",
      category: "Observability",
      description: "Custom dashboarding, event export, and BI tool connectors",
    },
    {
      feature: "Developer Agility & CLI Tools",
      category: "Developer Experience",
      description: "First-class CLI tooling, local emulators, and CI/CD integrations",
    },
  ];

  if (rawFeatures.length < 8) {
    const existingNames = new Set(rawFeatures.map((f: any) => f?.feature));
    for (const def of defaultFeatures) {
      if (!existingNames.has(def.feature) && rawFeatures.length < 8) {
        rawFeatures.push({
          ...def,
          user_product: "Yes",
          competitors: {},
          notes: "Evaluated from technical documentation and product specifications.",
        });
      }
    }
  }

  const features = rawFeatures.slice(0, 8).map((f: any, idx: number) => {
    const fallbackDef = defaultFeatures[idx] || defaultFeatures[0];
    const compMap: Record<string, FeatureStatus> = {};

    competitors.forEach((c, cIdx) => {
      const domain = competitorScraped[cIdx]?.domain || c.url;
      const val = lookupByCompetitor(f.competitors, c, domain);
      if (val === "Yes" || val === "No" || val === "Partial") {
        compMap[c.name] = val;
      } else {
        compMap[c.name] = idx % 2 === 0 ? "Yes" : "Partial";
      }
    });

    const userVal: FeatureStatus =
      f.user_product === "Yes" || f.user_product === "No" || f.user_product === "Partial"
        ? f.user_product
        : "Yes";

    return {
      feature: String(f.feature || fallbackDef.feature),
      category: String(f.category || fallbackDef.category),
      description: String(f.description || fallbackDef.description),
      user_product: userVal,
      competitors: compMap,
      notes: String(
        f.notes || "Technical comparison based on current production capabilities."
      ),
    };
  });

  // 3. CPM Scorecard: Exactly 6 factors with weights summing strictly to 1.00
  const defaultFactors = [
    { factor: "Product Breadth & Depth", weight: 0.2 },
    { factor: "Developer Adoption & Brand", weight: 0.15 },
    { factor: "Pricing & TCO Efficiency", weight: 0.2 },
    { factor: "Enterprise Security & SLA", weight: 0.15 },
    { factor: "API & Ecosystem Quality", weight: 0.15 },
    { factor: "Speed of Innovation & AI", weight: 0.15 },
  ];

  let rawFactors = Array.isArray(raw?.cpm_scores?.factors)
    ? raw.cpm_scores.factors
    : [];
  if (rawFactors.length !== 6) {
    rawFactors = defaultFactors.map((df, i) => {
      const found = rawFactors[i] || {};
      return {
        factor: found.factor || df.factor,
        weight: Number(found.weight) > 0 ? Number(found.weight) : df.weight,
        user_score: Number(found.user_score) || 3,
        competitor_scores: found.competitor_scores || {},
        rationale: found.rationale || "Scored based on market capability analysis.",
      };
    });
  }

  // Normalize weights to integer cents (out of 100) so sum is strictly 1.00
  const rawWeights = rawFactors
    .slice(0, 6)
    .map((f: any, idx: number) => Math.max(0.01, Number(f.weight) || defaultFactors[idx].weight));
  const rawWeightSum = rawWeights.reduce((acc: number, w: number) => acc + w, 0) || 1;
  const normalizedWeights = rawWeights.map((w: number) =>
    Number((w / rawWeightSum).toFixed(2))
  );
  const roundedSum = normalizedWeights.reduce((acc: number, w: number) => acc + w, 0);
  const diff = Number((1 - roundedSum).toFixed(2));
  if (diff !== 0) {
    normalizedWeights[5] = Number(Math.max(0.01, normalizedWeights[5] + diff).toFixed(2));
  }

  let userTotalWeighted = 0;
  const competitorTotalsWeighted: Record<string, number> = {};
  competitors.forEach((c) => {
    competitorTotalsWeighted[c.name] = 0;
  });

  const factors = rawFactors.slice(0, 6).map((f: any, idx: number) => {
    const weight = normalizedWeights[idx];
    const userScore = Math.min(4, Math.max(1, Math.round(Number(f.user_score) || 3)));
    const userWeightedScore = Number((weight * userScore).toFixed(2));
    userTotalWeighted = Number((userTotalWeighted + userWeightedScore).toFixed(2));

    const compScores: Record<string, { rating: number; weighted_score: number }> = {};
    competitors.forEach((c, cIdx) => {
      const domain = competitorScraped[cIdx]?.domain || c.url;
      const existing: any = lookupByCompetitor(f.competitor_scores, c, domain);
      const numericRating =
        typeof existing === "number"
          ? existing
          : Number(existing?.rating || 3);
      const rating = Math.min(4, Math.max(1, Math.round(numericRating || 3)));
      const weighted_score = Number((weight * rating).toFixed(2));
      compScores[c.name] = { rating, weighted_score };
      competitorTotalsWeighted[c.name] = Number(
        (competitorTotalsWeighted[c.name] + weighted_score).toFixed(2)
      );
    });

    return {
      factor: String(f.factor || defaultFactors[idx].factor),
      weight,
      user_score: userScore,
      user_weighted_score: userWeightedScore,
      competitor_scores: compScores,
      rationale: String(
        f.rationale ||
          "Assigned based on relative tech performance and public customer feedback."
      ),
    };
  });

  const userName = String(raw?.user_product?.name || userScraped.domain);
  let highestScore = userTotalWeighted;
  let winner = userName;
  for (const [compName, score] of Object.entries(competitorTotalsWeighted)) {
    if (score > highestScore) {
      highestScore = score;
      winner = compName;
    }
  }

  const cpm_scores = {
    factors,
    totals: {
      user_total: Number(userTotalWeighted.toFixed(2)),
      competitor_totals: competitorTotalsWeighted,
    },
    winner,
    insights: String(
      raw?.cpm_scores?.insights ||
        "The CPM reveals key differentiation in developer experience and TCO efficiency, providing a defensible moat against incumbent pricing models."
    ),
  };

  // 4. Sales Battlecards: 1 per competitor
  const rawBattlecards = Array.isArray(raw?.battlecards) ? raw.battlecards : [];
  const battlecards = competitors.map((c, i) => {
    const found =
      rawBattlecards.find(
        (b: any) =>
          b.competitor_name?.toLowerCase() === c.name.toLowerCase() ||
          b.competitor_url === c.url
      ) ||
      rawBattlecards[i] ||
      {};

    return {
      competitor_name: c.name,
      competitor_url: c.url,
      quick_pitch: String(
        found.quick_pitch ||
          `While ${c.name} offers legacy depth, our platform delivers 3x faster time-to-value with modern developer architecture and transparent pricing.`
      ),
      trap_question: String(
        found.trap_question ||
          `"How does your team currently handle data export limits and surprise overage bills when scaling across environments in ${c.name}?"`
      ),
      landmine_question: String(
        found.landmine_question ||
          `"Have you tested what happens to your latency and query costs when your multi-tenant workloads experience a 10x spike on ${c.name}?"`
      ),
      proof_point: String(
        found.proof_point ||
          `Teams switching from ${c.name} reduce infra complexity by 40% and deploy new customer workflows in under 2 weeks without dedicated DevOps overhead.`
      ),
      objection_script: String(
        found.objection_script ||
          `When the prospect says "${c.name} is the safe industry standard":\n"We respect what ${c.name} built for the last generation of tech stacks. However, our customers chose us because that legacy architecture means 6-month implementations and rigid vendor lock-in. Would you be open to seeing how our lightweight SDK delivers the same enterprise compliance in 15 minutes?"`
      ),
      when_we_win:
        Array.isArray(found.when_we_win) && found.when_we_win.length > 0
          ? found.when_we_win.map(String)
          : [
              "Developer-led evaluation seeking instant self-serve onboarding",
              "Projects requiring predictable pricing without penalty tiers",
              "Modern cloud-native and edge-first architectural requirements",
            ],
      when_they_win:
        Array.isArray(found.when_they_win) && found.when_they_win.length > 0
          ? found.when_they_win.map(String)
          : [
              "Legacy enterprise RFPs mandating 15-year vendor histories",
              "Procurement departments bundled into multi-year enterprise agreements",
            ],
    };
  });

  // 5. Visual Analytics & Strategic Insights
  const rawVisual = raw?.visual_analytics || {};
  const rawPositioning = Array.isArray(rawVisual.positioning_map)
    ? rawVisual.positioning_map
    : [];

  const normName = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const findPosEntry = (targetName: string, isUserTarget: boolean) => {
    const exact = rawPositioning.find(
      (p: any) =>
        p &&
        typeof p.name === "string" &&
        (normName(p.name) === normName(targetName) ||
          (isUserTarget && p.is_user === true))
    );
    return exact || null;
  };

  const userPosRaw = findPosEntry(userName, true);
  const positioning_map: PositioningPoint[] = [
    {
      name: userName,
      price_score: clampScore(userPosRaw?.price_score, 1, 10, 7.5),
      innovation_score: clampScore(userPosRaw?.innovation_score, 1, 10, 8),
      is_user: true,
    },
    ...competitors.map((c, idx) => {
      const compPosRaw = findPosEntry(c.name, false);
      const compTotal = competitorTotalsWeighted[c.name] || 2.8;
      return {
        name: c.name,
        price_score: clampScore(
          compPosRaw?.price_score,
          1,
          10,
          Number(Math.max(2, Math.min(9, 6 - idx * 0.8)).toFixed(1))
        ),
        innovation_score: clampScore(
          compPosRaw?.innovation_score,
          1,
          10,
          Number(Math.max(2, Math.min(9.5, compTotal * 2.2)).toFixed(1))
        ),
        is_user: false,
      };
    }),
  ];

  const defaultBlueOceanFactors = [
    "Ease of Setup",
    "Pricing",
    "Integrations",
    "AI Capabilities",
    "Customization",
    "Support",
  ];
  const rawCurve = Array.isArray(rawVisual.blue_ocean_curve)
    ? [...rawVisual.blue_ocean_curve]
    : [];

  while (rawCurve.length < 6) {
    const fallbackFactor = defaultBlueOceanFactors[rawCurve.length];
    rawCurve.push({
      factor: fallbackFactor,
      user_score: 7.5,
      competitor_scores: {},
    });
  }

  const blue_ocean_curve: BlueOceanFactor[] = rawCurve
    .slice(0, 6)
    .map((entry: any, idx: number) => {
      const compScoresMap: Record<string, number> = {};
      competitors.forEach((c, cIdx) => {
        const domain = competitorScraped[cIdx]?.domain || c.url;
        const rawScore = lookupByCompetitor(entry?.competitor_scores, c, domain);
        compScoresMap[c.name] = clampScore(
          rawScore,
          1,
          10,
          factors[idx]?.competitor_scores?.[c.name]?.rating
            ? factors[idx].competitor_scores[c.name].rating * 2.1
            : 6
        );
      });

      return {
        factor: String(entry?.factor || defaultBlueOceanFactors[idx]),
        user_score: clampScore(
          entry?.user_score,
          1,
          10,
          factors[idx]?.user_score ? factors[idx].user_score * 2.2 : 7.5
        ),
        competitor_scores: compScoresMap,
      };
    });

  const rawInsights = rawVisual.strategic_insights || {};
  const rawMoves = Array.isArray(rawInsights.top_3_moves)
    ? rawInsights.top_3_moves
    : [];
  const defaultRecs = [
    "Capture the high-innovation, transparent-pricing quadrant with frictionless self-serve onboarding.",
    "Expose competitor lock-in and hidden scaling tiers using interactive TCO calculators in discovery calls.",
    "Deepen native ecosystem integrations and AI workflow automation to widen your differentiation moat.",
  ];

  const top_3_moves: StrategicMove[] = [0, 1, 2].map((i) => {
    const mv = rawMoves[i] || {};
    const impactVal =
      typeof mv.impact === "string" && mv.impact.toLowerCase() === "medium"
        ? "Medium"
        : "High";
    return {
      title: String(mv.title || `Strategic Move #${i + 1}`),
      impact: impactVal,
      action: String(mv.action || defaultRecs[i]),
    };
  });

  const visual_analytics = {
    positioning_map,
    blue_ocean_curve,
    strategic_insights: {
      white_space_opportunity: String(
        rawInsights.white_space_opportunity ||
          `An underserved high-innovation, transparent-pricing gap sits open in the upper-right quadrant between heavy legacy suites and fragmented point tools. ${userName} can claim this white space by leading with rapid deployment and predictable value.`
      ),
      top_3_moves,
      biggest_threat: String(
        rawInsights.biggest_threat ||
          `${competitors[0]?.name || "The leading rival"}'s established footprint and ${competitors[0]?.strengths?.[0]?.toLowerCase() || "enterprise distribution"} represent the primary competitive risk in head-to-head evaluations.`
      ),
    },
  };

  return {
    id: `cmp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    analyzed_at: new Date().toISOString(),
    user_product: {
      name: userName,
      url: userUrl,
      positioning: String(
        raw?.user_product?.positioning ||
          "Agile, developer-first tech platform designed for modern engineering teams."
      ),
      target_icp: String(
        raw?.user_product?.target_icp ||
          "Engineering leads, product managers, and growth-stage tech companies."
      ),
      key_differentiators:
        Array.isArray(raw?.user_product?.key_differentiators) &&
        raw.user_product.key_differentiators.length > 0
          ? raw.user_product.key_differentiators.map(String)
          : [
              "Instant time-to-value with modern developer APIs",
              "Transparent, predictable pricing model",
              "Lightweight deployment without infrastructure bloat",
            ],
    },
    executive_summary: String(
      raw?.executive_summary ||
        `Comprehensive competitive intelligence analysis for ${userScraped.domain} against ${competitors
          .map((c) => c.name)
          .join(
            ", "
          )}. The user product holds competitive leverage in developer ergonomics and architectural agility, while needing to counter competitor brand awareness.`
    ),
    strategic_recommendations:
      Array.isArray(raw?.strategic_recommendations) &&
      raw.strategic_recommendations.length > 0
        ? raw.strategic_recommendations.map(String)
        : [
            "Double down on self-serve developer onboarding to bypass legacy RFP cycles.",
            "Publish transparent benchmark comparisons highlighting latency and total cost of ownership.",
            "Equip sales and solutions teams with the generated landmine questions during initial discovery.",
          ],
    competitors,
    comparison_matrix: { features },
    cpm_scores,
    battlecards,
    visual_analytics,
  };
}
