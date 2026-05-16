import type { TabGroup, TabSnapshot } from "../types.js";

export function formatSnapshotFilename(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const y = date.getFullYear();
  const mo = pad(date.getMonth() + 1);
  const d = pad(date.getDate());
  const h = pad(date.getHours());
  const mi = pad(date.getMinutes());
  return `${y}-${mo}-${d}_${h}-${mi}-research-snapshot.md`;
}

export function buildMarkdown(groups: TabGroup[], allTabs: TabSnapshot[]): string {
  const lines: string[] = [
    "# Research Snapshot",
    "",
    "Objective:",
    "",
    "Active tabs:",
  ];

  for (const g of groups) {
    lines.push(`- **${g.key}** (${g.tabs.length})`);
    for (const t of g.tabs) {
      lines.push(`  - ${t.title} — ${t.url}`);
    }
  }

  if (allTabs.length && !groups.length) {
    for (const t of allTabs) {
      lines.push(`- ${t.title} — ${t.url}`);
    }
  }

  lines.push(
    "",
    "Key links:",
    ""
  );
  const links = allTabs.slice(0, 24).map((t) => `- ${t.url}`);
  lines.push(...(links.length ? links : ["- "]));

  lines.push(
    "",
    "Decision needed:",
    "",
    "Next action:",
    "",
    "Stop condition:",
    ""
  );

  return lines.join("\n");
}
