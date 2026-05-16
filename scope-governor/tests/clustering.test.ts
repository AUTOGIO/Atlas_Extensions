import { describe, expect, it } from "vitest";
import {
  countUniqueTabsInWindowForCluster,
  largestClusterUniqueTabsInWindow,
  mergeTabIntoClusters,
} from "../src/utils/clustering";
import type { TabSnapshot } from "../src/types";

function snap(partial: Partial<TabSnapshot> & Pick<TabSnapshot, "tabId" | "url">): TabSnapshot {
  const url = partial.url;
  return {
    windowId: partial.windowId ?? 1,
    title: partial.title ?? "",
    openerTabId: partial.openerTabId,
    incognito: partial.incognito ?? false,
    normalizedUrl: partial.normalizedUrl ?? url,
    domainKey: partial.domainKey ?? "example.com",
    titleTokens: partial.titleTokens ?? [],
    pathTokens: partial.pathTokens ?? [],
    openedAt: partial.openedAt ?? 0,
    ...partial,
    url,
  };
}

describe("clustering", () => {
  it("counts unique tabs in time window", () => {
    const now = 1_000_000;
    const windowMs = 15 * 60_000;
    const cluster = mergeTabIntoClusters(
      snap({ tabId: 1, url: "https://a.example.com/1", openedAt: now - 60_000 }),
      [],
      now
    )[0]!;

    const c2 = mergeTabIntoClusters(
      snap({ tabId: 2, url: "https://a.example.com/2", openedAt: now - 120_000 }),
      cluster ? [cluster] : [],
      now
    )[0]!;

    expect(countUniqueTabsInWindowForCluster(c2, windowMs, now)).toBe(2);
  });

  it("does not count duplicate navigations as multiple tabs when ids match", () => {
    const now = 2_000_000;
    const windowMs = 15 * 60_000;
    let clusters = mergeTabIntoClusters(
      snap({
        tabId: 10,
        url: "https://site.test/a",
        openedAt: now - 1000,
        domainKey: "site.test",
        titleTokens: ["rust", "async"],
        pathTokens: ["a"],
      }),
      [],
      now
    );
    clusters = mergeTabIntoClusters(
      snap({
        tabId: 10,
        url: "https://site.test/b",
        openedAt: now,
        domainKey: "site.test",
        titleTokens: ["rust", "book"],
        pathTokens: ["b"],
      }),
      clusters,
      now
    );
    const c = clusters[0]!;
    expect(c.snapshots.length).toBe(1);
    expect(countUniqueTabsInWindowForCluster(c, windowMs, now)).toBe(1);
  });

  it("selects largest cluster by unique tab ids", () => {
    const now = 5_000_000;
    const windowMs = 60_000;
    const a = snap({ tabId: 1, url: "https://x.test/1", openedAt: now - 1000, domainKey: "x.test" });
    const b = snap({ tabId: 2, url: "https://x.test/2", openedAt: now - 2000, domainKey: "x.test" });
    const c = snap({ tabId: 3, url: "https://other.test/1", openedAt: now - 500, domainKey: "other.test" });

    let clusters = mergeTabIntoClusters(a, [], now);
    clusters = mergeTabIntoClusters(b, clusters, now);
    clusters = mergeTabIntoClusters(c, clusters, now);

    const { count, clusterId } = largestClusterUniqueTabsInWindow(clusters, windowMs, now);
    expect(count).toBeGreaterThanOrEqual(2);
    expect(clusterId).toBeTruthy();
  });
});
