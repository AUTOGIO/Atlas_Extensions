import { collectSnapshot } from "./analyze.js";

type GrabMessage = { type: "grab" };

chrome.runtime.onMessage.addListener(
  (message: GrabMessage, _sender, sendResponse: (payload: unknown) => void) => {
    if (message?.type !== "grab") {
      return;
    }
    try {
      const snapshot = collectSnapshot(location.href, document);
      sendResponse({ ok: true as const, snapshot });
    } catch {
      sendResponse({ ok: false as const });
    }
    return true;
  }
);
