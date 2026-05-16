import {
  blankChecklist,
  buildMarkdown,
  executionGuardMessage,
  sanitizeChecklist,
  storageKey,
  type ChecklistState,
} from "./checklist-model.js";

const STYLE_URL = chrome.runtime.getURL("styles/overlay.css");

let hostEl: HTMLElement | null = null;
let shadowRoot: ShadowRoot | null = null;

let persistTimer = 0;
let state = blankChecklist();
const domainKey = storageKey(location.hostname);

async function hydrate(): Promise<void> {
  const raw = await chrome.storage.local.get(domainKey);
  state = sanitizeChecklist(raw[domainKey] as Partial<ChecklistState>);
  render();
}

function schedulePersist(): void {
  if (persistTimer) window.clearTimeout(persistTimer);
  persistTimer = window.setTimeout(() => {
    void chrome.storage.local.set({ [domainKey]: state });
    persistTimer = 0;
  }, 260);
}

function attachShadowDom(): ShadowRoot {
  if (shadowRoot && hostEl?.isConnected) return shadowRoot;
  hostEl = document.createElement("div");
  hostEl.id = "execution-checklist-overlay-root";

  shadowRoot = hostEl.attachShadow({ mode: "open" });
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = STYLE_URL;
  shadowRoot.appendChild(link);

  document.documentElement.appendChild(hostEl);
  return shadowRoot;
}

function render(): void {
  const shadow = attachShadowDom();
  shadow.querySelectorAll(".eko-shell").forEach((node) => node.remove());

  const wrap = document.createElement("div");
  wrap.className = `eko-shell${state.collapsed ? " eko-collapsed" : ""}`;

  if (state.collapsed) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "Exec checklist ▸";
    btn.addEventListener("click", () => {
      state = { ...state, collapsed: false };
      schedulePersist();
      render();
    });
    wrap.appendChild(btn);
    shadow.appendChild(wrap);
    return;
  }

  const panel = document.createElement("section");
  panel.className = "eko-panel";

  const header = document.createElement("header");
  const hdrText = document.createElement("div");
  const heading = document.createElement("h2");
  heading.textContent = "Execution checklist";
  const meta = document.createElement("div");
  meta.className = "eko-meta";
  meta.textContent = `${location.hostname} · per-domain checklist · prompts stay on-page only`;

  hdrText.appendChild(heading);
  hdrText.appendChild(meta);

  const collapseBtn = document.createElement("button");
  collapseBtn.type = "button";
  collapseBtn.textContent = "Collapse";
  collapseBtn.addEventListener("click", () => {
    state = { ...state, collapsed: true };
    schedulePersist();
    render();
  });

  header.appendChild(hdrText);
  header.appendChild(collapseBtn);

  panel.appendChild(header);

  const redesign = document.createElement("label");
  redesign.className = "eko-muted";
  redesign.style.display = "block";
  redesign.style.margin = "0 10px 6px";

  const redesignCb = document.createElement("input");
  redesignCb.type = "checkbox";
  redesignCb.checked = state.redesignMode;
  redesignCb.style.marginRight = "8px";

  redesign.appendChild(redesignCb);
  redesign.append("Discussing redesign / architecture change?");
  redesignCb.addEventListener("change", () => {
    state = { ...state, redesignMode: redesignCb.checked };
    schedulePersist();
    render();
  });

  panel.appendChild(redesign);

  const warnTxt = executionGuardMessage(state);
  if (warnTxt) {
    const warn = document.createElement("div");
    warn.className = "eko-warn";
    warn.textContent = warnTxt;
    panel.appendChild(warn);
  }

  const fields = document.createElement("div");
  fields.className = "eko-fields";

  const mkArea = (
    key: Exclude<keyof ChecklistState, "redesignMode" | "collapsed">,
    label: string,
    placeholder: string
  ): void => {
    const lab = document.createElement("label");
    lab.className = "eko-field";

    const title = document.createElement("span");
    title.textContent = label;

    lab.appendChild(title);

    const ta = document.createElement("textarea");
    ta.className = "eko-input";
    ta.rows =
      label.startsWith("Risk") ||
      label.startsWith("Objective") ||
      label.startsWith("Stop")
        ? 3
        : 2;

    ta.placeholder = placeholder;
    ta.value = state[key];
    ta.addEventListener("input", () => {
      state = { ...state, [key]: ta.value };
      schedulePersist();
      bumpWarning(panel);
    });

    lab.appendChild(ta);
    fields.appendChild(lab);
  };

  mkArea("objective", "Objective · what must ship?", "Observably done state.");
  mkArea(
    "mve",
    "MVE · minimum validated slice?",
    "Smallest runnable proof before expanding.",
  );

  mkArea("risk", "Risk / assumptions", "What falsifies confidence?");
  mkArea(
    "nextStep",
    "Next concrete step (verb + artefact)",
    "Single action runnable inside ~30 minutes.",
  );

  mkArea(
    "stopCondition",
    "Stop condition",
    'e.g., "three finance checks answered with sources."',
  );

  panel.appendChild(fields);

  const ctrls = document.createElement("div");
  ctrls.className = "eko-controls";

  const copyMd = document.createElement("button");
  copyMd.type = "button";
  copyMd.className = "primary";
  copyMd.textContent = "Copy Markdown";

  copyMd.addEventListener("click", async () => {
    const txt = buildMarkdown(location.hostname, state);
    try {
      await navigator.clipboard.writeText(txt);
    } catch {
      /* clipboard may fail if the host revokes write access */
    }
  });

  const reset = document.createElement("button");

  reset.type = "button";
  reset.textContent = "Reset fields";
  reset.addEventListener("click", () => {
    const mode = state.redesignMode;

    state = { ...blankChecklist(), redesignMode: mode };

    schedulePersist();

    render();
  });

  ctrls.appendChild(copyMd);
  ctrls.appendChild(reset);

  panel.appendChild(ctrls);

  wrap.appendChild(panel);

  shadow.appendChild(wrap);
}

function bumpWarning(panel: HTMLElement): void {
  panel.querySelectorAll(".eko-warn").forEach((node) => node.remove());
  const msg = executionGuardMessage(state);

  if (!msg) return;
  const warn = document.createElement("div");

  warn.className = "eko-warn";
  warn.textContent = msg;
  panel.insertBefore(warn, panel.querySelector(".eko-fields"));
}

void hydrate();

chrome.storage.onChanged.addListener((changes, area) => {

  if (area !== "local") return;
  const hit = changes[domainKey];
  if (!hit?.newValue) return;

  state = sanitizeChecklist(hit.newValue as Partial<ChecklistState>);
  render();
});
