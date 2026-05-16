export type ToolId =
  | "chatgpt"
  | "claude"
  | "cursor"
  | "desktop-commander"
  | "perplexity"
  | "split";

export type Tri = boolean | null;

export interface RouteSignals {
  coding: boolean;
  research: boolean;
  localAutomation: boolean;
  architectureHeavy: boolean;
}

export interface RouteDecision {
  tool: ToolId;
  reason: string;
}

export interface OverrideRule {
  id: string;
  label: string;
  coding: Tri;
  research: Tri;
  localAutomation: Tri;
  architectureHeavy: Tri;
  tool: ToolId;
}

export interface ToolUrls {
  chatgpt: string;
  claude: string;
  cursor: string;
  desktopCommander: string;
  perplexity: string;
}

export interface PromptTemplates {
  chatgpt: string;
  claude: string;
  cursor: string;
  desktopCommander: string;
  perplexity: string;
  split: string;
}

export interface RouterStored {
  toolUrls: ToolUrls;
  promptTemplates: PromptTemplates;
  overrideRules: OverrideRule[];
}

export const STORAGE_KEY = "aiToolRouter:v1";
