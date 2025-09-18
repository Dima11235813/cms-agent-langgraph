// server.ts
import { HumanMessage } from "@langchain/core/messages";
import { MemorySaver } from "@langchain/langgraph";
import bodyParser from "body-parser";
import cors from "cors";
import express from "express";
import { guid } from "zod/v4";
import { buildGraph } from "./app/buildGraph.js";
import { Deps } from "./app/deps.js";
import { createLogger } from "./app/logger.js";
import { createLlm } from "./vendors/openai.js";

// ⬇️ Replace this with your actual LangGraph export.
// It just needs to be a LangChain Runnable (graph, chain, etc.) that supports .stream()

// If you don't have one handy, you can stub a simple LLM chain:
// import { ChatOpenAI } from "@langchain/openai";
// import { StringOutputParser } from "@langchain/core/output_parsers";
// const llm = new ChatOpenAI({ model: "gpt-4o-mini", temperature: 0 });
// const graph = llm.pipe(new StringOutputParser());

//Set up deps
const llm = createLlm();
const logger = createLogger();
const deps: Deps = { llm, logger };

// Build and compile the graph
const builder = buildGraph(deps);
export const graph = builder.compile({
  checkpointer: new MemorySaver(),
});
graph.name = "Research Planner (Human-in-the-Loop)";

const app = express();
app.use(cors());
app.use(bodyParser.json());

app.post("/api/stream", async (req: any, res: any) => {
  //create guid for thread id
  const thread_id = guid();
  try {
    const userText = String(req.body?.input ?? "");
    const result = await graph.updateState(
      { configurable: { thread_id } },
      { message: [new HumanMessage(userText)] },
    );
    logger.info(result);

    //Build the initial STATE to match your StateAnnotation key
    // const state:typeof StateAnnotation ={
    //   messages: [new HumanMessage(userText)],
    //   plan: undefined,
    //   research: undefined,
    //   ideas: undefined,
    //   article:undefined
    // }

    // Important: tell the browser we're streaming text
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Transfer-Encoding", "chunked");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("X-Thread-Id", thread_id); // handy for the client to keep

    const events = await graph.streamEvents(null, {
      configurable: { thread_id },
      version: "v2",
    });
    for await (const ev of events) {
      if (ev.event === "on_chat_model_stream") {
        const t =
          ev.data?.chunk?.message?.content?.[0]?.text ??
          ev.data?.chunk?.text ??
          "";
        if (t) res.write(t);
      }
    }

    res.end();
  } catch (err: any) {
    res.status(500).end(err?.message ?? "Server error");
  }
});

app.listen(3000, () => {
  console.log("Streaming server on http://localhost:3000");
});
