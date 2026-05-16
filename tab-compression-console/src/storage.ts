import type { TCCSettings } from "./types.js";
import { DEFAULT_SETTINGS, STORAGE_KEYS } from "./types.js";

export async function loadSettings(): Promise<TCCSettings> {
  const raw = await chrome.storage.local.get(STORAGE_KEYS.settings);
  const v = raw[STORAGE_KEYS.settings] as Partial<TCCSettings> | undefined;
  return { ...DEFAULT_SETTINGS, ...v };
}

export async function saveSettings(s: TCCSettings): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEYS.settings]: s });
}
