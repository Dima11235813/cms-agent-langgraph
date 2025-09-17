

export class ArticleIdeasFromResearch{
    private systemPrompt = (
        research: string,
    ) =>  `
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
        `
    prompt: string

    constructor(research: string){
        this.prompt = this.systemPrompt(research)
    }
}
