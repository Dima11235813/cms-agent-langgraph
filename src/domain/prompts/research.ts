import {
  ChatPromptTemplate,
  Example,
  FewShotChatMessagePromptTemplate,
} from "@langchain/core/prompts";

export namespace Prompts {
  export class ResearchPlanner {
    PlannerSystem = `You are a research planner. Create a step-by-step plan to research the requested topic.`;
    PlannerUserPrompt = `Create a research plan for the topic: {topic}`;
    examples: Example[] = [
      {
        input: "Artificial Intelligence",
        output: `
1. Define Artificial Intelligence (AI) and its key concepts.
2. Explore the history and evolution of AI.
3. Identify major applications of AI in various industries.
4. Discuss ethical considerations and challenges in AI development.
5. Highlight future trends and advancements in AI technology.`,
      },
      {
        // fixed "intput" -> "input"
        input: `
System context: Prepare a case-study-of-case-studies for architects and engineers on scaling Node.js.

Data (tabular):
|Company|Challenge|Solutions|Results|
|---|---|---|---|
|Walmart|Legacy Java app choked at 20k req/s|Node.js microservices, full-stack JS, SSR|500M page views @1% CPU, +98% mobile conversions|
|Netflix|Slow backend & startup|NodeQuark gateway, async I/O, clustering, caching|70% faster start, 90%+ cost savings|
|NASA|Fragmented legacy DB slowed critical data|Node.js microservices, Docker, nightly sync|300% faster data access, improved safety|

Task: Synthesize key architectural lessons (microservices, async I/O, horizontal scaling, caching, clustering) into a single technical white paper.
`,
        output: `
(1) Analyze the provided case studies from Walmart, Netflix, and NASA to identify the common challenges, solutions, and key takeaways related to scalable architecture and Node.js.
(2) Research the specific technical concepts mentioned in the provided text, such as asynchronous I/O, event-driven architecture, and horizontal scaling, and find in-depth explanations on how they are implemented in Node.js for high-volume environments.
(3) Find additional case studies or technical deep-dives from other large-scale enterprises that have successfully used Node.js to build high-performance systems.
(4) Compare and contrast the architectural patterns, challenges, and solutions from the newly found case studies with those of Walmart, Netflix, and NASA to identify universal best practices for Node.js enterprise-level deployments.
(5) Investigate the role of complementary technologies in these successful deployments, including containerization, load balancing, API gateways, and caching strategies using tools like Redis or Memcached.
(6) Synthesize the findings into a comprehensive set of architectural blueprints and design patterns that system architects and software engineers can use to build similar scalable systems with Node.js.
        `,
      },
    ];
    template!: ChatPromptTemplate<any, any>;
    constructor() {}

    init = async (): Promise<ChatPromptTemplate<any, any>> => {
      const examplePrompt = ChatPromptTemplate.fromMessages([
        ["human", "{input}"],
        ["ai", "{output}"],
      ]);

      const fewShotPromptTemplate = new FewShotChatMessagePromptTemplate({
        examplePrompt,
        examples: this.examples,
        inputVariables: [],
      });

      const fewShotMessages = await fewShotPromptTemplate.formatMessages({});

      // Use your PlannerSystem + few-shot + your PlannerUserPrompt (not "{input}")
      this.template = ChatPromptTemplate.fromMessages([
        ["system", this.PlannerSystem],
        ...fewShotMessages,
        ["human", this.PlannerUserPrompt], // ← uses {topic}
      ]);

      return this.template;
    };
  }

  export class ResearchPrompts {
    ResearchSystem = `You are a research assistant. Provide key points and concepts about the requested topic.`;
    TestUserPrompt = `Provide a concise summary of the topic: {topic}`;
    template: ChatPromptTemplate<any, any>;
    constructor() {
      this.template = ChatPromptTemplate.fromMessages([
        ["system", this.ResearchSystem],
        ["user", this.TestUserPrompt], // uses {topic}
      ]);
    }
  }
}
