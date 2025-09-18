Here’s a complete draft for **`README-researcher.md`**, designed to live alongside the `researcher.ts` file described earlier.

---

# 🧩 Simple Researcher

A **plug-and-play TypeScript module** for programmatic web research:

- 🔎 **Search** a query (default: Tavily API)
- 🌐 **Fetch** the top \~10 pages in parallel
- ✂️ **Clean** each page to human-readable text (Readability + JSDOM)
- 🧹 **Deduplicate & Filter** junk and tracking params
- 📝 **Summarize** each article with a short extract

No LLM tokens required — but you can easily drop in an LLM for better summaries.

---

## 1️⃣ Quick Start

```bash
npm i zod undici jsdom @mozilla/readability p-limit remove-markdown
```

Set an API key in `.env`:

```env
TAVILY_API_KEY=sk-xxxx...
```

Call the researcher:

```ts
import { research } from "./researcher";

(async () => {
  const results = await research("site reliability patterns for web backends");
  console.log(
    results.map((r) => ({
      url: r.url,
      words: r.wordCount,
      summary: r.excerpt,
    })),
  );
})();
```

You’ll get an array of `CleanArticle` objects:

```ts
type CleanArticle = {
  url: string;
  title: string;
  text: string; // full clean text
  excerpt?: string; // short extract
  wordCount: number;
};
```

---

## 2️⃣ How It Works

1. **Search**
   Uses the Tavily Search API (`/search`) to retrieve \~10–20 candidate URLs.
   You can easily swap in Bing, Google CSE, or SerpAPI by replacing the `tavilySearch()` function.

2. **Fetch & Clean**

   - `undici` for fast HTTP requests
   - `jsdom` + `@mozilla/readability` to strip ads, navbars, etc.
   - `remove-markdown` and some whitespace fixes for final plain text

3. **Deduplicate & Rank**

   - Normalizes URLs (drops `utm_*`, `fbclid`, etc.)
   - Filters very short or empty pages
   - Sorts by word count so richer sources float to the top

4. **Summarize**

   - A minimal heuristic (`simpleExtractiveSummary`) selects 2–3 long sentences for a quick preview.
   - Plug in your favorite LLM for abstractive summaries if desired.

---

## 3️⃣ API

### `research(query: string, take?: number): Promise<CleanArticle[]>`

| Param | Type   | Default | Description                    |
| ----- | ------ | ------- | ------------------------------ |
| query | string | –       | Search phrase                  |
| take  | number | 10      | Target number of clean sources |

Returns an array of `CleanArticle` sorted by `wordCount`.

---

## 4️⃣ Example CLI Runner

Already included at the bottom of `researcher.ts`:

```bash
node researcher.js "history of quantum computing"
```

Outputs JSON with the top cleaned sources and brief excerpts.

---

## 5️⃣ Extending & Integrating

- **Other search providers**
  Replace `tavilySearch()` with Bing, Google CSE, or SerpAPI. The rest of the pipeline stays identical.

- **LangChain / LangGraph**
  Wrap `research()` in a LangChain `tool` for LLM agents:

  ```ts
  import { tool } from "@langchain/core/tools";
  import { research } from "./researcher";

  export const ResearchTool = tool(
    async ({ query }) => {
      return research(query, 10);
    },
    { name: "web_research", description: "Retrieve 10 cleaned sources" },
  );
  ```

- **Abstractive Summaries**
  Pipe `CleanArticle.text` into an LLM for richer summarization.

- **Content Storage**
  Save `CleanArticle` objects to a DB or index (e.g., Pinecone, Chroma) for later semantic search.

---

## 6️⃣ Hardening Tips

- Add request **timeouts & retries** (use `AbortController` or libraries like `p-retry`).
- Respect **robots.txt** if you expand crawling beyond public search APIs.
- For long-running jobs, persist intermediate states (e.g., in a queue or DB).
- Hash text snippets to **dedupe** mirrored content.

---

## 7️⃣ File Overview

```
researcher.ts        # Core code
README-researcher.md # This documentation
```

Optional extras:

```
.env.example         # API key template
tests/researcher.test.ts
```

---

## 8️⃣ License

MIT — free to use, modify, and distribute.

---

This `README-researcher.md` gives you everything you need to drop the `researcher.ts` module into a project and immediately start gathering and cleaning up web research sources.
