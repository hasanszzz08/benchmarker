import { ScrapedPageResult } from "@/types";

/**
 * Normalizes input URL strings ensuring a valid protocol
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
 * Extracts a friendly domain name from a URL string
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
 * Scrapes a single URL via Jina Reader with fallback handling
 */
export async function scrapeUrl(rawUrl: string, timeoutMs: number = 15000): Promise<ScrapedPageResult> {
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

  // 1. Try Jina Reader
  const jinaEndpoint = `https://r.jina.ai/${cleanUrl}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(jinaEndpoint, {
      method: "GET",
      headers: {
        Accept: "text/plain",
        "X-Return-Format": "markdown",
        "User-Agent": "BenchMarkr-Competitor-Analysis/1.0 (compatible; research-bot)",
      },
      signal: controller.signal,
      cache: "no-store",
    });

    clearTimeout(timeoutId);

    if (response.ok) {
      const markdown = await response.text();
      // Sanitize and limit length to reasonable token bounds (~12,000 chars)
      const cleanMarkdown = markdown.trim().slice(0, 15000);
      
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
    clearTimeout(timeoutId);
    console.warn(`[Jina Reader warning] Failed scraping ${cleanUrl}:`, (err as Error).message);
  }

  // 2. Fallback: Direct HTML fetch and tag stripping
  try {
    const directController = new AbortController();
    const directTimeout = setTimeout(() => directController.abort(), 8000);

    const directResponse = await fetch(cleanUrl, {
      method: "GET",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
      signal: directController.signal,
      cache: "no-store",
    });

    clearTimeout(directTimeout);

    if (directResponse.ok) {
      const html = await directResponse.text();
      // Extract title
      const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
      const title = titleMatch ? titleMatch[1].trim() : domain;

      // Extract meta description
      const metaDescMatch = html.match(
        /<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i
      );
      const description = metaDescMatch ? metaDescMatch[1].trim() : "";

      // Strip scripts, styles, HTML tags
      const text = html
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, " ")
        .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, " ")
        .replace(/<svg\b[^<]*(?:(?!<\/svg>)<[^<]*)*<\/svg>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 10000);

      if (text.length > 100) {
        return {
          url: rawUrl,
          cleanUrl,
          domain,
          title,
          content: `Title: ${title}\nDescription: ${description}\n\nContent:\n${text}`,
          success: true,
        };
      }
    }
  } catch (fallbackErr: unknown) {
    console.warn(`[Direct fetch warning] Failed fallback for ${cleanUrl}:`, (fallbackErr as Error).message);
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
 * Scrapes multiple URLs concurrently in parallel via Promise.all
 */
export async function fetchAllUrlsInParallel(urls: string[]): Promise<ScrapedPageResult[]> {
  const validUrls = urls.filter((u) => u && typeof u === "string" && u.trim().length > 0);
  return Promise.all(validUrls.map((url) => scrapeUrl(url)));
}
