# Atlas Extensions (local-first MV3)

Seven minimal **TypeScript / Manifest V3** helpers for Chromium-class shells (including **ChatGPT Atlas**, OWL-derived). Builds stay on disk — **local storage**, **no vendor analytics hooks**, intentionally **narrow permissions**.

| # | Extension | Folder | Role |
|---|-----------|--------|------|
| 1 | Scope Governor | `scope-governor/` | Related-tab spiral heuristics + scope prompts / gate |
| 2 | AI Prompt Launcher | `ai-prompt-launcher/` | Library of prompts injected into ChatGPT / Claude / Gemini / Grok |
| 3 | Tab Compression Console | `tab-compression-console/` | Collapse browsing sessions into Markdown + vault / Downloads save |
| 4 | AI Tool Router | `ai-tool-router/` | Decide ChatGPT vs Claude vs Cursor vs Desktop Commander vs Perplexity with editable rules |
| 5 | Execution Checklist Overlay | `execution-checklist-overlay/` | Floating execution-first checklist overlay on AI + Git hubs |
| 6 | GitHub Repo Radar | `github-repo-radar/` | Repo-page stack skim + auditor prompt dossier |
| 7 | Finance Research Capture | `finance-research-capture/` | Article → structured GMC-style Markdown note with vault/download export |

Each project ships its own README with precise permission rationales plus how to sanity load in Atlas or Chrome.

## ChatGPT Atlas compatibility (honest stance)

- Atlas behaves like Chromium for many `chrome.*` MV3 APIs, yet **menus and policies drift** beta-to-beta — treat **manual “Load unpacked”** as authoritative.
- `ChatGPT Atlas.app` exists on this workstation (`/Applications/ChatGPT Atlas.app`), **but automation to enable/disable developer extensions isn’t documented or exposed here**.
- Prefer **Chrome `chrome://extensions`** if Atlas hides developer surfaces.

## Quick build / verify all

```bash
./install-all.sh
./build-all.sh
./develop-all.sh
./verify-all.sh
```

## Typical manual load paths

1. Open **Atlas** → try `atlas://extensions` **or** use the app menu Search for **Extensions / Developer**.
2. Enable **Developer mode** → **Load unpacked** → choose each project’s **`dist/`** folder.
3. Pin actions if you rely on toolbar pop-ups.

Suggested absolute paths:

- `/Users/giovannini_nuovo/Documents/GitHub/Atlas_Extensions/scope-governor/dist`
- `/Users/giovannini_nuovo/Documents/GitHub/Atlas_Extensions/ai-prompt-launcher/dist`
- `/Users/giovannini_nuovo/Documents/GitHub/Atlas_Extensions/tab-compression-console/dist`
- `/Users/giovannini_nuovo/Documents/GitHub/Atlas_Extensions/ai-tool-router/dist`
- `/Users/giovannini_nuovo/Documents/GitHub/Atlas_Extensions/execution-checklist-overlay/dist`
- `/Users/giovannini_nuovo/Documents/GitHub/Atlas_Extensions/github-repo-radar/dist`
- `/Users/giovannini_nuovo/Documents/GitHub/Atlas_Extensions/finance-research-capture/dist`

If Atlas blocks unpacking, duplicate the same folders inside **Chrome**.

## Scripts

| Script | Purpose |
|--------|---------|
| `./install-all.sh` | Runs `npm install` for every extension |
| `./build-all.sh` | Runs `npm run build` (TypeScript compile + asset copy) |
| `./develop-all.sh` | Builds all extensions once, then runs `npm run watch` for each |
| `./verify-all.sh` | `npm test` per project _and_ checks `dist/manifest.json` |

## Path notes worth repeating

- **Tab Compression / Finance Capture** Downloads fallbacks are **relative to the browser downloads root** (`Atlas_Extensions/exports/…`), not magically mapped to arbitrary absolute macOS folders.
- Wiring a **real Obsidian / vault folder** happens through each extension’s Options page **`showDirectoryPicker`** handle (persisted locally in IndexedDB).

See `status.md` for latest local build telemetry from this checkout.
