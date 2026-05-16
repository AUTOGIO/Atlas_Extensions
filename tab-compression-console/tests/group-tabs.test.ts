import { describe, expect, it } from "vitest";
import { groupTabs } from "../src/utils/group-tabs";
import type { TabSnapshot } from "../src/types";

describe("tab grouping", () => {
  it("clusters by domain and path head", () => {
    const tabs: TabSnapshot[] = [
      {
        tabId: 1,
        title: "A",
        url: "https://docs.example.com/guide/intro",
        lastAccessed: 100,
      },
      {
        tabId: 2,
        title: "B",
        url: "https://docs.example.com/guide/advanced",
        lastAccessed: 90,
      },
      {
        tabId: 3,
        title: "Other",
        url: "https://other.test/x",
        lastAccessed: 80,
      },
    ];
    const g = groupTabs(tabs);
    expect(g.length).toBeGreaterThanOrEqual(2);
    const keys = g.map((x) => x.key);
    expect(keys.some((k) => k.includes("example.com"))).toBe(true);
  });
});
