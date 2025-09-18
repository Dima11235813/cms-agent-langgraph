
import { AIMessage } from "@langchain/core/messages";
import { Command } from "@langchain/langgraph";
import { ArticleIdeasFromResearch } from "../domain/prompts/idea.js";
import { Deps } from "../app/deps.js";
import { State } from "../state/schema.js";

/** 4) ideateFromResearch
 * Step that takes the research and the topic and generates an array of strings, for ideas for articles
 */
export function makeIdeateFromResearch({ llm, logger }: Deps) {
  return async function ideateFromResearch(state: State) {
    logger.info("ideateFromResearch:start");
    const researchString =
      state.researchNotes.join("\n") || "No research notes available.";
    const template = new ArticleIdeasFromResearch(researchString).prompt;
    const ideasText = await llm.invoke(template);

    const assistantMsg = new AIMessage({
      content:
        `Here are some article ideas based on the research:\n\n${ideasText.text}\n\n` +
        `You can now proceed to write an article based on these ideas.`,
    });
    const fallbackCommand = new Command({
      update: {
        messages: [...state.messages, assistantMsg],
      },
    });
    // try to parse the ideas out of the response into an Idea[] array
    try{
      const ideas = JSON.parse(ideasText.text);
      if(Array.isArray(ideas) && ideas.every((idea) => typeof idea === "object" && "id" in idea && "text" in idea)){
        return new Command({
          update: {
            messages: [...state.messages, assistantMsg],
            ideas,
          },
        });
      }else{
        logger.error("ideateFromResearch Ideas JSON is not in expected format.");
        return fallbackCommand
      }
    }catch(e){
      logger.error("ideateFromResearch Failed to parse ideas as JSON.");
      return fallbackCommand
    }
  };
}
