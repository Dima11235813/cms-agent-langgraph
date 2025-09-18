import { describe, it, expect } from "@jest/globals";
import { buildGraph } from "../src/app/buildGraph";

describe("BuildGraph", () => {
  it("should build graph without errors", () => {
    const builder = buildGraph();
    expect(builder).toBeDefined();
    expect(typeof builder).toBe("object");
  });
});
