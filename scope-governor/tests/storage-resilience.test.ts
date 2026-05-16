import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

describe("session storage read resilience", () => {
  beforeEach(() => {
    vi.stubGlobal("chrome", {
      storage: {
        session: {
          get: vi.fn().mockRejectedValue(new Error("storage.session unavailable (simulated)")),
          set: vi.fn(),
          remove: vi.fn(),
        },
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("returns empty session metadata when session API rejects", async () => {
    const { loadSession } = await import("../src/storage");
    const s = await loadSession();
    expect(s.clusters).toEqual([]);
    expect(s.scopePressure).toBe(false);
  });
});
