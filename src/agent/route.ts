import { HumanMessage } from "@langchain/core/messages";
import { StateAnnotation } from "./state.js";

/**
 * Routing function: Determines whether to continue research or end the builder.
 * This function decides if the gathered information is satisfactory or if more research is needed.
 *
 * @param state - The current state of the research builder
 * @returns Either "callModel" to continue research or END to finish the builder
 */
export const route = (
  state: typeof StateAnnotation.State,
): "__end__" | "draftPlan" | "confirmPlan" | "research" | "callModel" => {
  const last = state.messages[state.messages.length - 1];
  const lastIsHuman = last?._getType?.() === "human";
  const humanText = lastIsHuman ? (last as HumanMessage).content : "";

  if (!state.plan) return "draftPlan";
  if (state.approved !== true) return "confirmPlan";

  if (typeof humanText === "string") {
    if (/\b(end|finish|stop|done|finalize)\b/i.test(humanText)) return "__end__";
    if (/\b(more|continue|deepen|next)\b/i.test(humanText)) return "research";
  }

  // Default: do a research pass (you could swap to callModel if desired)
  return "research";
};