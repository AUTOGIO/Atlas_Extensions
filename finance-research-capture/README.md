# Finance Research Capture

Popup-first capture tool for GMC / market workflows. Pulls Title / Domain / URL / timestamp from the active tab, merges analyst fields, emits canonical Markdown (# Finance Research Note …).

Default download path (relative **inside your browser Downloads**) is:

`Atlas_Extensions/exports/finance-research`

### Filesystem realities

Browsers cannot silently write arbitrary macOS filesystem paths (`/Users/...`) without an explicit **`showDirectoryPicker`** grant — use **Options → Choose vault folder** for direct vault writes under a nested `finance-research/` directory, or tolerate the Downloads fallback.

## Permissions

| Permission | Why |
|------------|-----|
| `storage` | Remembers download subpath hints + vault subfolder prefs. |
| `downloads` | Saves Markdown via blob URL when vault handle missing. |
| `tabs` + `activeTab` | Reliable access to foreground article metadata upon popup open. |

```
npm install
npm run build
npm test
```
