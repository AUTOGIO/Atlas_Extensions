export interface ChecklistState {
  objective: string;
  mve: string;
  risk: string;
  nextStep: string;
  stopCondition: string;
  redesignMode: boolean;
  collapsed: boolean;
}

export const SCHEMA_VERSION = "eko:v3";

export function storageKey(hostname: string): string {
  return `${SCHEMA_VERSION}:${hostname}`;
}

export function blankChecklist(): ChecklistState {
  return {
    objective: "",
    mve: "",
    risk: "",
    nextStep: "",
    stopCondition: "",
    redesignMode: false,
    collapsed: false,
  };
}

export function sanitizeChecklist(parsed: Partial<ChecklistState> | undefined): ChecklistState {
  const base = blankChecklist();
  if (!parsed) return base;
  return {
    objective: String(parsed.objective ?? ""),
    mve: String(parsed.mve ?? ""),
    risk: String(parsed.risk ?? ""),
    nextStep: String(parsed.nextStep ?? ""),
    stopCondition: String(parsed.stopCondition ?? ""),
    redesignMode: Boolean(parsed.redesignMode),
    collapsed: Boolean(parsed.collapsed),
  };
}

export function buildMarkdown(hostname: string, state: ChecklistState): string {
  return `# Execution checklist — ${hostname}

- Objective: ${state.objective.trim() || "—"}
- MVE / slice: ${state.mve.trim() || "—"}
- Risk / assumption: ${state.risk.trim() || "—"}
- Next concrete step: ${state.nextStep.trim() || "—"}
- Stop condition: ${state.stopCondition.trim() || "—"}

Redesign / replan toggle: ${state.redesignMode ? "on" : "off"}
`;
}

export function executionGuardMessage(state: ChecklistState): string | null {
  if (!state.redesignMode) return null;
  const missing: string[] = [];
  if (!state.objective.trim()) missing.push("objective");
  if (!state.mve.trim()) missing.push("MVE");
  if (!state.nextStep.trim()) missing.push("next step");
  if (missing.length === 0) return null;
  return `Execution mode: complete ${missing.join(", ")} before redesigning flows or UX.`;
}
