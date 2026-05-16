import { defaultStored, saveStored } from "./storage.js";
import { STORAGE_KEY } from "./types.js";

chrome.runtime.onInstalled.addListener(async () => {
  const raw = await chrome.storage.local.get(STORAGE_KEY);
  if (!raw[STORAGE_KEY]) {
    await saveStored(defaultStored());
  }
});
