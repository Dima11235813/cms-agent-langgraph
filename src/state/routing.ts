import { HumanMessage } from "@langchain/core/messages";
import { StateAnnotation } from "./schema.js";
import { NodeNamesExcludingState, Nodes } from "../domain/plan/plan.model.js";
import { Deps } from "../app/deps.js";

/**
 * Routing function: Determines whether to continue research or end the builder.
 * This function decides if the gathered information is satisfactory or if more research is needed.
 *
 * @param state - The current state of the research builder
 * @returns Either "callModel" to continue research or END to finish the builder
 */
export const route = (
  state: typeof StateAnnotation.State,
): NodeNamesExcludingState => {
  const last = state.messages[state.messages.length - 1];
  const lastIsHuman = last?._getType?.() === "human";
  const humanText = lastIsHuman ? (last as HumanMessage).content : "";

  if (!state.plan) return Nodes.draftPlan;
  if (state.approved !== true) return Nodes.confirmPlan;

  if (typeof humanText === "string") {
    if (/\b(end|finish|stop|done|finalize)\b/i.test(humanText))
      return Nodes.END;
    if (/\b(more|continue|deepen|next)\b/i.test(humanText))
      return Nodes.research;
  }

  // Default: do a research pass (you could swap to callModel if desired)
  return Nodes.research;
};

function routeAfterConfirm(state: typeof StateAnnotation.State) {
  // Log state.approved for debugging
  console.log("routeAfterConfirm - state.approved:", state.approved);

  if (state.approved === undefined) {
    throw new Error("state.approved is undefined. Cannot route.");
  }
  return state.approved ? Nodes.research : Nodes.draftPlan;
}

function routeAfterIdeas(deps: Deps) {
  return (state: typeof StateAnnotation.State) => {
    if (state.selectedIdeaId) {
      deps.logger.info(`Selected idea ID: ${state.selectedIdeaId}`);
      return Nodes.writeArticle;
    } else {
      deps.logger.info("No idea selected, returning to ideation.");
      return Nodes.ideateFromResearch;
    }
  };
}

export { routeAfterConfirm, routeAfterIdeas };
