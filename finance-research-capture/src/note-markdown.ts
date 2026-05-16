import type { FinanceCaptureInput, FinanceClassification } from "./types.js";

function classificationLabel(value: FinanceClassification): string {
  if (value === "brazil") return "Brazil";
  return value;
}

export function composeFinanceMarkdown(input: FinanceCaptureInput): string {
  return `# Finance Research Note

Title:

${input.title}

Source:

${input.sourceDomain}

URL:

${input.url}

Date captured:

${input.capturedAtISO}

Classification:

${classificationLabel(input.classification)}

Tags:

${input.tags || "—"}

## Thesis



${input.thesis || ""}


## Key facts



${input.keyFacts || ""}


## Risks



${input.risks || ""}


## Follow-up



${input.followUp || ""}



## Analyst note



${input.analystNote || ""}
`;
}

export function filenameForCapture(input: FinanceCaptureInput): string {
  const day = input.capturedAtISO.slice(0, 10);
  const slug = input.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 54);
  return `${day}-${slug || "finance-note"}.md`;
}
