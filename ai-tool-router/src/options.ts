import type { OverrideRule, PromptTemplates, RouterStored, ToolId } from "./types.js";
import { loadStored, saveStored, defaultStored } from "./storage.js";

function getEl<T extends HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

const forms = getEl<HTMLDivElement>("forms");
const ostat = getEl<HTMLParagraphElement>("ostat");
const tmplArea = getEl<HTMLTextAreaElement>("tmplArea");
const tmplTool = getEl<HTMLSelectElement>("tmplTool");
const tmplSave = getEl<HTMLButtonElement>("tmplSave");

const urls: Record<Exclude<ToolId, "split">, HTMLInputElement> = {
  chatgpt: getEl("urlChatgpt"),
  claude: getEl("urlClaude"),
  cursor: getEl("urlCursor"),
  perplexity: getEl("urlPerplexity"),
  "desktop-commander": getEl("urlDc"),
};

let data: RouterStored = await loadStored();

const TOOL_ROUTE_OPTIONS: { id: ToolId; label: string }[] = [
  { id: "chatgpt", label: "ChatGPT" },
  { id: "claude", label: "Claude" },
  { id: "cursor", label: "Cursor" },
  { id: "desktop-commander", label: "Desktop Commander" },
  { id: "perplexity", label: "Perplexity" },
  { id: "split", label: "Split lanes" },
];

const PROMPT_FIELDS: Array<{ key: keyof PromptTemplates; label: string }> = [
  { key: "chatgpt", label: "ChatGPT template" },
  { key: "claude", label: "Claude template" },
  { key: "cursor", label: "Cursor template" },
  { key: "desktopCommander", label: "Desktop Commander template" },
  { key: "perplexity", label: "Perplexity template" },
  { key: "split", label: "Split lanes template" },
];

function hydrateUrls(): void {
  urls.chatgpt.value = data.toolUrls.chatgpt;
  urls.claude.value = data.toolUrls.claude;
  urls.cursor.value = data.toolUrls.cursor;
  urls.perplexity.value = data.toolUrls.perplexity;
  urls["desktop-commander"].value = data.toolUrls.desktopCommander;
}

function mkTriSelect(kind: keyof OverrideRule): HTMLSelectElement {
  const s = document.createElement("select");
  s.dataset.field = String(kind);
  for (const v of ["any", "yes", "no"] as const) {
    const o = document.createElement("option");
    o.value = v;
    o.textContent = v;
    s.appendChild(o);
  }
  return s;
}

function triToSel(v: boolean | null): string {
  if (v === null) return "any";
  return v ? "yes" : "no";
}

function selToTri(sel: string): boolean | null {
  if (sel === "yes") return true;
  if (sel === "no") return false;
  return null;
}

function renderRules(): void {
  forms.innerHTML = "";

  data.overrideRules.forEach((rule) => {
    const wrap = document.createElement("div");
    wrap.className = "rule";
    wrap.dataset.id = rule.id;

    const label = document.createElement("input");
    label.placeholder = "Label";
    label.value = rule.label;
    label.dataset.part = "label";

    const toolSel = document.createElement("select");
    toolSel.dataset.part = "tool";
    for (const t of TOOL_ROUTE_OPTIONS) {
      const o = document.createElement("option");
      o.value = t.id;
      o.textContent = t.label;
      toolSel.appendChild(o);
    }
    toolSel.value = rule.tool;

    const rm = document.createElement("button");
    rm.type = "button";
    rm.textContent = "Remove";

    rm.addEventListener("click", async () => {
      data.overrideRules = data.overrideRules.filter((x) => x.id !== rule.id);
      await saveStored(data);
      renderRules();
    });

    const grid = document.createElement("div");
    grid.className = "grid4";

    const codingS = mkTriSelect("coding");
    codingS.value = triToSel(rule.coding);
    const researchS = mkTriSelect("research");
    researchS.value = triToSel(rule.research);
    const localS = mkTriSelect("localAutomation");
    localS.value = triToSel(rule.localAutomation);
    const archS = mkTriSelect("architectureHeavy");
    archS.value = triToSel(rule.architectureHeavy);

    wrap.appendChild(label);

    const legend = document.createElement("div");
    legend.className = "tiny";
    legend.textContent =
      "Match Coding · Research · Local automation · Architecture-heavy (any=yes/no)";
    wrap.appendChild(legend);
    wrap.appendChild(grid);

    grid.appendChild(codingS);
    grid.appendChild(researchS);
    grid.appendChild(localS);
    grid.appendChild(archS);

    const row2 = document.createElement("div");
    row2.className = "row-actions";
    row2.appendChild(toolSel);
    row2.appendChild(rm);

    wrap.appendChild(row2);
    forms.appendChild(wrap);
  });

  const hint = document.createElement("p");
  hint.className = "tiny";
  hint.textContent =
    "Rules evaluated top-first. Null/any skips that signal — leave everything any to effectively disable.";
  forms.appendChild(hint);
}

