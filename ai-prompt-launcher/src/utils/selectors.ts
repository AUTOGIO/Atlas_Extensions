import type { AISite } from "./sites.js";

/**
 * Ordered selectors per surface. First match wins; may include contenteditable roots.
 */
export const SELECTORS: Record<Exclude<AISite, "unsupported">, string[]> = {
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

export function queryInputRoot(site: Exclude<AISite, "unsupported">): Element | null {
  const list = SELECTORS[site];
  for (const sel of list) {
    const el = document.querySelector(sel);
    if (el) return el;
  }
  return null;
}
