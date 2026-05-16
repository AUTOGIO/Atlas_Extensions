/// Standalone content script (no imports): Chrome may not resolve modules in content scripts.

type AISite = "chatgpt" | "claude" | "gemini" | "grok";

function classifySite(): AISite | "unsupported" {
  const url = window.location.href;
  let host = "";
  let path = "";
  try {
    const u = new URL(url);
    host = u.hostname.toLowerCase();
    path = u.pathname.toLowerCase();
  } catch {
    return "unsupported";
  }
  if (host === "chatgpt.com" || host === "chat.openai.com") return "chatgpt";
  if (host === "claude.ai") return "claude";
  if (host === "gemini.google.com") return "gemini";
  if (host === "grok.com") return "grok";
  if (host === "x.com" || host === "www.x.com") {
    if (path.includes("grok") || path.includes("i/grok")) return "grok";
  }
  return "unsupported";
}

const SELECTORS: Record<AISite, string[]> = {
  chatgpt: [
    "textarea[data-id='root']",
    "textarea#prompt-textarea",
    "div#prompt-textarea[contenteditable='true']",
    "div[contenteditable='true'][data-placeholder]",
  ],
  claude: [
    "div.ProseMirror[contenteditable='true']",
    "fieldset div[contenteditable='true']",
    "textarea[placeholder*='Message']",
    "textarea[placeholder*='message']",
  ],
  gemini: [
    "div.ql-editor[contenteditable='true']",
    "rich-textarea div[contenteditable='true']",
    "textarea[aria-label*='Enter']",
  ],
  grok: [
    "textarea[placeholder*='Ask']",
    "div[contenteditable='true'][data-testid]",
    "div[contenteditable='true']",
  ],
};

function queryInputRoot(site: AISite): Element | null {
  for (const sel of SELECTORS[site]) {
    const el = document.querySelector(sel);
    if (el) return el;
  }
  return null;
}

function getExistingText(el: Element): string {
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
    return el.value ?? "";
  }
  return (el.textContent ?? "").trim();
}

function setValue(el: Element, text: string): void {
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
    el.focus();
    el.value = text;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return;
  }
  if (el instanceof HTMLElement && el.isContentEditable) {
    el.focus();
    el.textContent = text;
    el.dispatchEvent(new InputEvent("input", { bubbles: true, data: text }));
  }
}

type ApplyMsg = { type: "apl:apply"; text: string; site?: string };

chrome.runtime.onMessage.addListener((msg: ApplyMsg, _s, sendResponse) => {
  if (msg?.type !== "apl:apply") return;
  const siteParam = msg.site;
  const site = (siteParam === "chatgpt" ||
  siteParam === "claude" ||
  siteParam === "gemini" ||
  siteParam === "grok"
    ? siteParam
    : null) ?? classifySite();
  if (site === "unsupported") {
    sendResponse({ ok: false, reason: "unsupported" });
    return;
  }
  const root = queryInputRoot(site);
  if (!root) {
    sendResponse({ ok: false, reason: "no_input" });
    return;
  }
  const existing = getExistingText(root).trim();
  if (existing.length > 0) {
    const ok = window.confirm(
      "Replace existing text in the AI input? Cancel keeps your draft."
    );
    if (!ok) {
      sendResponse({ ok: false, reason: "user_cancelled" });
      return;
    }
  }
  setValue(root, msg.text);
  sendResponse({ ok: true });
});
