import type { ScopeDecision } from "./types.js";

type Msg =
  | { type: "sg:showBanner"; clusterId?: string }
  | { type: "sg:showModal"; clusterId?: string };

const STYLE_HREF = chrome.runtime.getURL("styles/overlay.css");

let host: HTMLElement | null = null;
let shadow: ShadowRoot | null = null;

function ensureShell(): ShadowRoot {
  if (shadow) return shadow;
  host = document.createElement("div");
  host.id = "scope-governor-root";
  host.setAttribute("data-sg", "1");
  shadow = host.attachShadow({ mode: "closed" });
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = STYLE_HREF;
  shadow.appendChild(link);
  document.documentElement.appendChild(host);
  return shadow;
}

function closeOverlay(): void {
  if (host?.parentNode) host.parentNode.removeChild(host);
  host = null;
  shadow = null;
}

function render(kind: "banner" | "modal", clusterId?: string): void {
  const root = ensureShell();
  root.querySelectorAll(".sg-wrap").forEach((n) => n.remove());

  const wrap = document.createElement("div");
  wrap.className = `sg-wrap sg-${kind}`;

  const panel = document.createElement("div");
  panel.className = "sg-panel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", kind === "modal" ? "true" : "false");
  panel.setAttribute("aria-label", "Scope Governor");

  const title = document.createElement("div");
  title.className = "sg-title";
  title.textContent =
    kind === "banner"
      ? "Research scope — quick check-in"
      : "Scope Governor — define the next step";

  const hint = document.createElement("p");
  hint.className = "sg-hint";
  hint.textContent =
    "Define objective / stop condition / next action — you're moving fast across related tabs.";

  const form = document.createElement("form");
  form.className = "sg-form";

  const mkField = (label: string, name: "objective" | "stopCondition" | "nextAction", placeholder: string) => {
    const lab = document.createElement("label");
    lab.className = "sg-label";
    lab.textContent = label;
    const input = document.createElement("textarea");
    input.rows = name === "nextAction" ? 2 : 3;
    input.className = "sg-input";
    input.name = name;
    input.placeholder = placeholder;
    input.autocomplete = "off";
    lab.appendChild(input);
    return lab;
  };

  form.appendChild(
    mkField("Objective", "objective", "What are you trying to decide, build, or answer?")
  );
  form.appendChild(
    mkField("Stop condition", "stopCondition", "What evidence is enough to stop researching?")
  );
  form.appendChild(mkField("Next action", "nextAction", "What is the single next step?"));

  const actions = document.createElement("div");
  actions.className = "sg-actions";

  const saveBtn = document.createElement("button");
  saveBtn.type = "submit";
  saveBtn.className = "sg-btn sg-btn-primary";
  saveBtn.textContent = "Save scope";

  const pauseBtn = document.createElement("button");
  pauseBtn.type = "button";
  pauseBtn.className = "sg-btn";
  pauseBtn.textContent = "Pause 15 min";

  const dismissBtn = document.createElement("button");
  dismissBtn.type = "button";
  dismissBtn.className = "sg-btn sg-btn-quiet";
  dismissBtn.textContent = kind === "banner" ? "Dismiss" : "Close";

  actions.appendChild(saveBtn);
  actions.appendChild(pauseBtn);
  actions.appendChild(dismissBtn);

  form.appendChild(actions);

  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const fd = new FormData(form);
    const objective = String(fd.get("objective") ?? "").trim();
    const stopCondition = String(fd.get("stopCondition") ?? "").trim();
    const nextAction = String(fd.get("nextAction") ?? "").trim();
    if (!objective || !stopCondition || !nextAction) {
      form.classList.add("sg-invalid");
      return;
    }
    form.classList.remove("sg-invalid");
    const payload: ScopeDecision = {
      objective,
      stopCondition,
      nextAction,
      recordedAt: Date.now(),
      clusterId,
    };
    await chrome.runtime.sendMessage({ type: "sg:saveScope", payload });
    closeOverlay();
  });

  pauseBtn.addEventListener("click", async () => {
    await chrome.runtime.sendMessage({ type: "sg:pause" });
    closeOverlay();
  });

  dismissBtn.addEventListener("click", () => closeOverlay());

  panel.appendChild(title);
  panel.appendChild(hint);
  panel.appendChild(form);
  wrap.appendChild(panel);
  root.appendChild(wrap);

  const first = form.querySelector<HTMLTextAreaElement | HTMLInputElement>(
    "textarea[name='objective'], input"
  );
  first?.focus();

  wrap.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      closeOverlay();
    }
  });
}

chrome.runtime.onMessage.addListener((msg: Msg) => {
  if (msg?.type === "sg:showBanner") {
    render("banner", msg.clusterId);
  }
  if (msg?.type === "sg:showModal") {
    render("modal", msg.clusterId);
  }
});
