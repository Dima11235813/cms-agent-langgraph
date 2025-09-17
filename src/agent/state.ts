import { BaseMessage, BaseMessageLike } from "@langchain/core/messages";
import { Annotation, messagesStateReducer } from "@langchain/langgraph";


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

  ideas: Annotation<string[]>(),
  selectedIdea: Annotation<string | undefined>(),
  article: Annotation<string | undefined>(),
});
