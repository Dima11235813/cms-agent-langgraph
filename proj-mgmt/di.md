# LangGraph Node Architecture & Dependency Injection (TypeScript)

> **Goal:** Refactor a growing LangGraph project so each node lives in its own file while sharing a single LLM instance (and other shared services) cleanly. Priorities: testability, composability, observability, and zero hidden globals.

---

## ✅ Principles

1. **Explicit DI over globals:** Nodes are **factories** that close over dependencies (e.g., `llm`), not modules that import singletons.
2. **Pure-ish nodes:** Node handlers accept `(state, control)` and use injected services via closure. This keeps nodes easy to unit test.
3. **Single wiring point:** Create the LLM (and other shared services) **once** in a top-level composition module. Pass them down when you `addNode`.
4. **Environment-driven config:** Use validated config (e.g., Zod) so swapping models or providers is one env change.
5. **Observability hooks:** Centralized logging/telemetry (LangSmith) is injected, not imported ad‑hoc.

---

## 📁 Recommended Directory Layout

```
src/
  app/
    buildGraph.ts           # Assembles StateGraph with DI
    config.ts               # Env/config (model, tracing, timeouts)
    deps.ts                 # Shared interfaces + factories (llm, embeddings, retriever, logger)
  nodes/
    draftPlan.ts            # export makeDraftPlan(deps)
    confirmPlan.ts          # export makeConfirmPlan(deps)
    research.ts             # export makeResearch(deps)
    ideas.ts                # export makeIdeas(deps)
    writeArticle.ts         # export makeWriteArticle(deps)
    title.ts                # export makeTitle(deps)
  state/
    schema.ts               # StateAnnotation, types
    routing.ts              # route function(s)
  vendors/
    openai.ts               # ChatOpenAI factory
    embeddings.ts
    retriever.ts
  index.ts                  # Program entry, calls buildGraph() and run
```

---

## 🧱 Dependency Interfaces

```ts
// src/app/deps.ts
import type { BaseChatModel } from "@langchain/core/language_models/chat_models";

export interface Logger {
  debug: (...args: any[]) => void;
  info: (...args: any[]) => void;
  warn: (...args: any[]) => void;
  error: (...args: any[]) => void;
}

export interface Deps {
  llm: BaseChatModel; // e.g., new ChatOpenAI({ model: "gpt-4o-mini" })
  logger: Logger; // console or pino/winston wrapper
  // Optional future deps:
  // embeddings: Embeddings;
  // retriever: RetrieverLike;
  // toolkit: Tool[];
  // tracer: LangSmithTracer;
}
```

---

## 🏗️ Node as Factory (Preferred Pattern)

```ts
// src/nodes/research.ts
import { AIMessage, HumanMessage } from "@langchain/core/messages";
import type { Deps } from "../app/deps";
import type { State } from "../state/schema";

export function makeResearch({ llm, logger }: Deps) {
  return async function research(state: State) {
    const topic = state.topic;
    logger.info("research:start", { topic });

    const res = await llm.invoke([
      new HumanMessage({
        content: `Research the topic and return 10 sources with cleaned summaries. Topic: ${topic}`,
      }),
    ]);

    const researchNotes =
      typeof res.content === "string"
        ? res.content
        : JSON.stringify(res.content);

    return {
      ...state,
      researchNotes,
      messages: [
        ...(state.messages ?? []),
        new AIMessage({ content: researchNotes }),
      ],
    } satisfies State;
  };
}
```

> Each node file exports a `makeXxx(deps)` that returns the node handler. Dependencies are fixed when the graph is built.

---

## 🪢 Wiring DI in One Place

```ts
// src/app/buildGraph.ts
import { StateGraph } from "langgraph"; // adjust import per your setup
import { makeResearch } from "../nodes/research";
import { makeDraftPlan } from "../nodes/draftPlan";
import { makeConfirmPlan } from "../nodes/confirmPlan";
import { makeIdeas } from "../nodes/ideas";
import { makeWriteArticle } from "../nodes/writeArticle";
import { makeTitle } from "../nodes/title";
import { createLlm } from "../vendors/openai";
import { createLogger } from "./logger";
import type { Deps } from "./deps";
import { StateAnnotation } from "../state/schema";
import { route } from "../state/routing";

export function buildGraph() {
  const llm = createLlm();
  const logger = createLogger();
  const deps: Deps = { llm, logger };

  const builder = new StateGraph(StateAnnotation)
    .addNode("draftPlan", makeDraftPlan(deps))
    .addNode("confirmPlan", makeConfirmPlan(deps))
    .addNode("research", makeResearch(deps))
    .addNode("ideas", makeIdeas(deps))
    .addNode("writeArticle", makeWriteArticle(deps))
    .addNode("title", makeTitle(deps))
    .addEdge("__start__", "draftPlan")
    .addConditionalEdges("draftPlan", route)
    .addConditionalEdges("confirmPlan", route)
    .addConditionalEdges("research", route)
    .addConditionalEdges("ideas", route)
    .addConditionalEdges("writeArticle", route)
    .addConditionalEdges("title", route);

  return builder;
}
```

---

## 🧪 Testing a Node in Isolation

```ts
// src/nodes/research.test.ts
import { makeResearch } from "./research";

const fakeLlm = {
  async invoke() {
    return { content: '[\n { "url": "https://a.com", "summary": "..." }\n]' };
  },
} as any;

const noopLogger = { debug() {}, info() {}, warn() {}, error() {} };

it("returns researchNotes and appends AI message", async () => {
  const research = makeResearch({ llm: fakeLlm, logger: noopLogger });
  const next = await research({ topic: "LangGraph", messages: [] } as any);
  expect(next.researchNotes).toContain("https://a.com");
  expect(next.messages?.at(-1)?.content).toContain("https://a.com");
});
```

