import { describe, expect, it } from "vitest";
import { buildMarkdown, formatSnapshotFilename } from "../src/utils/markdown";
import type { TabGroup, TabSnapshot } from "../src/types";

describe("markdown snapshot", () => {
  it("uses the template headings", () => {
    const groups: TabGroup[] = [
      {
        key: "example.com · docs",
        domainKey: "example.com",
        tabs: [{ tabId: 1, title: "T", url: "https://example.com/docs" }],
      },
    ];
    const all: TabSnapshot[] = groups[0]!.tabs;
    const md = buildMarkdown(groups, all);
    expect(md).toContain("# Research Snapshot");
    expect(md).toContain("Active tabs:");
    expect(md).toContain("Key links:");
    expect(md).toContain("Decision needed:");
    expect(md).toContain("Next action:");
    expect(md).toContain("Stop condition:");
  });

  it("formats filename with local-ish timestamp pattern", () => {
    const s = formatSnapshotFilename(new Date(Date.UTC(2026, 4, 16, 8, 7, 0)));
    expect(s).toMatch(/^\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-research-snapshot\.md$/);
  });
});
