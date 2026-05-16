import type { PromptEntry, PromptMode } from "./types.js";
import { PROMPT_MODES } from "./types.js";
import { loadLibrary, saveLibrary, setLastPromptId } from "./storage.js";

const listEl = document.getElementById("list")!;
const searchEl = document.getElementById("search") as HTMLInputElement;
const modesEl = document.getElementById("modes")!;
const statusEl = document.getElementById("status")!;
const injectBtn = document.getElementById("inject")!;
const editBtn = document.getElementById("edit")!;
const newBtn = document.getElementById("new")!;
const delBtn = document.getElementById("del")!;
const dialog = document.getElementById("editor") as HTMLDialogElement;
const edform = document.getElementById("edform") as HTMLFormElement;
const edmode = document.getElementById("edmode") as HTMLSelectElement;
const edname = document.getElementById("edname") as HTMLInputElement;
const edbody = document.getElementById("edbody") as HTMLTextAreaElement;
const edtitle = document.getElementById("edtitle")!;

let library = await loadLibrary();
let filterMode: PromptMode | "all" = "all";
let filterText = "";
let rows: PromptEntry[] = [];
let selectedIndex = 0;
let editingId: string | null = null;

function id(): string {
  return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

function refreshRows(): void {
  const q = filterText.trim().toLowerCase();
  rows = library.prompts.filter((p) => {
    if (filterMode !== "all" && p.mode !== filterMode) return false;
    if (!q) return true;
    return (
      p.title.toLowerCase().includes(q) ||
      p.body.toLowerCase().includes(q) ||
      p.mode.toLowerCase().includes(q)
    );
  });
  if (selectedIndex >= rows.length) selectedIndex = Math.max(0, rows.length - 1);
}

function renderModes(): void {
  modesEl.innerHTML = "";
  const all = document.createElement("button");
  all.type = "button";
  all.textContent = "All";
  all.className = filterMode === "all" ? "on" : "";
  all.addEventListener("click", () => {
    filterMode = "all";
    renderModes();
    renderList();
  });
  modesEl.appendChild(all);
  for (const m of PROMPT_MODES) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = m;
    b.className = filterMode === m ? "on" : "";
    b.addEventListener("click", () => {
      filterMode = m;
      renderModes();
      renderList();
    });
    modesEl.appendChild(b);
  }
}

function renderList(): void {
  refreshRows();
  listEl.innerHTML = "";
  rows.forEach((p, i) => {
    const div = document.createElement("div");
    div.className = "row" + (i === selectedIndex ? " sel" : "");
    div.tabIndex = -1;
    div.innerHTML = `<div>${escapeHtml(p.title)}</div><div class="meta">${escapeHtml(p.mode)} · ${escapeHtml(p.body.slice(0, 72))}${p.body.length > 72 ? "…" : ""}</div>`;
    div.addEventListener("click", () => {
      selectedIndex = i;
      renderList();
    });
    listEl.appendChild(div);
  });
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
}

async function injectSelected(): Promise<void> {
  statusEl.textContent = "";
  const p = rows[selectedIndex];
  if (!p) {
    statusEl.textContent = "No prompt selected.";
    return;
  }
  await setLastPromptId(p.id);
  const res = await chrome.runtime.sendMessage({ type: "apl:injectById", id: p.id });
  if (res?.ok) {
    window.close();
    return;
  }
  if (res?.error === "unsupported_site") {
    statusEl.textContent = "Active tab is not a supported AI page.";
    return;
  }
  if (res?.error === "deliver_failed") {
    statusEl.textContent = "Could not reach page (reload tab or check permissions).";
    return;
  }
  statusEl.textContent = "Inject failed.";
}

searchEl.addEventListener("input", () => {
  filterText = searchEl.value;
  selectedIndex = 0;
  renderList();
});

searchEl.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown") {
    e.preventDefault();
    selectedIndex = Math.min(rows.length - 1, selectedIndex + 1);
    renderList();
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    selectedIndex = Math.max(0, selectedIndex - 1);
    renderList();
  } else if (e.key === "Enter") {
    e.preventDefault();
    void injectSelected();
  }
});

injectBtn.addEventListener("click", () => void injectSelected());

function fillEditorModes(): void {
  edmode.innerHTML = "";
  for (const m of PROMPT_MODES) {
    const o = document.createElement("option");
    o.value = m;
    o.textContent = m;
    edmode.appendChild(o);
  }
}

function openEditor(entry: PromptEntry | null): void {
  fillEditorModes();
  editingId = entry?.id ?? null;
  edtitle.textContent = entry ? "Edit prompt" : "New prompt";
  const defaultMode: PromptMode =
    filterMode !== "all" ? filterMode : "Audit";
  edmode.value = entry?.mode ?? defaultMode;
  edname.value = entry?.title ?? "";
  edbody.value = entry?.body ?? "";
  dialog.showModal();
}

document.getElementById("edcancel")!.addEventListener("click", () => dialog.close());

edform.addEventListener("submit", async (e) => {
  e.preventDefault();
  const now = Date.now();
  const mode = edmode.value as PromptMode;
  const title = edname.value.trim();
  const body = edbody.value.trim();
  if (!title || !body) return;
  if (editingId) {
    library = {
      ...library,
      prompts: library.prompts.map((p) =>
        p.id === editingId ? { ...p, mode, title, body, updatedAt: now } : p
      ),
    };
  } else {
    const p: PromptEntry = { id: id(), mode, title, body, createdAt: now, updatedAt: now };
    library = { ...library, prompts: [...library.prompts, p] };
  }
  await saveLibrary(library);
  dialog.close();
  renderList();
});

editBtn.addEventListener("click", () => {
  const p = rows[selectedIndex];
  if (p) openEditor(p);
});

newBtn.addEventListener("click", () => openEditor(null));

delBtn.addEventListener("click", async () => {
  const p = rows[selectedIndex];
  if (!p || !confirm(`Delete “${p.title}”?`)) return;
  library = { ...library, prompts: library.prompts.filter((x) => x.id !== p.id) };
  await saveLibrary(library);
  renderList();
});

renderModes();
renderList();
