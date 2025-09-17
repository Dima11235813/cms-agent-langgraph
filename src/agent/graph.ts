import { readFile } from "node:fs/promises";
/**
 * Starter LangGraph.js Template
 * Make this code your own!
*/
import { AIMessage, HumanMessage } from "@langchain/core/messages";
import { Command, StateGraph } from "@langchain/langgraph";
import { ChatOpenAI } from "@langchain/openai";
import { Prompts } from "../domain/prompts/research.js";
import { StateAnnotation } from "./state.js";
import { Nodes } from "../domain/plan/plan.model.js";
import { ArticleIdeasFromResearch } from "../domain/prompts/idea.js";
import { ArticleFromResearch } from "../domain/prompts/article.js";
// import OpenAI from "openai";

// ---- model (swap to your provider)
const llm = new ChatOpenAI({ model: "gpt-4o-mini" });

/** Extract a topic from state if not explicitly set */
function getTopic(state: typeof StateAnnotation.State): string {
  if (state.topic) return state.topic;
  const lastHuman = [...state.messages].reverse().find(m => m._getType?.() === "human") as HumanMessage | undefined;
  const text = typeof lastHuman?.content === "string" ? lastHuman.content.trim() : "";
  return text || "General research topic";
}

/** 1) draftPlan: call your ResearchPlanner template + model, show plan, interrupt */
export async function draftPlan(state: typeof StateAnnotation.State) {
  
  const topic = getTopic(state);
  const planner = new Prompts.ResearchPlanner();
  console.log("Initializing planner...");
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
      `Here’s the plan I propose for **${topic}**:\n\n${planText}\n\n` +
      `**Reply “approve”** to start research, or tell me what to change.`,
  });

  return new Command({
    update: {
      messages: [...state.messages, assistantMsg],
      plan: planText,
      approved: undefined,
      topic,
    },
  });
}

/** 2) confirmPlan: check user approval */
export async function confirmPlan(state: typeof StateAnnotation.State) {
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
      : "Noted. Tell me what you’d like changed, or say “approve.”",
  });

  // (Optional) If not approved and user provided edits, you could re-generate a revised plan here
  // by calling the planner chain again using the edit text as additional context.

  return {
    messages: [...state.messages, assistantMsg],
    approved,
  };
}



/**
 * 3) research
 * A placeholder research worker. Replace internals with your tools
 * (web search, RAG, APIs). Returns an AIMessage with findings and
 * can decide to loop for more research or let the router end.
 */
export async function research(state: typeof StateAnnotation.State) {
  // TODO: Plug in your real research pipeline here.
  // For now just pull in the research from markdown file from src/temp/research.md
  // or use a web search API to get real results.
  
  const tempResearchMarkdownFile = await readFile(
  new URL("../temp/research.md", import.meta.url),  // resolves correctly in ESM
  "utf8"                                            // ensure string, not Buffer
);

  const assistantMsg = new AIMessage({
    content:
      `**Initial Findings**\n${tempResearchMarkdownFile}\n\n` +
      `Would you like me to deepen research on any point? What would you like to do next.`,
  });

  return {
    messages: [...state.messages, assistantMsg],
  };
}

/** 4) ideateFromResearch
 * Step that takes the research and the topic and generates an array of strings, for ideas for articles
 * 
 * 
 */
export async function ideateFromResearch(state: typeof StateAnnotation.State) {
  const researchString = state.researchNotes.join("\n") || "No research notes available.";
  const template = new ArticleIdeasFromResearch(researchString).prompt;
  const ideasText = await llm.invoke(
  template
)

  const assistantMsg = new AIMessage({
    content:
      `Here are some article ideas based on the research:\n\n${ideasText.text}\n\n` +
      `You can now proceed to write an article based on these ideas.`,
  });

  // Parse ideas into an array, assuming they are numbered or bulleted
  const ideas = ideasText.text.split(/\n+/).map(line => line.replace(/^[-*]\s*/, '').trim()).filter(line => line);

  return new Command({
    update: {
      messages: [...state.messages, assistantMsg],
      ideas,
    },
  });
}

