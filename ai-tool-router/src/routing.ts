import type { OverrideRule, RouteDecision, RouteSignals, ToolId, Tri } from "./types.js";

function triMatch(condition: Tri, actual: boolean): boolean {
  if (condition === null) return true;
  return condition === actual;
}

function ruleMatches(r: OverrideRule, s: RouteSignals): boolean {
  return (
    triMatch(r.coding, s.coding) &&
    triMatch(r.research, s.research) &&
    triMatch(r.localAutomation, s.localAutomation) &&
    triMatch(r.architectureHeavy, s.architectureHeavy)
  );
}

export function primaryMixCount(signals: Omit<RouteSignals, "architectureHeavy">): number {
  return (signals.coding ? 1 : 0) + (signals.research ? 1 : 0) + (signals.localAutomation ? 1 : 0);
}

export function defaultRoute(signals: RouteSignals): RouteDecision {
  const mix = primaryMixCount(signals);
  if (mix >= 2) {
    return {
      tool: "split",
      reason: "Mixed coding / research / local automation → split into one lane before tooling up.",
    };
  }

  if (signals.localAutomation) {
    return {
      tool: "desktop-commander",
      reason: "Local filesystem or macOS automation → Desktop Commander is the safest default.",
    };
  }

  if (signals.coding && signals.architectureHeavy) {
    return {
      tool: "claude",
      reason: "Coding with architecture or refactor scope → Claude excels at longer structured reasoning.",
    };
  }

  if (signals.coding) {
    return {
      tool: "cursor",
      reason: "Implementation work → Cursor is tuned for iterative coding workflows.",
    };
  }

  if (signals.research) {
    return {
      tool: "perplexity",
      reason: "Source-grounded research → Perplexity is the strongest default among this set.",
    };
  }

  return {
    tool: "chatgpt",
    reason: "General reasoning / writing without coding, research lanes, or local automation → ChatGPT.",
  };
}

export function routeWithOverrides(rules: OverrideRule[], signals: RouteSignals): RouteDecision {
  for (const rule of rules) {
    if (ruleMatches(rule, signals)) {
      return {
        tool: rule.tool,
        reason: `Matched your custom rule "${rule.label}".`,
      };
    }
  }
  return defaultRoute(signals);
}

export function buildPrompt(
  tool: ToolId,
  templates: import("./types.js").PromptTemplates,
  taskHint: string
): string {
  const hint = taskHint.trim() || "(describe the task)";
  switch (tool) {
    case "chatgpt":
      return interpolate(templates.chatgpt, hint);
    case "claude":
      return interpolate(templates.claude, hint);
    case "cursor":
      return interpolate(templates.cursor, hint);
    case "desktop-commander":
      return interpolate(templates.desktopCommander, hint);
    case "perplexity":
      return interpolate(templates.perplexity, hint);
    case "split":
      return interpolate(templates.split, hint);
    default:
      return hint;
  }
}

function interpolate(body: string, hint: string): string {
  return body.replace(/\{\{task\}\}/g, hint).replace(/\{task\}/g, hint);
}
