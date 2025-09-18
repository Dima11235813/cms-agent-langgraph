import { ChatPromptTemplate } from "@langchain/core/prompts";
import { StructuredOutputParser } from "@langchain/core/output_parsers";
import { z } from "zod";

// Zod schema for type safety
export const IdeaSchema = z.object({
  id: z.number(),
  title: z.string(),
  category: z.string(),
  description: z.string()
});

export type Idea = z.infer<typeof IdeaSchema>;

// Schema for array of ideas - simplified to avoid TypeScript issues
export const IdeasArraySchema = z.array(z.object({
  id: z.number(),
  title: z.string(),
  category: z.string(),
  description: z.string()
}));

export type IdeasArray = z.infer<typeof IdeasArraySchema>;

// Structured output parser - using type assertion to work around TypeScript issues
export const IdeasParser = StructuredOutputParser.fromZodSchema(z.object({
  ideas: IdeasArraySchema
}) as any);

// Prompt template following the guide
export const ArticleIdeasFromResearchPrompt = ChatPromptTemplate.fromMessages([
  [
    "system",
    `You are an expert content strategist for LearnInternetGrow.com.
    Generate SEO-optimized article ideas that are entertaining and informative.

    Research content to base ideas on:
    {research}

    Categories to consider:
    - Books
    - Search
    - Learn
    - Create
    - Share
    - Measure
    - Secure

    Only include ideas that fit the research content. Skip categories that don't apply.

    {format_instructions}`
  ],
  [
    "user",
    "Using this research:\n\n{research}\n\nGenerate article ideas that fit the categories above."
  ]
]);

//TODO for use later with mock data env flag, to avoid llm call
export const exampleIdea: Idea = {
  id: 1,
  title: "10 Best Practices for Securing Your Online Accounts",
  category: "Secure",
  description:
    "An article that outlines the top 10 strategies for keeping your online accounts safe from hackers and unauthorized access.",
};
