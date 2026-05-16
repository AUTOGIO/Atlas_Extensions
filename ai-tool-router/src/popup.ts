import type { RouterStored, RouteSignals, ToolId } from "./types.js";
import { buildPrompt, routeWithOverrides } from "./routing.js";
import { STORAGE_KEY } from "./types.js";
import { loadStored } from "./storage.js";

const qCoding = document.getElementById("qCoding") as HTMLInputElement;
const qResearch = document.getElementById("qResearch") as HTMLInputElement;
const qLocal = document.getElementById("qLocal") as HTMLInputElement;
const arch = document.getElementById("arch") as HTMLInputElement;
const task = document.getElementById("task") as HTMLTextAreaElement;

const reco = document.getElementById("reco")!;
const reason = document.getElementById("reason")!;
const promptOut = document.getElementById("promptOut") as HTMLTextAreaElement;
const selTool = document.getElementById("selTool") as HTMLSelectElement;
const stat = document.getElementById("stat") as HTMLParagraphElement;

const copyBtn = document.getElementById("copyBtn")!;
const openBtn = document.getElementById("openBtn")!;
const rerouteBtn = document.getElementById("rerouteBtn")!;

let stored: RouterStored = await loadStored();

const TOOLS: { id: ToolId; label: string }[] = [
  { id: "chatgpt", label: "ChatGPT" },
  { id: "claude", label: "Claude" },
  { id: "cursor", label: "Cursor" },
  { id: "desktop-commander", label: "Desktop Commander" },
  { id: "perplexity", label: "Perplexity" },
  { id: "split", label: "Split lanes" },
];

function renderSel(): void {
  selTool.innerHTML = "";
  for (const t of TOOLS) {
    const o = document.createElement("option");
    o.value = t.id;
    o.textContent = t.label;
    selTool.appendChild(o);
  }
}

function signals(): RouteSignals {
  return {
    coding: qCoding.checked,
    research: qResearch.checked,
    localAutomation: qLocal.checked,
    architectureHeavy: arch.checked,
  };
}

function toolLabel(tool: ToolId): string {
  return TOOLS.find((tk) => tk.id === tool)?.label ?? tool;
}

function update(): void {
  const sig = signals();
  const decision = routeWithOverrides(stored.overrideRules, sig);
  reco.textContent = toolLabel(decision.tool);
  reason.textContent = decision.reason;
  selTool.value = decision.tool;
  promptOut.value = buildPrompt(decision.tool, stored.promptTemplates, task.value);
  stat.textContent = "";
}

function urlFor(tool: ToolId): string {
  switch (tool) {
    case "chatgpt":
      return stored.toolUrls.chatgpt;
    case "claude":
      return stored.toolUrls.claude;
    case "cursor":
      return stored.toolUrls.cursor;
    case "desktop-commander":
      return stored.toolUrls.desktopCommander;
    case "perplexity":
      return stored.toolUrls.perplexity;
    default:
      return "";
  }
}

rerouteBtn.addEventListener("click", () => update());

[qCoding, qResearch, qLocal, arch, task].forEach((el) =>
  el.addEventListener("input", () => {
    stat.textContent = "";
  })
);

selTool.addEventListener("change", () => {
  const tool = selTool.value as ToolId;
  reco.textContent = toolLabel(tool);
  promptOut.value = buildPrompt(tool, stored.promptTemplates, task.value);
  reason.textContent = "Manual selection — tweak templates under Options.";
});

copyBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(promptOut.value);
    stat.textContent = "Copied prompt.";
  } catch {
    stat.textContent = "Clipboard failed.";
  }
});

openBtn.addEventListener("click", async () => {
  const tool = selTool.value as ToolId;
  const url = urlFor(tool);
  if (!url.trim()) {
    stat.textContent = "Open URL not set — open Options.";
    return;
  }
  try {
    await chrome.tabs.create({ url });
    stat.textContent = "Opening new tab.";
  } catch {
    stat.textContent = "Could not open tab.";
  }
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  const hit = changes[STORAGE_KEY];
  if (hit?.newValue) {
    stored = hit.newValue as RouterStored;
    update();
  }
});

renderSel();
update();
