import { describe, it, expect } from "@jest/globals";
import { makeConfirmPlan } from "../../src/nodes/confirmPlan";
import { HumanMessage } from "@langchain/core/messages";

const noopLogger = { debug() {}, info() {}, warn() {}, error() {} };
const fakeLlm = {
  async invoke() {
    return { content: "Mock response" };
  },
} as any;

describe("ConfirmPlan Node", () => {
  it("should approve when user says approve", async () => {
    const confirmPlan = makeConfirmPlan({ llm: fakeLlm, logger: noopLogger });

    const mockState = {
      messages: [new HumanMessage({ content: "approve" })],
      plan: "Test plan",
      approved: undefined,
      topic: "Test topic",
      researchNotes: [],
      ideas: [],
      selectedIdea: undefined,
      article: undefined,
    };

    const result = await confirmPlan(mockState);

    expect(result.approved).toBe(true);
    expect(result.messages).toHaveLength(2);
    expect(result.messages[1].content).toContain("✅ Approved");
  });

  it("should not approve when user says no", async () => {
    const confirmPlan = makeConfirmPlan({ llm: fakeLlm, logger: noopLogger });

    const mockState = {
      messages: [new HumanMessage({ content: "no, I don't like this plan" })],
      plan: "Test plan",
      approved: undefined,
      topic: "Test topic",
      researchNotes: [],
      ideas: [],
      selectedIdea: undefined,
      article: undefined,
    };

    const result = await confirmPlan(mockState);

    expect(result.approved).toBe(false);
    expect(result.messages).toHaveLength(2);
    expect(result.messages[1].content).toContain(
      "Noted. Tell me what you'd like changed",
    );
  });
});
