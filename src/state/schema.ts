import { BaseMessage, BaseMessageLike } from "@langchain/core/messages";
import { Annotation, messagesStateReducer } from "@langchain/langgraph";
import { Idea } from "../domain/dto/idea.js";

export const StateAnnotation = Annotation.Root({
  messages: Annotation<BaseMessage[], BaseMessageLike[]>({
    reducer: messagesStateReducer,
    default: () => [],
  }),
  // Simple overwrite fields: no config needed
  plan: Annotation<string | undefined>(),
  approved: Annotation<boolean | undefined>(),
  topic: Annotation<string | undefined>(),

  // Append-only array with a reducer
  researchNotes: Annotation<string[]>({
    default: () => [],
    reducer: (left, right) => [...left, ...right],
  }),

  ideas: Annotation<Idea[]>(),
  selectedIdeaId: Annotation<number | null>(),
  article: Annotation<string | undefined>(),
});

export type State = typeof StateAnnotation.State;
