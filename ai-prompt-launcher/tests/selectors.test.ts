import { describe, expect, it } from "vitest";
import { SELECTORS } from "../src/utils/selectors";

describe("selector maps", () => {
  it("defines non-empty lists for each AI surface", () => {
    for (const key of Object.keys(SELECTORS) as (keyof typeof SELECTORS)[]) {
      expect(SELECTORS[key].length).toBeGreaterThan(0);
      for (const sel of SELECTORS[key]) {
        expect(sel.length).toBeGreaterThan(3);
      }
    }
  });
});
