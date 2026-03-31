/**
 * Search and scrape utilities.
 * Uses Bright Data when BRIGHT_DATA_API_KEY is set, falls back to DuckDuckGo + direct fetch.
 */

const BRIGHT_DATA_KEY = process.env.BRIGHT_DATA_API_KEY;

// ─── Web Search ───────────────────────────────────────────────────────────────

export async function searchWeb(query: string, numResults = 8): Promise<string> {
  if (BRIGHT_DATA_KEY) {
    return searchViaBrightData(query, numResults);
  }
  return searchViaDuckDuckGo(query, numResults);
}

async function searchViaBrightData(query: string, num: number): Promise<string> {
  const url = `https://www.google.com/search?q=${encodeURIComponent(query)}&num=${num}`;
  try {
    const res = await fetch("https://api.brightdata.com/request", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${BRIGHT_DATA_KEY}`,
      },
      body: JSON.stringify({ zone: "serp", url, format: "json" }),
    });
    if (!res.ok) throw new Error(`Bright Data SERP error: ${res.status}`);
    const data = await res.json();
    return formatSearchResults(data?.organic || []);
  } catch (e) {
    console.error("Bright Data search failed, falling back:", e);
    return searchViaDuckDuckGo(query, num);
  }
}

async function searchViaDuckDuckGo(query: string, num: number): Promise<string> {
  // Try JSON API first (no scraping needed, more reliable)
  const jsonResult = await searchViaDuckDuckGoJson(query, num);
  if (jsonResult) return jsonResult;

  // Fall back to HTML scraping with real browser headers
  try {
    const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        "Accept-Encoding": "gzip, deflate, br",
        "Referer": "https://duckduckgo.com/",
        "Cookie": "s=l; ss=-1",
      },
    });
    const html = await res.text();
    return parseDuckDuckGoHtml(html, num);
  } catch (e) {
    return `Search failed: ${e}. Try fetching a specific listing URL directly.`;
  }
}

async function searchViaDuckDuckGoJson(query: string, num: number): Promise<string | null> {
  try {
    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1&t=realestate`;
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "Accept": "application/json",
      },
    });
    if (!res.ok) return null;
    const data = await res.json();

    const results: string[] = [];

    // Top abstract result
    if (data.AbstractURL && data.Abstract) {
      results.push(`[1] ${data.Heading || "Top Result"}\nURL: ${data.AbstractURL}\n${data.Abstract}`);
    }

    // Related topics (these often contain web links)
    for (const topic of data.RelatedTopics || []) {
      if (results.length >= num) break;
      if (topic.FirstURL && topic.Text) {
        results.push(`[${results.length + 1}] ${topic.Text.slice(0, 120)}\nURL: ${topic.FirstURL}`);
      }
      // Handle nested sub-topics
      if (topic.Topics) {
        for (const sub of topic.Topics) {
          if (results.length >= num) break;
          if (sub.FirstURL && sub.Text) {
            results.push(`[${results.length + 1}] ${sub.Text.slice(0, 120)}\nURL: ${sub.FirstURL}`);
          }
        }
      }
    }

    return results.length > 0 ? results.join("\n\n") : null;
  } catch {
    return null;
  }
}

