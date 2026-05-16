import { describe, expect, it } from "vitest";
import {
  blankChecklist,
  buildMarkdown,
  executionGuardMessage,
  sanitizeChecklist,
  storageKey,
} from "../src/checklist-model";

describe("execution checklist helpers", () => {
  it("builds stable storage keys", () => {
    expect(storageKey("chatgpt.com")).toContain("chatgpt.com");
  });

  it("renders markdown export", () => {
    const md = buildMarkdown("example.com", {
      ...blankChecklist(),
      objective: "Ship widget",
      mve: "Single API call",
      risk: "Auth gaps",
      nextStep: "Write contract test",
      stopCondition: "Green CI",
      redesignMode: false,
      collapsed: false,
    });

    expect(md).toContain("Ship widget");

    expect(md).toContain("Stop condition:");
  });

  it("sanitizes partial records", () => {
    expect(sanitizeChecklist({ objective: 123 as unknown as string }).objective).toBe("123");
  });

  it("shows guard when redesigning without execution lanes", () => {
    expect(
      executionGuardMessage({
        ...blankChecklist(),
        redesignMode: true,
      }),
    ).not.toBeNull();
  });

  it("clears guard when prerequisites filled", () => {
    const snap = blankChecklist();
    snap.objective = "o";
    snap.mve = "m";
    snap.nextStep = "n";
    snap.redesignMode = true;
    expect(executionGuardMessage(snap)).toBeNull();
  });
});
