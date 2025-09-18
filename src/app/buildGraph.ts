import { StateGraph } from "@langchain/langgraph";
import { makeDraftPlan } from "../nodes/draftPlan.js";
// import { makeConfirmPlan } from "../nodes/confirmPlan.js";
import { makeResearch } from "../nodes/research.js";
import { makeIdeateFromResearch } from "../nodes/ideateFromResearch.js";
import { selectIdeaInterupt } from "../nodes/selectIdeaInterupt.js";
import { makeWriteArticle } from "../nodes/writeArticle.js";
import { StateAnnotation } from "../state/schema.js";
import { routeAfterIdeas } from "../state/routing.js";
import { Nodes } from "../domain/plan/plan.model.js";
import { Deps } from "./deps.js";

export function buildGraph(deps:Deps) {

  const builder = new StateGraph(StateAnnotation)
    // nodes
    .addNode(Nodes.draftPlan, makeDraftPlan(deps))
    // .addNode(Nodes.confirmPlan, makeConfirmPlan(deps))
    .addNode(Nodes.research, makeResearch(deps))
    .addNode(Nodes.ideateFromResearch, makeIdeateFromResearch(deps))
    .addNode(Nodes.selectIdea, selectIdeaInterupt)
    .addNode(Nodes.writeArticle, makeWriteArticle(deps))

    // linear spine
    .addEdge(Nodes.START, Nodes.draftPlan)
    .addEdge(Nodes.draftPlan, Nodes.research)
    // .addEdge(Nodes.draftPlan, Nodes.confirmPlan)
    .addEdge(Nodes.research, Nodes.ideateFromResearch)
    .addEdge(Nodes.ideateFromResearch, Nodes.selectIdea)
    .addEdge(Nodes.writeArticle, Nodes.END)

    // conditionals
    // .addConditionalEdges(
    //   Nodes.confirmPlan,
    //   routeAfterConfirm, // approve or revise
    //   [Nodes.research, Nodes.draftPlan],
    // )

    .addConditionalEdges(
      Nodes.selectIdea,
      routeAfterIdeas(deps),
      [
        Nodes.writeArticle,
        Nodes.ideateFromResearch,
      ],
    );

  return builder;
}
