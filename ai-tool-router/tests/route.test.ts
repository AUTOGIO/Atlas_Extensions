import { describe, expect, it } from "vitest";
import { defaultRoute, primaryMixCount, routeWithOverrides } from "../src/routing";
import type { OverrideRule } from "../src/types";

describe("routing", () => {
  it("counts primary lanes", () => {
    expect(
      primaryMixCount({ coding: true, research: true, localAutomation: false })
    ).toBe(2);
    expect(primaryMixCount({ coding: false, research: false, localAutomation: false })).toBe(0);
  });

  it("flags mixed workloads as split", () => {
    const decision = defaultRoute({
      coding: true,
      research: true,
      localAutomation: false,
      architectureHeavy: false,
    });
    expect(decision.tool).toBe("split");
  });

  it("routes solitary coding to Cursor unless architecture-heavy", () => {
    expect(
      defaultRoute({
        coding: true,
        research: false,
        localAutomation: false,
        architectureHeavy: false,
      }).tool
    ).toBe("cursor");
    expect(
      defaultRoute({
        coding: true,
        research: false,
        localAutomation: false,
        architectureHeavy: true,
      }).tool
    ).toBe("claude");
  });

  it("prioritizes custom overrides ahead of defaults", () => {
    const rules: OverrideRule[] = [
      {
        id: "t",
        label: "Force perplexity coding",
        coding: true,
        research: null,
        localAutomation: null,
        architectureHeavy: null,
        tool: "perplexity",
      },
    ];

    expect(
      routeWithOverrides(rules, {
        coding: true,
        research: false,
        localAutomation: false,
        architectureHeavy: false,
      }).tool
    ).toBe("perplexity");
  });

  it("routes research-only workloads to perplexity", () => {
    expect(
      defaultRoute({
        coding: false,
        research: true,
        localAutomation: false,
        architectureHeavy: false,
      }).tool
    ).toBe("perplexity");
  });

  it("defaults to chatgpt when no lane is active", () => {
    expect(
      defaultRoute({
        coding: false,
        research: false,
        localAutomation: false,
        architectureHeavy: false,
      }).tool
    ).toBe("chatgpt");
  });
});
