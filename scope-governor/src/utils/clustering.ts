import type { ResearchCluster, TabSnapshot } from "../types.js";
import { areRelatedTabs } from "./similarity.js";

const MAX_SNAPSHOTS_PER_CLUSTER = 32;
const MAX_CLUSTERS = 24;
const MAX_CLUSTER_AGE_MS = 1000 * 60 * 60 * 6;

function newClusterId(): string {
  return `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function mergeTabIntoClusters(
  tab: TabSnapshot,
  clusters: ResearchCluster[],
  now: number
): ResearchCluster[] {
  const related: ResearchCluster[] = [];
  const rest: ResearchCluster[] = [];
  for (const c of clusters) {
    if (now - c.updatedAt > MAX_CLUSTER_AGE_MS) continue;
    const member = c.snapshots.some((s) => areRelatedTabs(s, tab));
    if (member) related.push(c);
    else rest.push(c);
  }

  if (related.length === 0) {
    const fresh: ResearchCluster = {
      id: newClusterId(),
      memberTabIds: [tab.tabId],
      snapshots: [tab],
      createdAt: now,
      updatedAt: now,
    };
    return trimClusterList([fresh, ...rest]);
  }

  const merged: ResearchCluster = {
    id: related[0]?.id ?? newClusterId(),
    memberTabIds: [],
    snapshots: [],
    createdAt: Math.min(...related.map((c) => c.createdAt)),
    updatedAt: now,
  };
  const seenTabs = new Set<number>();
  for (const c of related) {
    for (const id of c.memberTabIds) {
      seenTabs.add(id);
    }
    for (const s of c.snapshots) {
      merged.snapshots.push(s);
    }
  }
  seenTabs.add(tab.tabId);
  merged.memberTabIds = [...seenTabs];
  merged.snapshots.push(tab);
  merged.snapshots = dedupeSnapshotsByTab(merged.snapshots);
  merged.snapshots = merged.snapshots.slice(-MAX_SNAPSHOTS_PER_CLUSTER);

  return trimClusterList([merged, ...rest]);
}

function dedupeSnapshotsByTab(snapshots: TabSnapshot[]): TabSnapshot[] {
  const byTab = new Map<number, TabSnapshot>();
  for (const s of snapshots) {
    const prev = byTab.get(s.tabId);
    if (!prev) {
      byTab.set(s.tabId, { ...s });
      continue;
    }
    byTab.set(s.tabId, {
      ...s,
      openedAt: Math.min(prev.openedAt, s.openedAt),
      titleTokens: [...new Set([...prev.titleTokens, ...s.titleTokens])].slice(0, 48),
      pathTokens: [...new Set([...prev.pathTokens, ...s.pathTokens])].slice(0, 48),
    });
  }
  return [...byTab.values()];
}

function trimClusterList(list: ResearchCluster[]): ResearchCluster[] {
  return list.sort((a, b) => b.updatedAt - a.updatedAt).slice(0, MAX_CLUSTERS);
}

export function removeTabFromClusters(tabId: number, clusters: ResearchCluster[]): ResearchCluster[] {
  return clusters
    .map((c) => ({
      ...c,
      memberTabIds: c.memberTabIds.filter((id) => id !== tabId),
      snapshots: c.snapshots.filter((s) => s.tabId !== tabId),
    }))
    .filter((c) => c.memberTabIds.length > 0);
}

export function largestClusterUniqueTabsInWindow(
  clusters: ResearchCluster[],
  windowMs: number,
  now: number
): { count: number; clusterId?: string } {
  let best = 0;
  let bestId: string | undefined;
  for (const c of clusters) {
    const n = countUniqueTabsInWindowForCluster(c, windowMs, now);
    if (n > best) {
      best = n;
      bestId = c.id;
    }
  }
  return { count: best, clusterId: bestId };
}

export function countUniqueTabsInWindowForCluster(
  cluster: ResearchCluster | undefined,
  windowMs: number,
  now: number
): number {
  if (!cluster) return 0;
  const seen = new Set<number>();
  for (const s of cluster.snapshots) {
    if (now - s.openedAt <= windowMs) seen.add(s.tabId);
  }
  return seen.size;
}
