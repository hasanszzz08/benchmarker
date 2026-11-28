import { ScrapedPageResult } from "@/types";

const MAX_SCRAPED_CHARS = 5000;
const JINA_TIMEOUT_MS = 8000;

/**
 * Normalizes input URL strings ensuring a valid protocol.
 */
export function normalizeUrl(input: string): string {
  let trimmed = input.trim();
  if (!trimmed) return "";
  if (!/^https?:\/\//i.test(trimmed)) {
    trimmed = `https://${trimmed}`;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.href;
  } catch {
    return trimmed;
  }
}

/**
 * Extracts a friendly domain name from a URL string.
 */
export function extractDomain(inputUrl: string): string {
  try {
    const url = new URL(normalizeUrl(inputUrl));
    return url.hostname.replace(/^www\./, "");
  } catch {
    return inputUrl.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];
  }
}

/**
 * Strips excessive whitespace and truncates scraped content to maxChars (keeping hero, features & pricing).
 */
function cleanAndTruncateContent(raw: string, maxChars: number = MAX_SCRAPED_CHARS): string {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, maxChars);
}

/**
 * Scrapes a single URL via Jina Reader (8s AbortSignal timeout, 5,000 char cap) with HTML fallback.
 */
export async function scrapeUrl(
  rawUrl: string,
  timeoutMs: number = JINA_TIMEOUT_MS
): Promise<ScrapedPageResult> {
  const cleanUrl = normalizeUrl(rawUrl);
  const domain = extractDomain(cleanUrl);

  if (!cleanUrl) {
    return {
      url: rawUrl,
      cleanUrl: "",
      domain: "unknown",
      content: "Invalid or empty URL provided.",
      success: false,
      error: "Empty URL",
    };
  }

  // 1. Try Jina Reader with AbortSignal.timeout(8000)
  const jinaEndpoint = `https://r.jina.ai/${cleanUrl}`;
  try {
    const response = await fetch(jinaEndpoint, {
      method: "GET",
      headers: {
        Accept: "text/plain",
        "X-Return-Format": "markdown",
        "User-Agent": "BenchMarkr-Competitor-Analysis/1.0 (compatible; research-bot)",
      },
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });

    if (response.ok) {
      const markdown = await response.text();
      const cleanMarkdown = cleanAndTruncateContent(markdown, MAX_SCRAPED_CHARS);

      if (cleanMarkdown.length > 50) {
        return {
          url: rawUrl,
          cleanUrl,
          domain,
          content: cleanMarkdown,
          success: true,
        };
      }
    }
  } catch (err: unknown) {
    console.warn(`[Jina Reader warning] Failed scraping ${cleanUrl}:`, (err as Error).message);
  }

  // 2. Fallback: Direct HTML fetch and tag stripping (8s timeout, 5,000 char cap)
  try {
    const directResponse = await fetch(cleanUrl, {
      method: "GET",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });

    if (directResponse.ok) {
      const html = await directResponse.text();
      const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
      const title = titleMatch ? titleMatch[1].trim() : domain;

      const metaDescMatch = html.match(
        /<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i
      );
      const description = metaDescMatch ? metaDescMatch[1].trim() : "";

      const text = html
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, " ")
        .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, " ")
        .replace(/<svg\b[^<]*(?:(?!<\/svg>)<[^<]*)*<\/svg>/gi, " ")
        .replace(/<[^>]+>/g, " ");

      const combined = cleanAndTruncateContent(
        `Title: ${title}\nDescription: ${description}\n\nContent:\n${text}`,
        MAX_SCRAPED_CHARS
      );

      if (combined.length > 100) {
        return {
          url: rawUrl,
          cleanUrl,
          domain,
          title,
          content: combined,
          success: true,
        };
      }
    }
  } catch (fallbackErr: unknown) {
    console.warn(
      `[Direct fetch warning] Failed fallback for ${cleanUrl}:`,
      (fallbackErr as Error).message
    );
  }

  // 3. Graceful Fallback if site blocks scraping
  return {
    url: rawUrl,
    cleanUrl,
    domain,
    content: `[Notice: Direct website scraping was blocked or timed out by ${domain}. Please evaluate this tech competitor based on domain "${domain}", known tech stack, public pricing, and category positioning.]`,
    success: false,
    error: `Site blocked automated scraping or request timed out.`,
  };
}

/**
 * Scrapes multiple URLs concurrently in parallel via Promise.all.
 */
export async function fetchAllUrlsInParallel(urls: string[]): Promise<ScrapedPageResult[]> {
  const validUrls = urls.filter((u) => u && typeof u === "string" && u.trim().length > 0);
  return Promise.all(validUrls.map((url) => scrapeUrl(url)));
}
