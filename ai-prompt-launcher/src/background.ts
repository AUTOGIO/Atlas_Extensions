import { loadLibrary, setLastPromptId } from "./storage.js";
import { classifySite, isSupportedAiPage } from "./utils/sites.js";

type InjectResult =
  | { ok: true }
  | { ok: false; error: "no_tab" | "unsupported_site" | "deliver_failed" };

async function getActiveTab(): Promise<chrome.tabs.Tab | undefined> {
  const [t] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  return t;
}

async function injectPromptText(text: string): Promise<InjectResult> {
  const tab = await getActiveTab();
  if (!tab?.id || !isSupportedAiPage(tab.url)) {
    if (!tab?.id) return { ok: false, error: "no_tab" };
    return { ok: false, error: "unsupported_site" };
  }
  const site = classifySite(tab.url);
  if (site === "unsupported") return { ok: false, error: "unsupported_site" };
  try {
    await chrome.tabs.sendMessage(tab.id, { type: "apl:apply", text, site });
    return { ok: true };
  } catch {
    return { ok: false, error: "deliver_failed" };
  }
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "apl:injectText") {
    void injectPromptText(String(message.text ?? "")).then(sendResponse);
    return true;
  }
  if (message?.type === "apl:injectById") {
    void (async () => {
      const lib = await loadLibrary();
      const p = lib.prompts.find((x) => x.id === message.id);
      if (!p) {
        sendResponse({ ok: false, error: "not_found" });
        return;
      }
      await setLastPromptId(p.id);
      sendResponse(await injectPromptText(p.body));
    })();
    return true;
  }
  return false;
});

chrome.commands.onCommand.addListener((command) => {
  if (command !== "apl-inject-last") return;
  void (async () => {
    const lib = await loadLibrary();
    const id = lib.lastPromptId ?? lib.prompts[0]?.id;
    if (!id) return;
    const p = lib.prompts.find((x) => x.id === id);
    if (p) {
      await injectPromptText(p.body);
    }
  })();
});
