export enum Nodes {
  START = "__start__",
  draftPlan = "draftPlan",
  confirmPlan = "confirmPlan",
  research = "research",
  ideateFromResearch = "ideateFromResearch",
  selectIdea = "selectIdea",
  writeArticle = "writeArticle",
  titleIdea = "titleIdea",
  END = "__end__",
}

// exclude start
export type NodeNamesExcludingState = Exclude<Nodes, "__start__">;