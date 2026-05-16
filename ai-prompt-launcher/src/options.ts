import type { PromptLibrary } from "./types.js";
import { STORAGE_KEY } from "./types.js";
import { loadLibrary, saveLibrary, seedPrompts } from "./storage.js";

const out = document.getElementById("out") as HTMLTextAreaElement;
const status = document.getElementById("ostatus") as HTMLParagraphElement;

document.getElementById("export")!.addEventListener("click", async () => {
  const lib = await loadLibrary();
  out.value = JSON.stringify(lib, null, 2);
  status.textContent = "Exported current library.";
});

document.getElementById("import")!.addEventListener("click", async () => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(out.value);
  } catch {
    status.textContent = "Invalid JSON.";
    return;
  }
  const p = parsed as Partial<PromptLibrary>;
  if (!Array.isArray(p.prompts)) {
    status.textContent = "JSON must include prompts array.";
    return;
  }
  await saveLibrary({ prompts: p.prompts, lastPromptId: p.lastPromptId });
  status.textContent = "Imported. Reload popup if open.";
});

document.getElementById("reset")!.addEventListener("click", async () => {
  if (!confirm("Reset library to default seed prompts?")) return;
  const fresh: PromptLibrary = { prompts: seedPrompts() };
  await chrome.storage.local.set({ [STORAGE_KEY]: fresh });
  out.value = JSON.stringify(fresh, null, 2);
  status.textContent = "Reset to defaults.";
});

void loadLibrary().then((lib) => {
  out.value = JSON.stringify(lib, null, 2);
});
