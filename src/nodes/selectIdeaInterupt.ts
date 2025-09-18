import { Command, interrupt } from "@langchain/langgraph";
import { State } from "../state/schema.js";
import { Nodes } from "../domain/plan/plan.model.js";

export function selectIdeaInterupt(state: State): Command {
  let selectedIdea = 1;
  if (!state.ideas) {
    return new Command({
        goto: Nodes.ideateFromResearch
    })
}
const result = interrupt({
  task: "Select one of the research based article title ideas to proceed.",
  ideas: state.ideas.join(', '),
});
  return new Command({
    update: {
      selectedIdea: result !== null ? selectedIdea : selectedIdea,
    },
  });
}
