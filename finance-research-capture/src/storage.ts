import { STORAGE_KEY_SETTINGS, type FinanceSettings } from "./types.js";

const DEFAULT_SETTINGS: FinanceSettings = {
  fallbackDownloadSubpath: "Atlas_Extensions/exports/finance-research",
  vaultWritingSubfolder: "finance-research",
  obsidianVaultPathHint: "",
};

export async function loadSettings(): Promise<FinanceSettings> {
  const raw = await chrome.storage.local.get(STORAGE_KEY_SETTINGS);
  const v = raw[STORAGE_KEY_SETTINGS] as Partial<FinanceSettings> | undefined;
  return {
    ...DEFAULT_SETTINGS,
    ...(v ?? {}),
  };
}

export async function saveSettings(patch: Partial<FinanceSettings>): Promise<void> {
  const merged = { ...(await loadSettings()), ...patch };
  await chrome.storage.local.set({ [STORAGE_KEY_SETTINGS]: merged });
}
