import { describe, expect, it } from "vitest";
import { isInjectableWebUrl } from "../src/utils/url-guard";

describe("permission / injection guard", () => {
  it("allows http(s) pages", () => {
    expect(isInjectableWebUrl("https://chatgpt.com/c/abc")).toBe(true);
  });

  it("blocks internal and non-web URLs", () => {
    expect(isInjectableWebUrl("chrome://extensions")).toBe(false);
    expect(isInjectableWebUrl("about:blank")).toBe(false);
    expect(isInjectableWebUrl("file:///tmp/x")).toBe(false);
  });
});
