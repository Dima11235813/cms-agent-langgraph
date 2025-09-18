import { readFile } from "node:fs/promises";
import { AIMessage } from "@langchain/core/messages";
import { Deps } from "../app/deps.js";
import { State } from "../state/schema.js";

/**
 * 3) research
 * A placeholder research worker. Replace internals with your tools
 * (web search, RAG, APIs). Returns an AIMessage with findings and
 * can decide to loop for more research or let the router end.
 */
export function makeResearch({ logger }: Deps) {
  return async function research(state: State) {
    logger.info("research:start");
    // TODO: Plug in your real research pipeline here.
    // For now just pull in the research from markdown file from src/temp/research.md
    // or use a web search API to get real results.

    const tempResearchMarkdownFile = await readFile(
      new URL("../temp/research.md", import.meta.url), // resolves correctly in ESM
      "utf8", // ensure string, not Buffer
    );

    const assistantMsg = new AIMessage({
      content:
        `**Initial Findings**\n${tempResearchMarkdownFile}\n\n` +
        `Would you like me to deepen research on any point? What would you like to do next.`,
    });

    return {
      messages: [...state.messages, assistantMsg],
      researchNotes: [tempResearchMarkdownFile],
    };
  };
}
