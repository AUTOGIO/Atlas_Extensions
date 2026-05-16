import type { TabSnapshot } from "../types.js";

export function jaccard(a: string[], b: string[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  const setA = new Set(a);
  const setB = new Set(b);
  let inter = 0;
  for (const x of setA) {
    if (setB.has(x)) inter += 1;
  }
  const union = setA.size + setB.size - inter;
  return union === 0 ? 0 : inter / union;
}

const TITLE_SIM_THRESHOLD = 0.22;
const PATH_SIM_THRESHOLD = 0.32;

export function areRelatedTabs(a: TabSnapshot, b: TabSnapshot): boolean {
  if (a.tabId === b.tabId) return true;
  if (a.normalizedUrl === b.normalizedUrl) return true;
  if (a.domainKey && a.domainKey === b.domainKey) return true;
  const titleSim = jaccard(a.titleTokens, b.titleTokens);
  if (titleSim >= TITLE_SIM_THRESHOLD) return true;
  const pathSim = jaccard(a.pathTokens, b.pathTokens);
  if (pathSim >= PATH_SIM_THRESHOLD && a.domainKey === b.domainKey) return true;
  if (
    (a.openerTabId !== undefined && a.openerTabId === b.tabId) ||
    (b.openerTabId !== undefined && b.openerTabId === a.tabId)
  ) {
    return titleSim >= 0.12 || pathSim >= 0.18 || a.domainKey === b.domainKey;
  }
  return false;
}
