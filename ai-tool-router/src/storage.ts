import type {
  OverrideRule,
  PromptTemplates,
  RouterStored,
  ToolUrls,
} from "./types.js";
import { STORAGE_KEY } from "./types.js";

const DEFAULT_TOOL_URLS: ToolUrls = {
  chatgpt: "https://chatgpt.com/",
  claude: "https://claude.ai/",
  cursor: "https://cursor.com/",
  desktopCommander: "",
  perplexity: "https://www.perplexity.ai/",
};

const DEFAULT_PROMPTS: PromptTemplates = {
  chatgpt:
    "Goal: clarify and execute the following objective with concise steps and explicit assumptions.\n\nTask:\n{{task}}",
  claude:
    "You are my architecture pair: trace trade-offs, propose a phased plan, and call out risks for:\n\n{{task}}",
  cursor:
    "Implement and verify in-repo for:\n{{task}}\n\nConstraints: smallest diff, tight tests where applicable.",
  desktopCommander:
    "Operate locally-first on macOS: enumerate files/commands safely, propose a dry run, then the exact steps for:\n{{task}}",
  perplexity:
    "Ground answers in current sources where possible about:\n{{task}}\n\nCite or summarize evidence with timestamps where relevant.",
  split:
    "Partition this messy objective into discrete coding-only, research-only, and local-automation lanes before execution:\n\n{{task}}",
};

const DEFAULT_OVERRIDES: OverrideRule[] = [];

export function defaultStored(): RouterStored {
  return {
    toolUrls: { ...DEFAULT_TOOL_URLS },
    promptTemplates: { ...DEFAULT_PROMPTS },
    overrideRules: [...DEFAULT_OVERRIDES],
  };
}

export async function loadStored(): Promise<RouterStored> {
  const raw = await chrome.storage.local.get(STORAGE_KEY);
  const v = raw[STORAGE_KEY] as RouterStored | undefined;
  if (!v) return defaultStored();
  return {
    toolUrls: { ...DEFAULT_TOOL_URLS, ...(v.toolUrls ?? {}) },
    promptTemplates: { ...DEFAULT_PROMPTS, ...(v.promptTemplates ?? {}) },
    overrideRules: Array.isArray(v.overrideRules) ? v.overrideRules : [],
  };
}

export async function saveStored(data: RouterStored): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY]: data });
}