/** 5) pickIdeaGeneratedFromResearch
 * Step that picks one of the ideas from state. User at this point can either do new research, regenerate ideas with feedback or pick an idea to generate an article for.
 * 
*/
export async function pickIdeaGeneratedFromResearch(state: typeof StateAnnotation.State) {
  // Take user message to decide if they picked an idea, for now just check for a number, in the future do cosine similarity or embedding match
  const last = state.messages[state.messages.length - 1];
  const humanText =
    last?._getType?.() === "human" ? (last as HumanMessage).content : "";
    
  const ideas = state.ideas || [];
  if (ideas.length === 0) {
    const assistantMsg = new AIMessage({
      content: "No ideas available to pick from. Please generate ideas first.",
    });
    return {
      messages: [...state.messages, assistantMsg],
    };
  }

  // Simple number match for idea selection
  // Check for message, Property 'match' does not exist on type 'string | (MessageContentComplex | DataContentBlock)[]'.
  if (typeof humanText !== "string") {
    const assistantMsg = new AIMessage({
      content: `Please reply with the number of the idea you'd like to select (1-${ideas.length}).`,
    });
    return {
      messages: [...state.messages, assistantMsg],
    };
  }
  const match = humanText.match(/^\s*(\d+)\s*$/);

  /** If this gets a value then we should save it to selected idea in state */
  let selectedIdea: string | undefined;
  if (match) {
    const index = parseInt(match[1], 10) - 1; // Convert to zero-based index
    if (index >= 0 && index < ideas.length) {
      selectedIdea = ideas[index];
    }
  }

  if (!selectedIdea) {
    const assistantMsg = new AIMessage({
      content: `Please reply with the number of the idea you'd like to select (1-${ideas.length}).`,
    });
    return {
      messages: [...state.messages, assistantMsg],
    };
  }
  const assistantMsg = new AIMessage({
    content: `Great! You've selected the idea: "${selectedIdea}". Let's proceed to write an article based on this idea.`,
  });

  return {
    messages: [...state.messages, assistantMsg],
    selectedIdea,
  };
}


/** 6 writeArticleBasedOnIdeaAndResearch */
export async function writeArticle(state: typeof StateAnnotation.State) {
  const ideas = state.ideas || [];
  if (ideas.length === 0) {
    const assistantMsg = new AIMessage({
      content: "No ideas available to write an article. Please generate ideas first.",
    });
    return {
      messages: [...state.messages, assistantMsg],
    };
  }

  // Check state for selected idea, if not present just pick the first one
  let selectedIdea = ideas[0];
  if (state.selectedIdea) {
    selectedIdea = state.selectedIdea;
  }

  const assistantMsg = new AIMessage({
    content:
      `Starting to draft an article based on the idea: "${selectedIdea}".\n\n` +
      `*(Article drafting logic goes here...)*`,
  });

  const prompt = ArticleFromResearch.systemPrompt(
    selectedIdea,
    state.researchNotes.join("\n") || "No research notes available."
  );
  // Invoke with prompt directly
  const ai = await llm.invoke(
    prompt
  );
  // Validate ai.content is string
  if (typeof ai.content !== "string") {
    throw new Error("AI content is not a string.");
  }
  // Trim whitespace from the article content
  const articleText =
    typeof ai.content === "string" ? ai.content.trim() : "Article unavailable.";

  const articleMsg = new AIMessage({
    content: `Here is the drafted article based on the idea "${selectedIdea}":\n\n${articleText}`,
  });

  return new Command({
    update: {
      messages: [...state.messages, assistantMsg, articleMsg],
      article: articleText,
    },
  });
}

function routeAfterConfirm(state: typeof StateAnnotation.State) {
  return state.approved ? "research" : "draftPlan";
}

const builder = new StateGraph(StateAnnotation)
  .addNode("draftPlan", draftPlan)
  .addNode("confirmPlan", confirmPlan)
  .addNode("research", research)
  .addNode("ideateFromResearch", ideateFromResearch)
  .addNode("writeArticle", writeArticle)

  // linear spine
  .addEdge("__start__", "draftPlan")
  .addEdge("draftPlan", "confirmPlan")

   // single conditional based on human approval
  .addConditionalEdges("confirmPlan", routeAfterConfirm, ["research", "draftPlan"])

   // continue linear flow
  .addEdge("research", "ideateFromResearch")
  .addEdge("ideateFromResearch", "writeArticle")
  .addEdge("writeArticle", Nodes.END);

export const graph = builder.compile();
graph.name = "Research Planner (Human-in-the-Loop)";