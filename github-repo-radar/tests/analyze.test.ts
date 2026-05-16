import { describe, expect, it } from "vitest";
import {
  TRACKED_FILES,
  buildSignals,
  compileAuditPrompt,
  parseGithubRepoPath,
} from "../src/analyze";

describe("github repo analyzer", () => {
  it("parses owner/repo tuples", () => {
    expect(parseGithubRepoPath("/openai/frontier-eval/tree/main/foo")).toEqual({
      owner: "openai",
      repo: "frontier-eval",
    });
  });

  it("signals python when manifest names appear", () => {
    const signal = buildSignals(["requirements.txt", "README.md"], "service written in pandas");
    expect(signal.languageFrameworkGuess.toLowerCase()).toContain("python");
    expect(signal.risks.length).toBeGreaterThanOrEqual(0);
  });

  it("mentions repo identity inside audit prompts", () => {
    const body = compileAuditPrompt({
      owner: "corp",
      repo: "payments",
      url: "https://github.com/corp/payments",
      readme: "hello world",
      files: [...TRACKED_FILES].slice(0, 2),
      languages: ["TypeScript"],
      signals: buildSignals([], ""),
    });

    expect(body).toContain("corp/payments");
    expect(body).toContain(AUDIT_SNIPPET);
  });
});

const AUDIT_SNIPPET = "architecture, stack";
