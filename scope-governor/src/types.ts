export type StrictnessMode = "gentle" | "strict";

export interface ScopeGovernorSettings {
  threshold: number;
  windowMinutes: number;
  mode: StrictnessMode;
  excludedDomains: string[];
  /** Skip tracking in incognito tabs (recommended). */
  skipIncognito: boolean;
}

export interface TabSnapshot {
  tabId: number;
  windowId: number;
  url: string;
  title: string;
  openerTabId?: number;
  openedAt: number;
  incognito: boolean;
  normalizedUrl: string;
  domainKey: string;
  titleTokens: string[];
  pathTokens: string[];
}

export interface ResearchCluster {
  id: string;
  memberTabIds: number[];
  snapshots: TabSnapshot[];
  createdAt: number;
  updatedAt: number;
}

export interface ScopeDecision {
  objective: string;
  stopCondition: string;
  nextAction: string;
  recordedAt: number;
  clusterId?: string;
}

export interface SessionMetadata {
  clusters: ResearchCluster[];
  /** Rolling list of recent tab open events (capped). */
  recentOpens: { tabId: number; at: number; domainKey: string }[];
  /** First time we observed a tab (extension session); used as open time heuristic. */
  tabFirstSeen: Record<string, number>;
  lastThresholdExceededAt?: number;
  lastBannerAt?: number;
  scopePressure: boolean;
  blockingActive: boolean;
  lastDecision?: ScopeDecision;
  overrideReasons: { at: number; note: string }[];
}

export const DEFAULT_SETTINGS: ScopeGovernorSettings = {
  threshold: 6,
  windowMinutes: 15,
  mode: "gentle",
  excludedDomains: [],
  skipIncognito: true,
};

export const STORAGE_KEYS = {
  settings: "sg_settings_v1",
  session: "sg_session_v1",
  pendingGate: "sg_pending_gate_v1",
  pauseUntil: "sg_pause_until_v1",
} as const;
