# Scope Governor

Production-minded **Manifest V3** extension for **Chromium-class browsers**, tuned for **low CPU/RAM** (event-driven tab tracking, debounced recomputation, capped session storage, no network analytics).

## Atlas compatibility (verified stance)

- **ChatGPT Atlas is Chromium-based** (OpenAI’s Atlas / OWL architecture). Some builds may expose **`atlas://extensions`** or a Settings entry for **Load unpacked**; others may not. See root [../README.md](../README.md) and [../status.md](../status.md).
- This project targets **`chrome.*` / MV3** as the **primary adapter**. If Atlas exposes the same extension surface as Chrome/Edge, load the `dist/` folder unchanged.
- If Atlas **omits or gates** an API, apply the **adapter notes** in [docs/atlas-adapter.md](docs/atlas-adapter.md).

## File tree

```
scope-governor/
├── manifest.json
├── package.json
├── tsconfig.json
├── vitest.config.ts
├── scripts/
│   └── copy-static.mjs
├── src/
│   ├── background.ts
│   ├── content.ts
│   ├── popup.ts
│   ├── options.ts
│   ├── gate.ts
│   ├── storage.ts
│   ├── types.ts
│   ├── styles/
│   │   └── overlay.css
│   ├── ui/
│   │   ├── gate.html
│   │   ├── options.html
│   │   └── popup.html
│   └── utils/
│       ├── clustering.ts
│       ├── normalize.ts
│       ├── similarity.ts
│       └── url-guard.ts
├── tests/
│   ├── clustering.test.ts
│   ├── normalize.test.ts
│   ├── similarity.test.ts
│   ├── storage-resilience.test.ts
│   └── injection-guard.test.ts
└── docs/
    └── atlas-adapter.md
```

After `npm run build`, load the **`dist/`** folder (compiled JS + copied manifest/assets).

## Install / run (macOS)

1. **Build**
   ```bash
   cd scope-governor
   npm install
   npm run build
   ```
2. **Load unpacked** in the Chromium-class browser (see root **README** for Atlas vs Chrome):
   - **Chrome:** `chrome://extensions` → Developer Mode → *Load unpacked* → pick `scope-governor/dist`.
   - **ChatGPT Atlas:** try **`atlas://extensions`** in the address bar; if unavailable, use **Chrome** with the same `dist/` path.
3. **Pin** the toolbar action if needed; open **Settings** from the popup.

### Keyboard shortcuts

Commands are declared in `manifest.json` (**Scope Governor** group in the browser shortcut settings):

- **Open scope prompt** (default `Alt+Shift+Y`)
- **Pause research 15m** (default `Alt+Shift+P`)

## Permission rationale

| Permission / host access | Why |
|--------------------------|-----|
| `storage` | `chrome.storage.local` for settings; `chrome.storage.session` capped ephemeral session metadata. |
| `tabs` | Read tab metadata (URL/title/opener) for clustering; drive badge + messaging. |
| `scripting` | Inject the lightweight overlay only when needed (no always-on content script in manifest). |
| `webNavigation` | Main-frame `onCommitted` hook to **strict-mode gate** before a related navigation completes. |
| `<all_urls>` host permission | Navigation events + injection across `http(s)` pages. **No remote code**, no analytics endpoints. |

**Not requested:** `webRequest` blocking, `declarativeNetRequest`, `cookies`, `history`, broad `content_scripts` on every page.

## Behavior summary

- **Related tabs:** domain key + title/path token Jaccard + opener-tab relationship (see `src/lib/similarity.ts`).
- **Default threshold:** 6 **unique** related tabs in **15 minutes** (configurable).
- **Gentle mode:** badge + banner/modal overlay on the active tab (injection may fail on restricted URLs).
- **Strict mode:** after threshold, **related** top-level navigations are redirected to `ui/gate.html` with return URL; **Save scope**, **Override**, or **Pause 15m**.
- **Incognito:** skipped by default when “Skip incognito” is on.

## Local storage & privacy

- Persists **settings** in `chrome.storage.local`.
- Keeps **session clusters / timestamps / last decision text** in `chrome.storage.session` (ephemeral; cleared when the browser session ends — see Chromium `storage.session` semantics).
- **No page body capture**, no remote logging, no third-party analytics.

## Test plan

1. **Unit:** `npm test` — clustering, normalization, similarity heuristics, injection URL guard, session read resilience.
2. **Manual — gentle:** set threshold **3**, window **15**, open 3 related docs tabs on the same site within the window → banner + badge.
3. **Manual — strict:** same but **strict** mode → 4th related navigation should hit **gate** page; **Save scope** returns to target.
4. **Override:** from gate, **Open with override only** → lands on target; blocking relaxed until next exceed (policy: override clears active block flags).
5. **Pause:** pause 15m → no new threshold actions until window expires (alarm clears flags).
6. **Excluded domains:** add your mail host → no clustering from that host.
7. **Incognito:** with skip on, incognito tabs ignored.
8. **Session restore:** many restored tabs — watch CPU: should debounce per tab; no continuous polling.

## Known Atlas compatibility risks

- **Extension menu / developer mode** may differ from Chrome; undocumented API differences on **beta** macOS builds.
- **`chrome.storage.session`** or **`chrome.alarms`** edge cases if Atlas throttles background work aggressively.
- **`scripting.executeScript` / `tabs.sendMessage`** failures on **restricted** or **proprietary** Atlas pages (sidebar / internal `chrome://`-like URLs).
- **Commands** shortcut conflicts with Atlas shortcuts.

## Minimal roadmap

- Optional **side panel** UI if Atlas supports `sidePanel` consistently.
- **Per-window** clusters instead of global session (if users want isolation).
- **Export / import settings** (JSON) without cloud.
- Smarter **cross-domain** topic clustering (still local; still capped), only if false negatives become painful.

## Development

```bash
npm run watch     # tsc -w (run copy-static after first build or on manifest/html changes)
npm test
```

## License

Use and modify per your project’s policy (no license file bundled here).
