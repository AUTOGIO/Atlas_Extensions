# Execution Checklist Overlay

Invisible-by-default floating checklist for execution discipline on partner AI surfaces (**ChatGPT, Claude, Cursor web, Gemini, Grok/X, GitHub**). Mirrors your fields into `chrome.storage.local` **per hostname** — no scraping of chats.

## Permissions

| Permission | Why |
|------------|-----|
| `storage` | Per-domain Objective / MVE / Risk / Next step / Stop data. |
| Targeted `<host_permissions>` | Allows content script bootstrap + CSS injection URLs only — no omnibus `<all_urls>`. |

## UX notes

Collapse keeps a pill control; Markdown export lands on clipboard; flipping **Discussing redesign** while objective/MVE/next step are empty flashes the execution banner.

```
npm install
npm run build
npm test
```