function parseDuckDuckGoHtml(html: string, limit: number): string {
  const results: string[] = [];

  // Match result blocks: title, url, snippet
  const titleRe = /<a[^>]*class="result__a"[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g;
  const snippetRe = /<a[^>]*class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g;

  const titleMatches: RegExpExecArray[] = [];
  const snippetMatches: RegExpExecArray[] = [];
  let m: RegExpExecArray | null;
  while ((m = titleRe.exec(html)) !== null && titleMatches.length < limit) titleMatches.push(m);
  while ((m = snippetRe.exec(html)) !== null && snippetMatches.length < limit) snippetMatches.push(m);

  for (let i = 0; i < Math.min(titleMatches.length, limit); i++) {
    const rawUrl = titleMatches[i][1];
    const title = stripHtml(titleMatches[i][2]);
    const snippet = snippetMatches[i] ? stripHtml(snippetMatches[i][1]) : "";
    // DDG wraps URLs — decode
    const url = rawUrl.startsWith("/l/?")
      ? decodeURIComponent(rawUrl.split("uddg=")[1] || rawUrl)
      : rawUrl;
    results.push(`[${i + 1}] ${title}\nURL: ${url}\n${snippet}`);
  }

  return results.length > 0
    ? results.join("\n\n")
    : "No results found. Try a more specific query.";
}

function formatSearchResults(organic: Array<{ title?: string; link?: string; description?: string }>): string {
  return organic
    .slice(0, 8)
    .map((r, i) => `[${i + 1}] ${r.title || "Untitled"}\nURL: ${r.link || ""}\n${r.description || ""}`)
    .join("\n\n");
}

// ─── Page Fetch / Scrape ──────────────────────────────────────────────────────

export async function fetchPage(url: string): Promise<string> {
  if (BRIGHT_DATA_KEY) {
    return fetchViaBrightData(url);
  }
  return fetchDirect(url);
}

async function fetchViaBrightData(url: string): Promise<string> {
  try {
    const res = await fetch("https://api.brightdata.com/request", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${BRIGHT_DATA_KEY}`,
      },
      body: JSON.stringify({ zone: "web_unlocker1", url, format: "raw" }),
    });
    if (!res.ok) throw new Error(`Bright Data scrape error: ${res.status}`);
    const html = await res.text();
    return cleanHtml(html, url);
  } catch (e) {
    console.error("Bright Data scrape failed, falling back:", e);
    return fetchDirect(url);
  }
}

async function fetchDirect(url: string): Promise<string> {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.5",
      },
      // 10s timeout
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return `HTTP ${res.status} — page could not be fetched.`;
    const html = await res.text();
    return cleanHtml(html, url);
  } catch (e: unknown) {
    if (e instanceof Error && e.name === "AbortError") return "Fetch timed out after 10s.";
    return `Could not fetch page: ${e}`;
  }
}

// ─── HTML Cleaning (major token saver) ───────────────────────────────────────

/**
 * Strips boilerplate (nav, footer, scripts, ads) and returns a condensed plain-text
 * representation of the page. Keeps listing-relevant content only.
 * Typical reduction: 80–95% fewer tokens vs raw HTML.
 */
export function cleanHtml(html: string, url: string): string {
  // Remove entire tag blocks we never need
  const removeBlocks = [
    /<script[\s\S]*?<\/script>/gi,
    /<style[\s\S]*?<\/style>/gi,
    /<nav[\s\S]*?<\/nav>/gi,
    /<footer[\s\S]*?<\/footer>/gi,
    /<header[\s\S]*?<\/header>/gi,
    /<aside[\s\S]*?<\/aside>/gi,
    /<iframe[\s\S]*?<\/iframe>/gi,
    /<noscript[\s\S]*?<\/noscript>/gi,
    /<!--[\s\S]*?-->/g,
    /<svg[\s\S]*?<\/svg>/gi,
    /<picture[\s\S]*?<\/picture>/gi,
  ];

  let text = html;
  for (const re of removeBlocks) text = text.replace(re, "");

  // Strip all remaining tags, preserving text
  text = text.replace(/<[^>]+>/g, " ");

  // Decode common HTML entities
  text = text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#x27;/g, "'");

  // Collapse whitespace
  text = text.replace(/\s+/g, " ").trim();

  // Hard cap at ~6000 chars to keep token usage bounded
  const MAX_CHARS = 6000;
  if (text.length > MAX_CHARS) {
    text = text.slice(0, MAX_CHARS) + "\n[...page truncated for brevity]";
  }

  return `[Source: ${url}]\n\n${text}`;
}

function stripHtml(s: string): string {
  return s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').trim();
}
