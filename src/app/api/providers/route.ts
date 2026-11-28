import { NextRequest, NextResponse } from "next/server";
import { getConfiguredProviders } from "@/lib/ai/providers";
import { LLMConfigOverride } from "@/types";

export const dynamic = "force-dynamic";

/**
 * Lightweight GET /api/providers endpoint returning boolean availability per provider.
 * Never exposes API key values to the browser.
 */
export async function GET() {
  try {
    const availability = await getConfiguredProviders();
    return NextResponse.json(availability, { status: 200 });
  } catch {
    return NextResponse.json(
      { gemini: false, anthropic: false, openai: false, anyConfigured: false },
      { status: 200 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as LLMConfigOverride;
    const availability = await getConfiguredProviders(body);
    return NextResponse.json(availability, { status: 200 });
  } catch {
    return NextResponse.json(
      { gemini: false, anthropic: false, openai: false, anyConfigured: false },
      { status: 400 }
    );
  }
}
