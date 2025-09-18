import { describe, it, expect } from "@jest/globals";
import { route } from "../src/state/routing.js";
describe("Routers", () => {
  it("Test route", async () => {
    const mockState = {
      messages: [],
      plan: undefined,
      approved: undefined,
      topic: undefined,
      researchNotes: [],
      ideas: [],
      selectedIdea: undefined,
      article: undefined,
    };
    const res = route(mockState);
    expect(res).toEqual("draftPlan");
  }, 100_000);
});
