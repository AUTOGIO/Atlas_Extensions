import type { RepoRadarSnapshot } from "./types.js";
import { TRACKED_FILES, compileAuditMarkdown } from "./analyze.js";

type GrabResponse =
  | { ok: true; snapshot: RepoRadarSnapshot }
  | { ok: false };

let latestSnapshot: RepoRadarSnapshot | null = null;

const statusEl = document.getElementById("stat") as HTMLParagraphElement;
const overviewEl = document.getElementById("overview") as HTMLPreElement;
const promptArea = document.getElementById("prompt") as HTMLTextAreaElement;
const mdDump = document.getElementById("md") as HTMLTextAreaElement;

const refreshBtn = document.getElementById("refresh") as HTMLButtonElement;
const copyPromptBtn = document.getElementById("copyPrompt") as HTMLButtonElement;
const copyMdBtn = document.getElementById("copyMd") as HTMLButtonElement;
const saveMdBtn = document.getElementById("saveMd") as HTMLButtonElement;

function repoHome(url: URL): boolean {
  const parts = url.pathname.split("/").filter(Boolean);
  return parts.length >= 2 && url.hostname === "github.com";
}

function summarize(snapshot: RepoRadarSnapshot): string {
  const hits = snapshot.files.filter((f) => TRACKED_FILES.has(f));
  const languages = snapshot.languages.join(", ") || "—";
  return [
    `Owner/repo: ${snapshot.owner}/${snapshot.repo}`,
    `URL: ${snapshot.url}`,
    "",
    `Languages (sidebar/UI): ${languages}`,
    `Tracked manifests spotted: ${hits.length ? hits.join(", ") : "none from DOM skim"}`,
  ].join("\n");
}

function hydrate(snapshot: RepoRadarSnapshot): void {
  latestSnapshot = snapshot;
  overviewEl.textContent = summarize(snapshot);
  promptArea.value = snapshot.auditPrompt;
  mdDump.value = compileAuditMarkdown(snapshot);
}

async function pullSnapshot(): Promise<void> {
  statusEl.textContent = "";
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const tab = tabs[0];
  const url = tab?.url;
  if (!tab?.id || !url || !repoHome(new URL(url))) {
    statusEl.textContent = "Open a github.com/{owner}/{repo} tab first.";
    return;
  }
  try {
    const reply = (await chrome.tabs.sendMessage(tab.id, {
      type: "grab",
    })) as GrabResponse;
    if (!reply?.ok || !reply.snapshot) {
      statusEl.textContent = "Could not scan — reload the repo tab so the Radar content script wakes up.";
      return;
    }
    hydrate(reply.snapshot);
    statusEl.textContent = "Snapshot refreshed locally. Nothing leaves this browser beyond what you explicitly copy/export.";
  } catch {
    statusEl.textContent = "Messaging failed — refresh the repo page and reopen this popup.";
  }
}

async function clipboardWrite(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function downloadMarkdown(): void {
  const blob = new Blob([mdDump.value.trim()], { type: "text/markdown" });
  const objUrl = URL.createObjectURL(blob);
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const slug = latestSnapshot ? `${latestSnapshot.owner}-${latestSnapshot.repo}` : "snapshot";
  const safeSlug = slug.replace(/[^a-zA-Z0-9._-]+/g, "_");

  const anchor = document.createElement("a");

  anchor.href = objUrl;
  anchor.download = `repo-radar-${safeSlug}-${stamp}.md`;
  anchor.click();

  setTimeout(() => URL.revokeObjectURL(objUrl), 1000);
}

refreshBtn.addEventListener("click", () => void pullSnapshot());
copyPromptBtn.addEventListener("click", async () => {
  const ok = await clipboardWrite(promptArea.value.trim());
  statusEl.textContent = ok ? "Audit prompt copied." : "Clipboard blocked — select text manually.";
});
copyMdBtn.addEventListener("click", async () => {
  const ok = await clipboardWrite(mdDump.value.trim());
  statusEl.textContent = ok ? "Markdown dossier copied." : "Clipboard blocked — select Markdown manually.";
});
saveMdBtn.addEventListener("click", () => {
  if (!mdDump.value.trim()) {
    statusEl.textContent = "Nothing to export.";
    return;
  }

  downloadMarkdown();

});

void pullSnapshot();
