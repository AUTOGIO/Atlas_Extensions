# AI Tool Router

Minimal MV3 advisor that translates three booleans (**coding / research / local automation**) + an optional architectural toggle into whichever AI surface you rely on (**ChatGPT, Claude, Cursor, Desktop Commander, Perplexity**), plus a **`split`** state when workloads mix incompatible lanes.

## Permissions

| Permission | Why |
|------------|-----|
| `storage` | Persists editable routing overrides, blueprint prompts, URLs. |
| `tabs` | Opens the routed destination in a new tab when requested. |

## Usage

Toolbar popup collects signals, derives a lane, previews the synthesized prompt (`{{task}}` tokens), lets you override the tool manually, copies to clipboard, and optionally opens URLs defined under **Options**.

## Tests

```
npm install
npm run build
npm test
```
