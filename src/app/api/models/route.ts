import { NextRequest, NextResponse } from "next/server";
import { getProviderStatusAndModels } from "@/lib/ai/providers";
import { LLMConfigOverride } from "@/types";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const NO_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  Pragma: "no-cache",
};

export async function GET() {
  try {
    const status = await getProviderStatusAndModels();
    return NextResponse.json(status, { status: 200, headers: NO_CACHE_HEADERS });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to load AI provider status.";
    return NextResponse.json(
      { error: message },
      { status: 500, headers: NO_CACHE_HEADERS }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as LLMConfigOverride;
    const status = await getProviderStatusAndModels(body);
    return NextResponse.json(status, { status: 200, headers: NO_CACHE_HEADERS });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to inspect custom endpoint.";
    return NextResponse.json(
      { error: message },
      { status: 400, headers: NO_CACHE_HEADERS }
    );
  }
}
