import { ChatOpenAI } from "@langchain/openai";
import { loadConfig } from "../app/config.js";

export function createLlm() {
  const cfg = loadConfig();
  return new ChatOpenAI({
    apiKey: cfg.OPENAI_API_KEY,
    model: cfg.MODEL,
    timeout: cfg.TIMEOUT_MS,
  });
}
