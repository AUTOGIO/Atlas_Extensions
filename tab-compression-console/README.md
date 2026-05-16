# Tab Compression Console

Manifest **V3** extension: reads open tabs, groups with lightweight **domain + path** heuristics, builds a **Markdown** snapshot (template below), **copies** to clipboard, **saves** a `.md` file either into an **Obsidian vault folder** (via File System Access + IndexedDB handle) or via **Downloads** under a configurable subpath. **No cloud.**

Default template sections:

- Objective
- Active tabs
- Key links
- Decision needed
- Next action
- Stop condition

## Atlas compatibility

See root [../README.md](../README.md). Requires Chromium extension APIs: `tabs`, `downloads`, `storage`, and (in Options) `showDirectoryPicker` for vault linking.

## Layout

- `manifest.json`
- `src/background.ts` — minimal service worker
- `src/popup.ts` / `src/ui/popup.html` — preview, copy, save
- `src/options.ts` / `src/ui/options.html` — vault folder link, downloads fallback path
- `src/storage.ts` — settings
- `src/types.ts`
- `src/utils/` — `group-tabs.ts`, `markdown.ts`, `normalize.ts`, `vault-idb.ts`

## Permissions

| Permission | Why |
|------------|-----|
| `tabs` | List tab titles/URLs for snapshot |
| `storage` | Settings (`fallbackDownloadSubpath`) |
| `downloads` | Save Markdown when no vault handle is configured (relative to Downloads) |

**Obsidian path:** Browsers cannot write arbitrary absolute paths. Use **Options → Choose Obsidian vault folder**. Files go to `[vault]/Atlas Snapshots/YYYY-MM-DD_HH-mm-research-snapshot.md`.

Without a vault handle, the extension downloads to: `[Downloads]/Atlas_Extensions/exports/` by default (same relative layout as the monorepo’s `exports` folder name).

## Build

```bash
cd tab-compression-console
npm install
npm test
npm run build
```

Load **`dist/`** unpacked.

## License

Use per your policy.
