import type { PromptEntry, PromptLibrary, PromptMode } from "./types.js";
import { STORAGE_KEY } from "./types.js";

function id(): string {
  return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

export function seedPrompts(): PromptEntry[] {
  const now = Date.now();
  const seeds: { mode: PromptMode; title: string; body: string }[] = [
    {
      mode: "Audit",
      title: "Audit",
      body: "Audit the following for correctness, gaps, risks, and improvements…",
    },
    {
      mode: "Debug",
      title: "Debug",
      body: "Find the bug, explain root cause, propose minimal fix…",
    },
    {
      mode: "Execute",
      title: "Execute",
      body: "Produce a step-by-step implementation with files, commands, and validation…",
    },
    {
      mode: "Simplify",
      title: "Simplify",
      body: "Simplify this while preserving intent, constraints, and precision…",
    },
    {
      mode: "Research",
      title: "Research",
      body: "Research this using reliable sources, compare evidence, cite claims…",
    },
    {
      mode: "Codex",
      title: "Codex",
      body: "Act as a senior coding agent. Modify only necessary files…",
    },
    {
      mode: "Desktop Commander",
      title: "Desktop Commander",
      body: "Use local-first macOS-safe commands. Validate before changing files…",
    },
  ];
  return seeds.map((s, i) => ({
    id: id() + i,
    mode: s.mode,
    title: s.title,
    body: s.body,
    createdAt: now,
    updatedAt: now,
  }));
}

export async function loadLibrary(): Promise<PromptLibrary> {
  const raw = await chrome.storage.local.get(STORAGE_KEY);
  const lib = raw[STORAGE_KEY] as PromptLibrary | undefined;
  if (!lib?.prompts?.length) {
    const fresh: PromptLibrary = { prompts: seedPrompts() };
    await chrome.storage.local.set({ [STORAGE_KEY]: fresh });
    return fresh;
  }
  return lib;
}

export async function saveLibrary(lib: PromptLibrary): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY]: lib });
}

export async function setLastPromptId(pid: string): Promise<void> {
  const lib = await loadLibrary();
  lib.lastPromptId = pid;
  await saveLibrary(lib);
}
