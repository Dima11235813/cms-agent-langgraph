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
