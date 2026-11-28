import { NextRequest, NextResponse } from "next/server";
import { getConfiguredProviders } from "@/lib/ai/providers";
import { LLMConfigOverride } from "@/types";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const NO_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  Pragma: "no-cache",
};

/**
 * Lightweight GET /api/providers endpoint returning runtime boolean availability per provider.
 * Always reads live process.env values on each request and never exposes API keys.
 */
export async function GET() {
  try {
    const directGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
    const directAnthropic = Boolean(process.env.ANTHROPIC_API_KEY?.trim());
    const directOpenAI = Boolean(process.env.OPENAI_API_KEY?.trim());

    const resolved = await getConfiguredProviders();
    const gemini = directGemini || resolved.gemini;
    const anthropic = directAnthropic || resolved.anthropic;
    const openai = directOpenAI || resolved.openai;

    return NextResponse.json(
      {
        gemini,
        anthropic,
        openai,
        anyConfigured: gemini || anthropic || openai,
      },
      { status: 200, headers: NO_CACHE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { gemini: false, anthropic: false, openai: false, anyConfigured: false },
      { status: 200, headers: NO_CACHE_HEADERS }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as LLMConfigOverride;
    const availability = await getConfiguredProviders(body);
    return NextResponse.json(availability, {
      status: 200,
      headers: NO_CACHE_HEADERS,
    });
  } catch {
    return NextResponse.json(
      { gemini: false, anthropic: false, openai: false, anyConfigured: false },
      { status: 400, headers: NO_CACHE_HEADERS }
    );
  }
}
