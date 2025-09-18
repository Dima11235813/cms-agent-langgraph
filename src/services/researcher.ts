/**
 * A tiny researcher:
 * - search (Tavily) -> 10 URLs
 * - fetch & extract readable text (Readability)
 * - dedupe & clean
 * - summarize (very simple extractive heuristic)
 */

import { setTimeout as sleep } from "node:timers/promises";
import { request } from "undici";
import { JSDOM } from "jsdom";
import { Readability } from "@mozilla/readability";
import pLimit from "p-limit";
import removeMd from "remove-markdown";
import { z } from "zod";

/** -------------------- Types & Utils -------------------- **/

const SearchResult = z.object({
  title: z.string().optional(),
  url: z.string().url(),
  content: z.string().optional(),
});
type SearchResult = z.infer<typeof SearchResult>;

export type CleanArticle = {
  url: string;
  title: string;
  text: string; // cleaned, readable text
  excerpt?: string; // short summary/extract
  wordCount: number;
};

const UA =
  "Mozilla/5.0 (compatible; SimpleResearchBot/1.0; +https://example.com/bot)";

const normUrl = (u: string) => {
  try {
    const x = new URL(u);
    x.hash = "";
    // Optional: drop common tracking params
    [
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_term",
      "utm_content",
      "gclid",
      "fbclid",
    ].forEach((p) => x.searchParams.delete(p));
    return x.toString();
  } catch {
    return u;
  }
};

const isLikelyJunk = (txt: string) => {
  const words = txt.trim().split(/\s+/).length;
  return words < 150; // toss super short pages
};

const simpleExtractiveSummary = (txt: string, maxSentences = 3): string => {
  // Extremely naive: pick the first few “long-ish” sentences
  const sentences = txt
    .replace(/\s+/g, " ")
    .split(/(?<=[.?!])\s+/)
    .filter((s) => s.length > 60);
  return sentences.slice(0, maxSentences).join(" ");
};

/** -------------------- 1) Search (Tavily) -------------------- **/

async function tavilySearch(
  query: string,
  count = 10,
): Promise<SearchResult[]> {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) throw new Error("TAVILY_API_KEY is not set.");

  const res = await request("https://api.tavily.com/search", {
    method: "POST",
    body: JSON.stringify({
      api_key: apiKey,
      query,
      max_results: count,
      search_depth: "advanced",
      include_domains: [], // you can constrain if you want
      include_answer: false,
    }),
    headers: {
      "content-type": "application/json",
      "user-agent": UA,
    },
  });

  const json = await res.body.json();
  // Response shape: { results: [{ title, url, content, score, ... }]}
  const results = Array.isArray(json?.results) ? json.results : [];
  return results
    .map((r: any) => {
      const parsed = SearchResult.safeParse({
        title: r?.title,
        url: r?.url,
        content: r?.content,
      });
      return parsed.success ? parsed.data : null;
    })
    .filter(Boolean) as SearchResult[];
}

/** -------------------- 2) Fetch & Clean -------------------- **/

async function fetchReadable(url: string): Promise<CleanArticle | null> {
  try {
    const res = await request(url, {
      method: "GET",
      headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml" },
      maxRedirections: 2,
    });

    // Only parse HTML
    const ctype = res.headers["content-type"] || "";
    if (!String(ctype).includes("text/html")) return null;

    const html = await res.body.text();

    // Build DOM & run Readability
    const dom = new JSDOM(html, { url });
    const reader = new Readability(dom.window.document);
    const article = reader.parse();

    const title = article?.title?.trim() || dom.window.document.title || url;
    const textRaw = article?.textContent?.trim() || "";
    if (!textRaw) return null;

    // Normalize text
    const text = removeMd(textRaw)
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    if (isLikelyJunk(text)) return null;

    const excerpt = article?.excerpt?.trim() || simpleExtractiveSummary(text);
    const wordCount = text.split(/\s+/).length;

    return { url, title, text, excerpt, wordCount };
  } catch (err) {
    // Soft fail
    return null;
  }
}

/** -------------------- 3) Orchestrator -------------------- **/

export async function research(
  query: string,
  take = 10,
): Promise<CleanArticle[]> {
  // 1) Search
  const raw = await tavilySearch(query, take * 2); // overfetch to allow dedupe/failures

  // 2) Dedupe by normalized URL
  const seen = new Set<string>();
  const urls = raw
    .map((r) => normUrl(r.url))
    .filter((u) => {
      if (seen.has(u)) return false;
      seen.add(u);
      return true;
    })
    .slice(0, take * 2); // still keep some buffer

  // 3) Fetch with polite concurrency + small backoff
  const limit = pLimit(5);
  const results = await Promise.all(
    urls.map((u, i) =>
      limit(async () => {
        // tiny stagger to be nice to servers
        await sleep(50 * i);
        return fetchReadable(u);
      }),
    ),
  );

  // 4) Filter nulls, slice to requested size, sort by length (longer ≈ richer)
  const cleaned = results.filter(Boolean) as CleanArticle[];
  cleaned.sort((a, b) => b.wordCount - a.wordCount);
  return cleaned.slice(0, take);
}

/** -------------------- 4) Example CLI -------------------- **/

if (require.main === module) {
  (async () => {
    const q =
      process.argv.slice(2).join(" ") ||
      "site reliability patterns for web backends";
    const out = await research(q, 10);
    console.log(
      JSON.stringify(
        out.map((o) => ({
          url: o.url,
          title: o.title,
          words: o.wordCount,
          excerpt: o.excerpt,
        })),
        null,
        2,
      ),
    );
  })().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
