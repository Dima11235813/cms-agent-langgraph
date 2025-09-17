import { ChatOpenAI, ChatOpenAICallOptions } from "@langchain/openai";

enum AvailableModels {
  GPT_4o = "gpt-4o-mini",
  GPT_4 = "gpt-4",
}
export class Models {
  llmModel: ChatOpenAI<ChatOpenAICallOptions>;
  constructor() {
    this.llmModel = new ChatOpenAI({
      model: AvailableModels.GPT_4o,
      apiKey: process.env.OPENAI_API_KEY,
    });
  }
  testModel() {
    return this.llmModel;
  }
}
