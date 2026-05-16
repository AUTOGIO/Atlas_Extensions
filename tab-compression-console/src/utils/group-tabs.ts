import type { TabGroup, TabSnapshot } from "../types.js";
import { domainKeyFromUrl, pathHead } from "./normalize.js";

function dedupeByUrl(tabs: TabSnapshot[]): TabSnapshot[] {
  const seen = new Set<string>();
  const out: TabSnapshot[] = [];
  for (const t of tabs) {
    if (seen.has(t.url)) continue;
    seen.add(t.url);
    out.push(t);
  }
  return out;
}

function maxRecency(g: TabGroup): number {
  return Math.max(0, ...g.tabs.map((t) => t.lastAccessed ?? 0));
}

/**
 * Group by registrable-style domain + first URL path segment; sort tabs by recency.
 */
export function groupTabs(tabs: TabSnapshot[]): TabGroup[] {
  const rows = tabs.map((t) => ({
    tab: t,
    domain: domainKeyFromUrl(t.url),
    seg: pathHead(t.url),
  }));

  const m = new Map<string, TabSnapshot[]>();
  for (const r of rows) {
    const segLabel = r.seg === "" ? "/" : r.seg;
    const key = `${r.domain} · ${segLabel}`;
    const arr = m.get(key) ?? [];
    arr.push(r.tab);
    m.set(key, arr);
  }

  const groups: TabGroup[] = [...m.entries()].map(([key, tabList]) => ({
    key,
    domainKey: domainKeyFromUrl(tabList[0]?.url ?? ""),
    tabs: dedupeByUrl(
      [...tabList].sort((a, b) => (b.lastAccessed ?? 0) - (a.lastAccessed ?? 0))
    ),
  }));

  return groups.sort((a, b) => maxRecency(b) - maxRecency(a));
}
