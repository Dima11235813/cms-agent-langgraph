import { interrupt } from "@langchain/langgraph";
import { AIMessage } from "@langchain/core/messages";
import { Command } from "@langchain/langgraph";
import { ArticleFromResearch } from "../domain/prompts/article.js";
import { Deps } from "../app/deps.js";
import { State } from "../state/schema.js";

/** 6 writeArticleBasedOnIdeaAndResearch */
export function makeWriteArticle({ llm, logger }: Deps) {
  return async function writeArticle(state: State) {
    logger.info("writeArticle:start");
    const ideas = state.ideas || [];
    if (ideas.length === 0) {
      const assistantMsg = new AIMessage({
        content:
          "No ideas available to write an article. Please generate ideas first.",
      });
      return {
        messages: [...state.messages, assistantMsg],
      };
    }

    const assistantMsg = new AIMessage({
      content:
        `Starting to draft an article based on the idea: "${state.selectedIdeaId}".\n\n` +
        `*(Article drafting logic goes here...)*`,
    });
    
    const selectedIdea = state.ideas.find(
      (idea) => idea.id === state.selectedIdeaId,
    )?.title ?? "";

    if (!selectedIdea) {
      throw new Error("Selected idea not found in state.ideas.");
    }

    // Build prompt with selected idea and research notes
    const prompt = ArticleFromResearch.systemPrompt(
      selectedIdea,
      state.researchNotes.join("\n") || "No research notes available.",
    );
    // Invoke with prompt directly
    const ai = await llm.invoke(prompt);
    // Validate ai.content is string
    if (typeof ai.content !== "string") {
      throw new Error("AI content is not a string.");
    }
    // Trim whitespace from the article content
    const articleText =
      typeof ai.content === "string"
        ? ai.content.trim()
        : "Article unavailable.";

    const articleMsg = new AIMessage({
      content: `Here is the drafted article based on the idea "${selectedIdea}":\n\n${articleText}`,
    });

    return new Command({
      update: {
        messages: [...state.messages, assistantMsg, articleMsg],
        article: articleText,
      },
    });
  };
}
