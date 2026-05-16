import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { loadSettings, saveSettings } from "../src/storage";

describe("storage read/write", () => {
  const store: Record<string, unknown> = {};

  beforeEach(() => {
    vi.stubGlobal("chrome", {
      storage: {
        local: {
          get: vi.fn((key: string) => Promise.resolve(key in store ? { [key]: store[key] } : {})),
          set: vi.fn((obj: Record<string, unknown>) => {
            Object.assign(store, obj);
            return Promise.resolve();
          }),
        },
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    for (const k of Object.keys(store)) delete store[k];
    vi.resetModules();
  });

  it("round-trips settings", async () => {
    await saveSettings({ fallbackDownloadSubpath: "custom/path" });
    const s = await loadSettings();
    expect(s.fallbackDownloadSubpath).toBe("custom/path");
  });
});
