# Atlas / Chromium extension adapter notes

Scope Governor is implemented against **standard MV3** (`manifest_version: 3`) with TypeScript `chrome.*` typings.

## Expected working surface

These APIs are **required** for full functionality:

- `chrome.tabs` (query, onCreated, onUpdated, onRemoved, sendMessage)
- `chrome.windows` (getLastFocused)
- `chrome.webNavigation` (`onCommitted`, `frameId === 0`)
- `chrome.scripting` (`executeScript`)
- `chrome.storage.local` + `chrome.storage.session`
- `chrome.runtime` (onMessage, getURL, onInstalled)
- `chrome.alarms`
- `chrome.action` (badge)

## Graceful degradation matrix

| Missing / broken API | Degraded behavior |
|----------------------|-------------------|
| `webNavigation` | **Strict mode** gates won’t run; gentle mode + badge still work. |
| `scripting` | Overlays won’t inject; popup/gate/options remain usable. |
| `storage.session` | Fall back: patch build to use `storage.local` keys with TTL + max entries (not shipped by default to keep permissions minimal and data ephemeral-by-default). |
| `commands` | Shortcuts absent; use popup / gate flows only. |

## Implementation seam

- **Background (`src/background.ts`)** is the only module that should accumulate new browser-specific branches.
- **Pure logic** lives in `src/utils/*` and is unit-tested without a browser.

## Operational assumptions on ChatGPT Atlas

Atlas is a **Chromium-class** browser but may **restrict** developer extensions or certain APIs. Treat first-run validation as:

1. Load unpacked from `dist/`.
2. Confirm **service worker** starts (`chrome://extensions` → Scope Governor).
3. Toggle **strict** mode, exceed threshold, verify **gate** navigation (or use **Chrome** `chrome://extensions` if Atlas hides service worker status).

If step 3 fails while gentle mode works, Atlas likely limits `webNavigation` or tab redirect policies—keep strict mode off and rely on overlays + badge.
