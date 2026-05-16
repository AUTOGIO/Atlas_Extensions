export interface TabSnapshot {
  tabId: number;
  title: string;
  url: string;
  lastAccessed?: number;
}

export interface TabGroup {
  key: string;
  domainKey: string;
  tabs: TabSnapshot[];
}

export interface TCCSettings {
  /** When no Obsidian vault handle is granted, downloads use this path under the default Downloads folder. */
  fallbackDownloadSubpath: string;
}

export const STORAGE_KEYS = {
  settings: "tcc_settings_v1",
} as const;

export const DEFAULT_SETTINGS: TCCSettings = {
  fallbackDownloadSubpath: "Atlas_Extensions/exports",
};