---

## 🛠️ LLM Factory & Config

```ts
// src/vendors/openai.ts
import { ChatOpenAI } from "@langchain/openai";
import { z } from "zod";

const Config = z.object({
  OPENAI_API_KEY: z.string().min(1),
  MODEL: z.string().default("gpt-4o-mini"),
  TIMEOUT_MS: z.coerce.number().default(60_000),
});

export type AppConfig = z.infer<typeof Config>;

export function loadConfig(): AppConfig {
  return Config.parse({
    OPENAI_API_KEY: process.env.OPENAI_API_KEY,
    MODEL: process.env.MODEL,
    TIMEOUT_MS: process.env.TIMEOUT_MS,
  });
}

export function createLlm() {
  const cfg = loadConfig();
  return new ChatOpenAI({
    apiKey: cfg.OPENAI_API_KEY,
    model: cfg.MODEL,
    timeout: cfg.TIMEOUT_MS,
  });
}
```

---

## 🧰 Alternative: Service Locator (Singleton) — **Not Recommended**

```ts
// src/app/services.ts (use sparingly)
import { ChatOpenAI } from "@langchain/openai";

class Services {
  private static _llm: ChatOpenAI | null = null;
  static llm() {
    if (!this._llm) this._llm = new ChatOpenAI({ model: "gpt-4o-mini" });
    return this._llm;
  }
}
export default Services;

// usage in node
// import Services from "../app/services";
// const llm = Services.llm();
```

**Why avoid?** Hidden global makes unit testing and multi-model experiments harder; increases coupling.

---

## 🌉 Optional: Context Wrapper (Execution Context)

If you prefer a **request-scope** context (e.g., trace IDs, user, abort signals), wrap deps with ephemeral context:

```ts
// src/app/context.ts
import type { Deps } from "./deps";

export interface ExecContext extends Deps {
  requestId: string;
  abort?: AbortSignal;
}

export const withContext =
  (deps: Deps) =>
  (extra: Partial<ExecContext> = {}): ExecContext => ({
    ...deps,
    requestId: extra.requestId ?? crypto.randomUUID(),
    abort: extra.abort,
  });
```

Nodes still close over `deps`; you pass `ExecContext` where needed (e.g., to time-bound `llm.invoke`).

---

## 🧭 Routing & State Typing

```ts
// src/state/schema.ts
import { Annotation } from "langgraph"; // replace with your framework's type

export interface State {
  topic: string;
  researchNotes?: string;
  messages?: any[];
  // ...other fields
}

export const StateAnnotation = Annotation<State>({
  topic: "required",
  researchNotes: "optional",
  messages: "optional",
});
```

---

## 🔍 Observability & Tracing (LangSmith-friendly)

Centralize tracing in your DI so it can be toggled via env:

```ts
// src/app/logger.ts
export function createLogger() {
  return console; // wrap pino/winston if needed
}
```

Then instrument nodes via `logger` and optional `tracer` in `Deps`. Keep it consistent and testable.

---

## 🧯 Error Handling & Timeouts

- Prefer **timeouts** on LLM calls; surface friendly errors in state.
- Use typed `Result` helpers or exceptions; keep retry policies **outside** nodes when possible.

```ts
async function safeInvoke<T>(fn: () => Promise<T>, ms = 60_000): Promise<T> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    // pass ctrl.signal to LLM if supported
    return await fn();
  } finally {
    clearTimeout(t);
  }
}
```

---

## 🔁 Swapping Models / Multi-Model Strategy

- Extend `Deps` with `writersLlm`, `researchLlm`, etc., or pass a **model router** that chooses based on token/temperature budget.
- Keep node code **agnostic** of provider details.

---

## 🧳 Migration Checklist (Monolith → One-File-Per-Node)

- [ ] Create `deps.ts` and `vendors/openai.ts`.
- [ ] Convert each node to `export function makeXxx(deps) { return async function xxx(...) { ... } }`.
- [ ] Move wiring to `buildGraph.ts` and inject deps.
- [ ] Add fast unit tests per node using a fake LLM.
- [ ] Add config validation and logger DI.
- [ ] Document routing and state schema in `state/`.

---

## 🧾 Example: Draft → Confirm → Research → Ideas → Write → Title

```ts
// src/nodes/draftPlan.ts
import type { Deps } from "../app/deps";
import type { State } from "../state/schema";

export function makeDraftPlan({ llm, logger }: Deps) {
  return async function draftPlan(state: State) {
    const topic = state.topic;
    const res = await llm.invoke(`Draft a research plan for: ${topic}`);
    const plan =
      typeof res.content === "string"
        ? res.content
        : JSON.stringify(res.content);
    logger.info("draftPlan:ok");
    return { ...state, plan };
  };
}
```

Wire everything as shown in `buildGraph.ts`. Each node stays tiny, testable, and focused.

---

## 🧩 FAQs

**Q: Can I lazily create the LLM inside each node?**  
A: Possible, but you’ll duplicate setup and lose centralized control. Prefer a single factory + DI.

**Q: What if some nodes need different temperature or models?**  
A: Either inject multiple pre-configured LLMs in `Deps`, or inject a `getLlm(name)` model router.

**Q: Is a singleton ever OK?**  
A: Small prototypes, yes. For many nodes + tests, explicit DI wins long-term.

---

## 🔚 TL;DR

- **One LLM instance**, created once in app composition.
- **Nodes are factories** that close over a `Deps` object.
- **All wiring in one file** (`buildGraph.ts`).
- **No hidden globals** → better tests, simpler swaps, cleaner scaling.
