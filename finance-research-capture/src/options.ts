import { loadSettings, saveSettings } from "./storage.js";
import {
  clearVaultHandle,
  loadVaultHandle,
  saveVaultHandle,
} from "./utils/vault-idb.js";

declare global {
  interface Window {
    showDirectoryPicker?: (opts?: {
      mode: "read" | "readwrite";
    }) => Promise<FileSystemDirectoryHandle>;
  }
}

const vaultLine = document.getElementById("vaultLine") as HTMLParagraphElement;
const vaultSub = document.getElementById("vaultSub") as HTMLInputElement;
const dlSub = document.getElementById("dlSubpath") as HTMLInputElement;
const vaultHint = document.getElementById("vaultHint") as HTMLTextAreaElement;
const ostat = document.getElementById("ostat") as HTMLParagraphElement;

async function refreshUi(): Promise<void> {
  const s = await loadSettings();
  vaultSub.value = s.vaultWritingSubfolder;
  dlSub.value = s.fallbackDownloadSubpath;
  vaultHint.value = s.obsidianVaultPathHint;

  const h = await loadVaultHandle();
  vaultLine.textContent = h
    ? `Linked vault folder “${h.name}”. Captures nest under ./${s.vaultWritingSubfolder}`
    : `No vault linked. Popup downloads to ./${s.fallbackDownloadSubpath} beneath your Downloads root.`;

}

document.getElementById("pickVault")!.addEventListener("click", async () => {
  ostat.textContent = "";

  try {
    const picker = window.showDirectoryPicker;


    const fn = typeof picker === "function" ? picker : null;


    if (!fn) {

      ostat.textContent = "Directory picker unavailable.";

      return;


    }


    const dir = await fn({ mode: "readwrite" });


    await saveVaultHandle(dir);


    ostat.textContent = `Linked ${dir.name}.`;


    await refreshUi();


  } catch (e) {

    ostat.textContent = String(e);


  }


});

document.getElementById("clearVault")!.addEventListener("click", async () => {

  await clearVaultHandle();


  ostat.textContent = "Vault unlinked.";


  await refreshUi();


});

vaultSub.addEventListener("change", async () => {

  await saveSettings({ vaultWritingSubfolder: vaultSub.value.trim() || "finance-research" });


  ostat.textContent = "Vault subfolder preference saved.";


});


document.getElementById("saveDl")!.addEventListener("click", async () => {

  const trimmed = dlSub.value.trim();


  await saveSettings({


    fallbackDownloadSubpath: trimmed || "Atlas_Extensions/exports/finance-research",


  });


  ostat.textContent = "Download path preference saved.";


});


document.getElementById("saveHint")!.addEventListener("click", async () => {


  await saveSettings({ obsidianVaultPathHint: vaultHint.value });


  ostat.textContent = "Reference note saved.";


});


void refreshUi();
