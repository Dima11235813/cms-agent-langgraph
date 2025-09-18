
import { AIMessage } from "@langchain/core/messages";
import { Command } from "@langchain/langgraph";
import { ArticleIdeasFromResearchPrompt, IdeasParser, IdeasArray } from "../domain/prompts/idea.js";
import { Deps } from "../app/deps.js";
import { State } from "../state/schema.js";

/** 4) ideateFromResearch
 * Step that takes the research and the topic and generates an array of ideas for articles
 */
export function makeIdeateFromResearch({ llm, logger }: Deps) {
  return async function ideateFromResearch(state: State) {
    logger.info("ideateFromResearch:start");
    const researchString =
      state.researchNotes.join("\n") || "No research notes available.";
    
    // Use the structured prompt template with format instructions
    const prompt = await ArticleIdeasFromResearchPrompt.partial({
      format_instructions: IdeasParser.getFormatInstructions()
    });
    
    // Create chain: prompt -> llm -> parser
    const chain = prompt.pipe(llm).pipe(IdeasParser);
    
    // Parse and validate with StructuredOutputParser
    let ideas: IdeasArray;
    try {
      const result = await chain.invoke({ research: researchString }) as { ideas: IdeasArray };
      // The StructuredOutputParser returns an object with the 'ideas' property
      ideas = result.ideas || [];
      logger.info(`ideateFromResearch: Successfully parsed ${ideas.length} ideas`);
    } catch (error) {
      logger.error("ideateFromResearch: Failed to parse or validate ideas", error);
      // Fallback to empty array if parsing fails
      ideas = [];
    }

    const assistantMsg = new AIMessage({
      content:
        `Here are some article ideas based on the research:\n\n${ideas.length} ideas generated\n\n` +
        `You can now proceed to write an article based on these ideas.`,
    });

    return new Command({
      update: {
        messages: [...state.messages, assistantMsg],
        ideas,
      },
    });
  };
}