function readRulesFromUi(): OverrideRule[] {
  const nodes = Array.from(forms.querySelectorAll(".rule"));

  return nodes.map((node) => {
    const wrap = node as HTMLDivElement;
    const labelEl = wrap.querySelector('[data-part="label"]') as HTMLInputElement | null;
    const toolSel = wrap.querySelector('[data-part="tool"]') as HTMLSelectElement | null;

    function pick(kind: keyof OverrideRule): boolean | null {
      const sel = wrap.querySelector(
        `select[data-field="${String(kind)}"]`
      ) as HTMLSelectElement | null;
      return sel ? selToTri(sel.value) : null;
    }

    const id =
      wrap.dataset.id ??
      `r_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

    return {
      id,
      label: labelEl?.value.trim() || "Rule",
      coding: pick("coding"),
      research: pick("research"),
      localAutomation: pick("localAutomation"),
      architectureHeavy: pick("architectureHeavy"),
      tool: (toolSel?.value as ToolId) ?? "chatgpt",
    };
  });
}

function syncTemplateSelectors(): void {
  tmplTool.innerHTML = "";
  for (const f of PROMPT_FIELDS) {
    const o = document.createElement("option");
    o.value = f.key;
    o.textContent = f.label;
    tmplTool.appendChild(o);
  }
}

function currentPromptKey(): keyof PromptTemplates {
  return (tmplTool.value as keyof PromptTemplates) ?? "chatgpt";
}

function refreshTemplateEditor(): void {
  tmplArea.value = data.promptTemplates[currentPromptKey()];
}

hydrateUrls();
syncTemplateSelectors();
renderRules();
refreshTemplateEditor();

for (const u of Object.values(urls)) {
  u.addEventListener("change", async () => {
    data.toolUrls = {
      chatgpt: urls.chatgpt.value.trim(),
      claude: urls.claude.value.trim(),
      cursor: urls.cursor.value.trim(),
      perplexity: urls.perplexity.value.trim(),
      desktopCommander: urls["desktop-commander"].value.trim(),
    };
    await saveStored(data);
    ostat.textContent = "URLs saved.";
  });
}

document.getElementById("persistRules")!.addEventListener("click", async () => {
  data.overrideRules = readRulesFromUi();
  await saveStored(data);
  ostat.textContent = "Override rules saved.";
});

document.getElementById("addRule")!.addEventListener("click", async () => {
  data.overrideRules = readRulesFromUi();
  const id = `r_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  data.overrideRules.push({
    id,
    label: "New rule",
    coding: null,
    research: null,
    localAutomation: null,
    architectureHeavy: null,
    tool: "chatgpt",
  });
  await saveStored(data);
  renderRules();
  ostat.textContent = "Blank rule appended — tweak and Save overrides.";
});

document.getElementById("resetAll")!.addEventListener("click", async () => {
  await saveStored(defaultStored());
  data = await loadStored();
  hydrateUrls();
  renderRules();
  refreshTemplateEditor();
  ostat.textContent = "Reset to defaults.";
});

tmplTool.addEventListener("change", () => refreshTemplateEditor());

tmplSave.addEventListener("click", async () => {
  const key = currentPromptKey();
  data.promptTemplates = { ...data.promptTemplates, [key]: tmplArea.value };
  await saveStored(data);
  ostat.textContent = `Template saved (${String(key)}).`;
});
