export class ArticleFromResearch {
  static readonly systemPrompt = (research: string, title: string) => `
        Using this research
        <research>
        ${research}
        </research>
        Let's now write an educational and entertaining article called
        <title>
        ${title}
        </title>
        for LearnInternetGrow.com 
        
        Write an article that is SEO optimized
        
        The article should go in depth and reference lots of sources from the provided research as it's important to State interesting facts that will solidify the knowledge in the reader's mind. 
        
        It's important that our article mentions facts from the sources.
        
        That way at the end of the article we can have a list of sources with a heading 2 resources title with a list that link to the sources we found.
        
        This will make the article more credible and trustworthy.
        
        The tone of the article should start very enthusiastic and positive, and grab the readers attention with a visual and memorable attention getter.
        
        Then we should as the article proceeds, it becomes more educational while maintaining an entertaining tone.
        
        Throughout the article it should mention clear and concise introduction that explains what the recommended produts is and how they work.
        
        Then at the end of the article we should have a heading 2 further reading section that links to the sources we found.
        
        Please recommend relevant books/products from amazon.
         `;
}
