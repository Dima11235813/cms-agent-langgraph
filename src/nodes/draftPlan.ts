import { AIMessage, HumanMessage } from "@langchain/core/messages";
import { Command } from "@langchain/langgraph";
import { Prompts } from "../domain/prompts/research.js";
import { Deps } from "../app/deps.js";
import { State } from "../state/schema.js";

/** Extract a topic from state if not explicitly set */
function getTopic(state: State): string {
  if (state.topic) return state.topic;
  const lastHuman = [...state.messages]
    .reverse()
    .find((m) => m._getType?.() === "human") as HumanMessage | undefined;
  const text =
    typeof lastHuman?.content === "string" ? lastHuman.content.trim() : "";
  return text || "General research topic";
}

/** 1) draftPlan: call your ResearchPlanner template + model, show plan, interrupt */
export function makeDraftPlan({ llm, logger }: Deps) {
  return async function draftPlan(state: State) {
    const topic = getTopic(state);
    const planner = new Prompts.ResearchPlanner();
    logger.info("Initializing planner...");
    // Ensure your prompt template is initialized
    const template = await planner.init();
    // Check template is ready
    if (!template) throw new Error("Prompt template not initialized.");
    // Create a chain that combines your prompt template + model
    const chain = template.pipe(llm);

    const ai = await chain.invoke({ topic }); // fills {topic} in your planner template
    const planText =
      typeof ai.content === "string" ? ai.content.trim() : "Plan unavailable.";

    const assistantMsg = new AIMessage({
      content:
        `Here's the plan I propose for **${topic}**:\n\n${planText}\n\n` +
        `**Reply "approve"** to start research, or tell me what to change.`,
    });

    return new Command({
      update: {
        messages: [...state.messages, assistantMsg],
        plan: planText,
        approved: undefined,
        topic,
      },
    });
  };
}
