import { Command, interrupt } from "@langchain/langgraph";
import { State } from "../state/schema.js";
import { Nodes } from "../domain/plan/plan.model.js";

export function selectIdeaInterupt(state: State): Command {
  // If no ideas are available, go back to ideation
  if (!state.ideas || state.ideas.length === 0) {
    return new Command({
      goto: Nodes.ideateFromResearch
    });
  }

  // Create a formatted list of ideas for the user to choose from
  const ideasList = state.ideas.map((idea, index) => 
    `${index + 1}. ${idea.title} (${idea.category})`
  ).join('\n');

  const result = interrupt({
    task: "Select one of the research-based article ideas to proceed:",
    ideas: ideasList,
  });

  // Parse the user's selection (assuming they enter a number)
  let selectedIdeaId: number | null = null;
  if (result !== null && typeof result === 'string') {
    const selection = parseInt(result.trim());
    if (!isNaN(selection) && selection >= 1 && selection <= state.ideas.length) {
      selectedIdeaId = selection;
    }
  }

  return new Command({
    update: {
      selectedIdeaId,
    },
  });
}
