import { describe, expect, it } from "vitest";
import { composeFinanceMarkdown, filenameForCapture } from "../src/note-markdown";
import type { FinanceCaptureInput } from "../src/types";

const BASE: FinanceCaptureInput = {
  title: "Brent curve shift",
  sourceDomain: "ft.com",
  url: "https://ft.com/content/demo",
  capturedAtISO: "2026-05-16T12:34:56.000Z",
  classification: "brazil",
  tags: "crude, OPEC",
  thesis: "Watch backwardation easing.",
  keyFacts: "Inventories draw.",
  risks: "Survey noise.",
  followUp: "Check EIA tonight.",
  analystNote: "Pair with FX view.",
};

describe("finance note markdown", () => {
  it("renders scaffold headings", () => {
    const md = composeFinanceMarkdown(BASE);
    expect(md).toContain("# Finance Research Note");
    expect(md).toContain("Classification:\n\nBrazil");
    expect(md).toContain("## Thesis");
    expect(md).toContain(BASE.followUp);
  });

  it("builds deterministic filenames", () => {
    expect(filenameForCapture(BASE)).toMatch(/^2026-05-16-/);
  });
});
