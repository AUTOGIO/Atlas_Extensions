const stateEl = document.getElementById("state") as HTMLParagraphElement;

async function refresh(): Promise<void> {
  const s = await chrome.runtime.sendMessage({ type: "sg:getState" });
  const parts: string[] = [];
  if (s.paused) parts.push("Paused");
  if (s.scopePressure) parts.push("Scope check suggested");
  if (s.blockingActive) parts.push("Strict gate active");
  stateEl.textContent =
    parts.length > 0 ? parts.join(" · ") : "Watching related tabs locally.";
  if (s.lastDecision?.objective) {
    stateEl.textContent += ` Last scope: ${s.lastDecision.objective.slice(0, 80)}${s.lastDecision.objective.length > 80 ? "…" : ""}`;
  }
}

document.getElementById("scope")!.addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url?.startsWith("http")) {
    const url = chrome.runtime.getURL("ui/gate.html");
    await chrome.tabs.create({ url });
    window.close();
    return;
  }
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["content.js"],
    });
    await chrome.tabs.sendMessage(tab.id, { type: "sg:showModal" });
  } catch {
    const url = chrome.runtime.getURL("ui/gate.html");
    await chrome.tabs.create({ url });
  }
  window.close();
});

document.getElementById("pause")!.addEventListener("click", async () => {
  await chrome.runtime.sendMessage({ type: "sg:pause" });
  await refresh();
});

void refresh();
