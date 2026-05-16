import type { TabSnapshot } from "./types.js";
import { groupTabs } from "./utils/group-tabs.js";
import { buildMarkdown, formatSnapshotFilename } from "./utils/markdown.js";
import { loadVaultHandle, writeSnapshotToVault } from "./utils/vault-idb.js";
import { loadSettings } from "./storage.js";

const preview = document.getElementById("preview") as HTMLTextAreaElement;
const status = document.getElementById("pstatus") as HTMLParagraphElement;

let lastMarkdown = "";
let lastFilename = "";

async function gatherTabs(): Promise<TabSnapshot[]> {
  const raw = await chrome.tabs.query({});
  const out: TabSnapshot[] = [];
  for (const t of raw) {
    if (!t.url?.startsWith("http")) continue;
    if (t.id === undefined) continue;
    out.push({
      tabId: t.id,
      title: t.title || "(no title)",
      url: t.url,
      lastAccessed: typeof t.lastAccessed === "number" ? t.lastAccessed : undefined,
    });
  }
  return out.sort((a, b) => (b.lastAccessed ?? 0) - (a.lastAccessed ?? 0));
}

async function refresh(): Promise<void> {
  status.textContent = "";
  const tabs = await gatherTabs();
  const groups = groupTabs(tabs);
  lastMarkdown = buildMarkdown(groups, tabs);
  lastFilename = formatSnapshotFilename();
  preview.value = lastMarkdown;
  const v = await loadVaultHandle();
  status.textContent = `${tabs.length} http(s) tabs · ${v ? "Vault linked" : "Using Downloads fallback"}`;
}

document.getElementById("reload")!.addEventListener("click", () => void refresh());

document.getElementById("copy")!.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(lastMarkdown || preview.value);
    status.textContent = "Copied to clipboard.";
  } catch {
    status.textContent = "Clipboard failed — select text manually.";
  }
});

document.getElementById("save")!.addEventListener("click", async () => {
  const md = preview.value || lastMarkdown;
  if (!md.trim()) {
    status.textContent = "Nothing to save.";
    return;
  }
  const name = lastFilename || formatSnapshotFilename();
  const root = await loadVaultHandle();
  if (root) {
    try {
      await writeSnapshotToVault(root, name, md);
      status.textContent = `Saved to vault: Atlas Snapshots/${name}`;
      return;
    } catch (e) {
      status.textContent = `Vault write failed: ${String(e)}`;
      return;
    }
  }
  const settings = await loadSettings();
  const sub = settings.fallbackDownloadSubpath.replace(/^\//, "").replace(/\/$/, "");
  const blob = new Blob([md], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  try {
    await chrome.downloads.download({
      url,
      filename: `${sub}/${name}`,
      saveAs: false,
    });
    status.textContent = `Download queued: ${sub}/${name} (under your Downloads folder).`;
  } finally {
    URL.revokeObjectURL(url);
  }
});

void refresh();
