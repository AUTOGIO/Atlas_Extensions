import { describe, expect, it } from "vitest";
import { domainKeyFromUrl, hostnameKey, stripHashAndNormalize, tokenize } from "../src/utils/normalize";

describe("normalize", () => {
  it("strips hash from urls", () => {
    expect(stripHashAndNormalize("https://ex.com/path#frag")).toBe("https://ex.com/path");
  });

  it("computes hostname key", () => {
    expect(hostnameKey("https://WWW.Ex.Com/x")).toBe("ex.com");
  });

  it("approximates registrable domain", () => {
    expect(domainKeyFromUrl("https://www.foo.co.uk/a")).toBe("foo.co.uk");
    expect(domainKeyFromUrl("https://a.b.example.com")).toBe("example.com");
  });

  it("tokenizes titles", () => {
    const t = tokenize("PostgreSQL vs MySQL — benchmarks (2026)");
    expect(t.some((x) => x.includes("postgresql") || x === "postgresql")).toBe(true);
  });
});
