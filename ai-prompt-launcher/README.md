# AI Prompt Launcher

Manifest **V3** extension: reusable prompts stored in `chrome.storage.local`, inject into **ChatGPT**, **Claude**, **Gemini**, and **Grok** (plus `x.com` Grok routes) using lightweight DOM selectors. **No remote logging.**

## Atlas compatibility

ChatGPT **Atlas** is Chromium-class. If its extension APIs match Chrome MV3, load `dist/` as unpacked. If a feature fails (e.g. content script registration), compare with stock Chrome; see root [../README.md](../README.md).

## Layout

- `manifest.json` — MV3 manifest
- `src/background.ts` — inject orchestration, keyboard command
- `src/content.ts` — standalone script (no imports) for broad content-script compatibility
- `src/popup.ts` / `src/ui/popup.html` — search, filter, CRUD, inject
- `src/options.ts` / `src/ui/options.html` — JSON import/export
- `src/storage.ts` — prompt library + seeds
- `src/types.ts` — shared types
- `src/utils/sites.ts` — URL classification (tested)
- `src/utils/selectors.ts` — selector maps (tested; keep in sync with `content.ts`)

## Permissions

| Permission / hosts | Why |
|--------------------|-----|
| `storage` | Local prompt library |
| `tabs` | Resolve active tab for injection |
| `activeTab` | Safer access to the current tab when using the action |
| `scripting` | Reserved for future programmatic injection (messaging used when content script is present) |
| Hosts (ChatGPT, Claude, Gemini, Grok, x.com) | Content scripts and messaging targets only |

## Build

```bash
cd ai-prompt-launcher
npm install
npm test
npm run build
```

Load **`dist/`** as unpacked in your Chromium-class browser.

## Keyboard

- **Inject last-used prompt**: `Alt+Shift+L` (change under extension shortcuts)

## License

Use per your policy.
