import type { FinanceCaptureInput, FinanceClassification } from "./types.js";
import { composeFinanceMarkdown, filenameForCapture } from "./note-markdown.js";
import { loadSettings } from "./storage.js";
import { loadVaultHandle, writeMarkdownToVault } from "./utils/vault-idb.js";

const titleEl = document.getElementById("title") as HTMLInputElement;
const domainEl = document.getElementById("domain") as HTMLInputElement;
const urlEl = document.getElementById("url") as HTMLInputElement;
const capturedAtEl = document.getElementById("capturedAt") as HTMLInputElement;
const classEl = document.getElementById("classification") as HTMLSelectElement;
const tagsEl = document.getElementById("tags") as HTMLInputElement;
const thesisEl = document.getElementById("thesis") as HTMLTextAreaElement;
const factsEl = document.getElementById("facts") as HTMLTextAreaElement;
const risksEl = document.getElementById("risks") as HTMLTextAreaElement;
const followEl = document.getElementById("followUp") as HTMLTextAreaElement;
const noteEl = document.getElementById("note") as HTMLTextAreaElement;
const pstat = document.getElementById("pstat") as HTMLParagraphElement;

const CLS: FinanceClassification[] = [
  "macro",
  "brazil",
  "commodities",
  "equities",
  "currency",
  "risk",
];

for (const c of CLS) {
  const opt = document.createElement("option");
  opt.value = c;
  opt.textContent = c;
  classEl.appendChild(opt);
}

function readInput(): FinanceCaptureInput {
  return {
    title: titleEl.value.trim() || "(untitled)",
    sourceDomain: domainEl.value.trim() || inferDomain(urlEl.value),
    url: urlEl.value.trim(),
    capturedAtISO: capturedAtEl.value.trim() || new Date().toISOString(),
    classification: classEl.value as FinanceClassification,
    tags: tagsEl.value.trim(),
    thesis: thesisEl.value.trim(),
    keyFacts: factsEl.value.trim(),
    risks: risksEl.value.trim(),
    followUp: followEl.value.trim(),
    analystNote: noteEl.value.trim(),
  };
}

function inferDomain(link: string): string {
  try {
    return new URL(link).hostname;
  } catch {
    return "";
  }
}

async function hydrateTab(): Promise<void> {
  pstat.textContent = "";
  capturedAtEl.value = new Date().toISOString();
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const tab = tabs[0];
  if (!tab?.url?.startsWith("http")) {
    pstat.textContent = "Needs an https page — navigate to coverage first.";
    urlEl.value = "";
    titleEl.value = "";
    domainEl.value = "";
    return;
  }
  titleEl.value = tab.title ?? "(no title)";
  urlEl.value = tab.url ?? "";
  domainEl.value = inferDomain(tab.url);
}

document.getElementById("refreshTab")!.addEventListener("click", () => void hydrateTab());

document.getElementById("copyMd")!.addEventListener("click", async () => {
  const md = composeFinanceMarkdown(readInput());
  try {
    await navigator.clipboard.writeText(md);
    pstat.textContent = "Markdown copied.";
  } catch {
    pstat.textContent = "Clipboard failed — drag-select & copy.";
  }
});

document.getElementById("saveMd")!.addEventListener("click", async () => {
  pstat.textContent = "";
  const input = readInput();
  const body = composeFinanceMarkdown(input);
  const filename = filenameForCapture(input);
  const settings = await loadSettings();
  const vault = await loadVaultHandle();
  if (vault) {
    try {
      await writeMarkdownToVault(vault, settings.vaultWritingSubfolder, filename, body);
      pstat.textContent = `Vault write ✓ (${settings.vaultWritingSubfolder}/${filename}).`;
      return;
    } catch (e) {
      pstat.textContent = `Vault write blocked (${String(e)}). Trying download fallback…`;
    }
  }

  const sub = settings.fallbackDownloadSubpath.replace(/^\//, "").replace(/\/$/, "");
  const blob = new Blob([body], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  try {
    await chrome.downloads.download({
      url,
      filename: `${sub}/${filename}`,
      saveAs: false,
    });
    pstat.textContent = `Download queued (${sub}/${filename}).`;
  } finally {
    URL.revokeObjectURL(url);
  }
});

void hydrateTab();
