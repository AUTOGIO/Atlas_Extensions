import type { ScopeGovernorSettings, SessionMetadata } from "./types.js";
import { DEFAULT_SETTINGS, STORAGE_KEYS } from "./types.js";

export async function loadSettings(): Promise<ScopeGovernorSettings> {
  const raw = await chrome.storage.local.get(STORAGE_KEYS.settings);
  const v = raw[STORAGE_KEYS.settings] as Partial<ScopeGovernorSettings> | undefined;
  if (!v) return { ...DEFAULT_SETTINGS };
  return {
    ...DEFAULT_SETTINGS,
    ...v,
    excludedDomains: sanitizeDomains(v.excludedDomains ?? DEFAULT_SETTINGS.excludedDomains),
  };
}

export async function saveSettings(next: ScopeGovernorSettings): Promise<void> {
  const merged = {
    ...DEFAULT_SETTINGS,
    ...next,
    excludedDomains: sanitizeDomains(next.excludedDomains),
  };
  await chrome.storage.local.set({ [STORAGE_KEYS.settings]: merged });
}

function sanitizeDomains(list: string[]): string[] {
  const out = new Set<string>();
  for (const d of list) {
    const k = d.trim().toLowerCase().replace(/^www\./, "");
    if (k) out.add(k);
  }
  return [...out].slice(0, 64);
}

export function isDomainExcluded(url: string, excluded: string[]): boolean {
  if (!excluded.length) return false;
  let host = "";
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return false;
  }
  const h = host.startsWith("www.") ? host.slice(4) : host;
  for (const ex of excluded) {
    if (h === ex || h.endsWith(`.${ex}`)) return true;
  }
  return false;
}

const MAX_RECENT_OPENS = 120;
const MAX_OVERRIDES = 20;

const EMPTY_SESSION: SessionMetadata = {
  clusters: [],
  recentOpens: [],
  tabFirstSeen: {},
  scopePressure: false,
  blockingActive: false,
  overrideReasons: [],
};

export async function loadSession(): Promise<SessionMetadata> {
  try {
    const raw = await chrome.storage.session.get(STORAGE_KEYS.session);
    const v = raw[STORAGE_KEYS.session] as SessionMetadata | undefined;
    if (!v) return { ...EMPTY_SESSION };
    return {
      ...EMPTY_SESSION,
      ...v,
      clusters: v.clusters ?? [],
      recentOpens: capRecent(v.recentOpens ?? []),
      tabFirstSeen: capFirstSeen(v.tabFirstSeen ?? {}),
      overrideReasons: (v.overrideReasons ?? []).slice(-MAX_OVERRIDES),
    };
  } catch {
    return { ...EMPTY_SESSION };
  }
}

export async function saveSession(meta: SessionMetadata): Promise<void> {
  const toSave: SessionMetadata = {
    ...meta,
    recentOpens: capRecent(meta.recentOpens),
    tabFirstSeen: capFirstSeen(meta.tabFirstSeen),
    overrideReasons: meta.overrideReasons.slice(-MAX_OVERRIDES),
    clusters: meta.clusters.slice(0, 32),
  };
  await chrome.storage.session.set({ [STORAGE_KEYS.session]: toSave });
}

function capRecent(r: { tabId: number; at: number; domainKey: string }[]) {
  return r.slice(-MAX_RECENT_OPENS);
}

const MAX_TAB_FIRST_SEEN_KEYS = 200;

function capFirstSeen(m: Record<string, number>): Record<string, number> {
  const entries = Object.entries(m).sort((a, b) => b[1] - a[1]);
  return Object.fromEntries(entries.slice(0, MAX_TAB_FIRST_SEEN_KEYS));
}

export type PendingGateNav = {
  targetUrl: string;
  tabId: number;
  createdAt: number;
};

export async function setPendingGate(nav: PendingGateNav | null): Promise<void> {
  if (nav === null) {
    await chrome.storage.session.remove(STORAGE_KEYS.pendingGate);
    return;
  }
  await chrome.storage.session.set({ [STORAGE_KEYS.pendingGate]: nav });
}
