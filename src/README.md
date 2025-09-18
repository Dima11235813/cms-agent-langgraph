# Refactored LangGraph Application

This application has been refactored following the dependency injection pattern outlined in `proj-mgmt/di.md`.

## Architecture Overview

The application now follows a clean dependency injection pattern where:

1. **Each node is a factory function** that accepts dependencies and returns a node handler
2. **Dependencies are created once** in the composition layer (`src/app/buildGraph.ts`)
3. **No hidden globals** - all dependencies are explicitly injected
4. **Easy to test** - each node can be tested in isolation with mock dependencies

## Directory Structure

```
src/
├── app/                    # Application composition layer
│   ├── buildGraph.ts      # Main graph assembly with DI
│   ├── config.ts          # Environment configuration
│   ├── deps.ts            # Dependency interfaces
│   └── logger.ts          # Logger factory
├── nodes/                 # Individual node implementations
│   ├── draftPlan.ts      # Research plan drafting
│   ├── confirmPlan.ts    # Plan approval handling
│   ├── research.ts       # Research execution
│   ├── ideateFromResearch.ts # Idea generation
│   └── writeArticle.ts  # Article writing
├── state/                 # State management
│   ├── schema.ts         # State annotation and types
│   └── routing.ts        # Routing logic
├── vendors/              # External service factories
│   └── openai.ts         # OpenAI LLM factory
└── index.ts              # Application entry point
```

## Key Benefits

### 1. Testability

Each node can be tested in isolation with mock dependencies:

```typescript
const fakeLlm = {
  async invoke() {
    return { content: "mock" };
  },
} as any;
const noopLogger = { debug() {}, info() {}, warn() {}, error() {} };
const node = makeConfirmPlan({ llm: fakeLlm, logger: noopLogger });
```

### 2. Composability

Dependencies are injected at the composition layer, making it easy to:

- Swap different LLM providers
- Add new services (embeddings, retrievers, etc.)
- Configure different models for different nodes

### 3. Observability

Centralized logging through the injected logger makes it easy to:

- Add structured logging
- Switch to different logging backends
- Add tracing and metrics

### 4. Environment-driven Configuration

Configuration is validated and centralized, making it easy to:

- Switch between development/production environments
- A/B test different models
- Manage API keys securely

## Usage

The application entry point is `src/index.ts`, which exports the compiled graph:

```typescript
import { graph } from "./src/index.js";
const result = await graph.invoke({
  messages: [new HumanMessage("Research AI trends")],
});
```

## Testing

Run tests with:

```bash
npm test          # Unit tests
npm run test:int  # Integration tests
```

The unit tests demonstrate how individual nodes can be tested in isolation with mock dependencies.
