import { describe, expect, it } from "vitest";
import { classifySite, isSupportedAiPage } from "../src/utils/sites";

describe("AI site classification", () => {
  it("recognizes ChatGPT hosts", () => {
    expect(classifySite("https://chatgpt.com/c/abc")).toBe("chatgpt");
    expect(classifySite("https://chat.openai.com/")).toBe("chatgpt");
  });

  it("recognizes Claude and Gemini", () => {
    expect(classifySite("https://claude.ai/chat")).toBe("claude");
    expect(classifySite("https://gemini.google.com/app")).toBe("gemini");
  });

  it("flags unsupported pages", () => {
    expect(isSupportedAiPage("https://example.com")).toBe(false);
    expect(classifySite(undefined)).toBe("unsupported");
  });

  it("detects Grok on x.com heuristically", () => {
    expect(classifySite("https://x.com/i/grok")).toBe("grok");
    expect(classifySite("https://grok.com/")).toBe("grok");
  });
});
