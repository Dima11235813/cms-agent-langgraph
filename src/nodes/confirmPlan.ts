import { AIMessage, HumanMessage } from "@langchain/core/messages";
import { Deps } from "../app/deps.js";
import { State } from "../state/schema.js";


/** 2) confirmPlan: check user approval TODO Add Human-in-the-loop review
 * 
*/
export function makeConfirmPlan({ logger }: Deps) {
  return async function confirmPlan(state: State) {
    logger.info("confirmPlan:start");
    const last = state.messages[state.messages.length - 1];
    const humanText =
      last?._getType?.() === "human" ? (last as HumanMessage).content : "";

    const approved =
      typeof humanText === "string" &&
      /(^|\b)(approve|approved|yes|yep|go ahead|looks good)(\b|$)/i.test(
        humanText,
      );

    const assistantMsg = new AIMessage({
      content: approved
        ? "✅ Approved. Kicking off research…"
        : 'Noted. Tell me what you\'d like changed, or say "approve."',
    });

    // (Optional) If not approved and user provided edits, you could re-generate a revised plan here
    // by calling the planner chain again using the edit text as additional context.

    return {
      messages: [...state.messages, assistantMsg],
      approved,
    };
  };
}
