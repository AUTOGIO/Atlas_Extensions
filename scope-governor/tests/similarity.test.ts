import { describe, expect, it } from "vitest";
import { areRelatedTabs } from "../src/utils/similarity";
import type { TabSnapshot } from "../src/types";

import { stripHashAndNormalize } from "../src/utils/normalize";

const base = (over: Partial<TabSnapshot>): TabSnapshot => {
  const merged: TabSnapshot = {
    tabId: 1,
    windowId: 1,
    url: "https://docs.lang.test/intro",
    title: "Lang docs intro",
    openedAt: 0,
    incognito: false,
    normalizedUrl: "https://docs.lang.test/intro",
    domainKey: "lang.test",
    titleTokens: ["lang", "docs", "intro"],
    pathTokens: ["intro"],
    ...over,
  };
  if (over.url !== undefined) {
    merged.normalizedUrl = over.normalizedUrl ?? stripHashAndNormalize(over.url);
  }
  return merged;
};

describe("similarity", () => {
  it("relates same domain and similar title tokens", () => {
    const a = base({ tabId: 1 });
    const b = base({
      tabId: 2,
      url: "https://docs.lang.test/advanced",
      title: "Lang docs advanced topics",
      normalizedUrl: "https://docs.lang.test/advanced",
      titleTokens: ["lang", "docs", "advanced", "topics"],
      pathTokens: ["advanced"],
    });
    expect(areRelatedTabs(a, b)).toBe(true);
  });

  it("does not relate unrelated domains with dissimilar tokens", () => {
    const a = base({
      tabId: 1,
      url: "https://foo.test/a",
      domainKey: "foo.test",
      titleTokens: ["cats"],
      pathTokens: ["kitten"],
    });
    const b = base({
      tabId: 2,
      url: "https://bar.test/b",
      domainKey: "bar.test",
      titleTokens: ["dogs"],
      pathTokens: ["puppy"],
    });
    expect(areRelatedTabs(a, b)).toBe(false);
  });
});
