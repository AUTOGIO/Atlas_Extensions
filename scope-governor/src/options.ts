import { loadSettings, saveSettings } from "./storage.js";
import type { StrictnessMode } from "./types.js";

const form = document.getElementById("form") as HTMLFormElement;
const status = document.getElementById("status") as HTMLParagraphElement;

async function init(): Promise<void> {
  const s = await loadSettings();
  (document.getElementById("threshold") as HTMLInputElement).value = String(s.threshold);
  (document.getElementById("window") as HTMLInputElement).value = String(s.windowMinutes);
  (document.getElementById("mode") as HTMLSelectElement).value = s.mode;
  (document.getElementById("skip") as HTMLSelectElement).value = s.skipIncognito ? "yes" : "no";
  (document.getElementById("excluded") as HTMLTextAreaElement).value = s.excludedDomains.join("\n");
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(form);
  const threshold = Number(fd.get("threshold"));
  const windowMinutes = Number(fd.get("window"));
  const mode = String(fd.get("mode")) as StrictnessMode;
  const skipIncognito = String(fd.get("skip")) === "yes";
  const excludedRaw = String(fd.get("excluded") ?? "");
  const excludedDomains = excludedRaw
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);

  await saveSettings({
    threshold: Number.isFinite(threshold) ? Math.max(2, Math.min(50, threshold)) : 6,
    windowMinutes: Number.isFinite(windowMinutes) ? Math.max(3, Math.min(240, windowMinutes)) : 15,
    mode: mode === "strict" ? "strict" : "gentle",
    excludedDomains,
    skipIncognito,
  });
  status.textContent = "Saved.";
  setTimeout(() => {
    status.textContent = "";
  }, 1800);
});

void init();
