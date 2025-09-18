import { Idea } from "../dto/idea.js";

export class ArticleIdeasFromResearch {
  private systemPrompt = (research: string) => `
    Using this research

    ${research}

    let's come up with a list of SEO optimized titles for articles that are entertaining and informative.

    We'll want to come up with one fitting each of the following catogories for the site LearnInternetGrow.com:

    * Books
    * Search
    * Learn
    * Create
    * Share
    * Measure
    * Secure

    If the research content does not fit a category, please skip that category.

    Only output JSON in the format below, with no other commentary:
    
    [
      {
        "id": 1,
        "title": "Title of the article",
        "category": "One of the categories above",
        "description": "A short description of what the article would cover"
      },
      {
        "id": 2,
        "title": "Title of the article",
        "category": "One of the categories above",
        "description": "A short description of what the article would cover"
      }
    ]

    Make sure each id is unique and starts at 1 and increments by 1 for each idea.
    Make sure titles are catchy and informative.
    Make sure descriptions are concise but descriptive.
    VERY IMPORTANT: Only output a JSON string that starts with [{ and ends with }]
        `;
  prompt: string;

  //TODO for use later with mock data env flag, to avoid llm call
  static readonly exampleIdea: Idea = {
    id: 1,
    title: "10 Best Practices for Securing Your Online Accounts",
    category: "Secure",
    description:
      "An article that outlines the top 10 strategies for keeping your online accounts safe from hackers and unauthorized access.",
  };

  constructor(research: string) {
    this.prompt = this.systemPrompt(research);
  }
}
