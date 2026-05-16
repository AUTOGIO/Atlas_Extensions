export type PromptMode =
  | "Audit"
  | "Debug"
  | "Execute"
  | "Simplify"
  | "Research"
  | "Codex"
  | "Desktop Commander";

export interface PromptEntry {
  id: string;
  mode: PromptMode;
  title: string;
  body: string;
  createdAt: number;
  updatedAt: number;
}

export interface PromptLibrary {
  prompts: PromptEntry[];
  lastPromptId?: string;
}

export const STORAGE_KEY = "apl_library_v1";

export const PROMPT_MODES: PromptMode[] = [
  "Audit",
  "Debug",
  "Execute",
  "Simplify",
  "Research",
  "Codex",
  "Desktop Commander",
];
