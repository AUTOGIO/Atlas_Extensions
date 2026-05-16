import { loadSettings, saveSettings } from "./storage.js";
import { clearVaultHandle, loadVaultHandle, saveVaultHandle } from "./utils/vault-idb.js";

declare global {
  interface Window {
    showDirectoryPicker?: (options?: {
      mode?: "read" | "readwrite";
    }) => Promise<FileSystemDirectoryHandle>;
  }
}

const line = document.getElementById("vaultLine") as HTMLParagraphElement;
const subpath = document.getElementById("subpath") as HTMLInputElement;
const ostat = document.getElementById("ostat") as HTMLParagraphElement;

async function refresh(): Promise<void> {
  const h = await loadVaultHandle();
  line.textContent = h
    ? `Obsidian vault folder connected (${h.name}). Snapshots write to Atlas Snapshots/ inside it.`
    : "No vault folder linked. Snapshots download under your browser Downloads path (see below).";
  const s = await loadSettings();
  subpath.value = s.fallbackDownloadSubpath;
}

document.getElementById("pickVault")!.addEventListener("click", async () => {
  ostat.textContent = "";
  try {
    const pick = window.showDirectoryPicker;
    const d = typeof pick === "function" ? await pick({ mode: "readwrite" }) : null;
    if (!d) {
      ostat.textContent = "Folder picker not available in this browser build.";
      return;
    }
    await saveVaultHandle(d);
    ostat.textContent = "Vault linked for this browser profile (local IndexedDB handle).";
    await refresh();
  } catch (e) {
    ostat.textContent = `Cancelled or failed: ${String(e)}`;
  }
});

document.getElementById("clearVault")!.addEventListener("click", async () => {
  await clearVaultHandle();
  ostat.textContent = "Vault unlinked.";
  await refresh();
});

document.getElementById("saveSub")!.addEventListener("click", async () => {
  const v = subpath.value.trim() || "Atlas_Extensions/exports";
  await saveSettings({ fallbackDownloadSubpath: v });
  ostat.textContent = "Fallback download subpath saved.";
});

void refresh();
