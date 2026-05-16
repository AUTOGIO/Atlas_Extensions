import type { ScopeDecision } from "./types.js";

function qs(name: string): string | null {
  const u = new URL(window.location.href);
  return u.searchParams.get(name);
}

const target = qs("target");
const clusterId = qs("cluster");

const targetLine = document.getElementById("targetLine")!;
if (targetLine) {
  try {
    const host = new URL(target || "about:blank").hostname;
    targetLine.textContent = target
      ? `Target host: ${host} — confirm your scope before continuing.`
      : "No target URL provided. You can still record a scope.";
  } catch {
    targetLine.textContent = "Confirm your scope before continuing.";
  }
}

const form = document.getElementById("scopeForm") as HTMLFormElement;
const saveBtn = document.getElementById("saveBtn") as HTMLButtonElement;
const overrideBtn = document.getElementById("overrideBtn") as HTMLButtonElement;
const pauseBtn = document.getElementById("pauseBtn") as HTMLButtonElement;

async function goTarget(): Promise<void> {
  if (!target) {
    window.close();
    return;
  }
  window.location.replace(target);
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(form);
  const objective = String(fd.get("objective") ?? "").trim();
  const stopCondition = String(fd.get("stopCondition") ?? "").trim();
  const nextAction = String(fd.get("nextAction") ?? "").trim();
  if (!objective || !stopCondition || !nextAction) return;
  saveBtn.disabled = true;
  const payload: ScopeDecision = {
    objective,
    stopCondition,
    nextAction,
    recordedAt: Date.now(),
    clusterId: clusterId || undefined,
  };
  await chrome.runtime.sendMessage({ type: "sg:saveScope", payload });
  await goTarget();
});

overrideBtn.addEventListener("click", async () => {
  const note = String(new FormData(form).get("override") ?? "").trim();
  await chrome.runtime.sendMessage({
    type: "sg:override",
    reason: note || "override_from_gate",
  });
  await goTarget();
});

pauseBtn.addEventListener("click", async () => {
  await chrome.runtime.sendMessage({ type: "sg:pause" });
  if (target) {
    window.location.replace(target);
  } else {
    window.close();
  }
});
