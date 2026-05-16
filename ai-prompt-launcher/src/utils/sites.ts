/** Classify which AI surface the tab is on (local heuristic by hostname + path). */

export type AISite = "chatgpt" | "claude" | "gemini" | "grok" | "unsupported";

export function classifySite(url: string | undefined): AISite {
  if (!url) return "unsupported";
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

export function isSupportedAiPage(url: string | undefined): boolean {
  return classifySite(url) !== "unsupported";
}
