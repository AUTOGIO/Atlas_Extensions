# Atlas Extensions — build / install status

**Host:** workstation build (Darwin)  
**Workspace:** `/Users/giovannini_nuovo/Documents/GitHub/Atlas_Extensions`  
**Last verified:** `2026-05-16` (`./verify-all.sh` succeeding locally)

## 1. Build + unit tests

| Extension | `npm run build` | `npm test` | `dist/manifest.json` |
|-----------|-----------------|------------|----------------------|
| scope-governor | OK | 12 passed | OK |
| ai-prompt-launcher | OK | 5 passed | OK |
| tab-compression-console | OK | 4 passed | OK |
| ai-tool-router | OK | 6 passed | OK |
| execution-checklist-overlay | OK | 5 passed | OK |
| github-repo-radar | OK | 3 passed | OK |
| finance-research-capture | OK | 2 passed | OK |

## 2. Install into ChatGPT Atlas

**Automation:** not exercised here beyond confirming `/Applications/ChatGPT Atlas.app` exists. Chromium-class extensions normally load via **`Load unpacked`** when developer surfaces are exposed.

This report therefore does **not** claim each MV3 bundle is presently enabled inside Atlas for this macOS beta.

Manual steps mirror the root README (try `atlas://extensions`; if absent, replicate in Chrome `chrome://extensions`).

### Load targets (seven `dist/` trees)

```
/Users/giovannini_nuovo/Documents/GitHub/Atlas_Extensions/scope-governor/dist
/Users/giovannini_nuovo/Documents/GitHub/Atlas_Extensions/ai-prompt-launcher/dist
/Users/giovannini_nuovo/Documents/GitHub/Atlas_Extensions/tab-compression-console/dist
/Users/giovannini_nuovo/Documents/GitHub/Atlas_Extensions/ai-tool-router/dist
/Users/giovannini_nuovo/Documents/GitHub/Atlas_Extensions/execution-checklist-overlay/dist
/Users/giovannini_nuovo/Documents/GitHub/Atlas_Extensions/github-repo-radar/dist
/Users/giovannini_nuovo/Documents/GitHub/Atlas_Extensions/finance-research-capture/dist
```

### Running telemetry

| Extension | Built | Loaded in Atlas | Enabled | Runtime smoke |
|-----------|-------|-----------------|--------|---------------|
| All seven | ✅ via scripts | ⚠️ **Manual UI required** | Unknown | Unknown |

Treat **Atlas** parity as best-eff until you confirm toolbar icons stay responsive under OWL throttling.

## 3. Adapter path (Atlas blocks unpacking)

Chrome → `chrome://extensions` → Developer mode → **Load unpacked** with the identical `dist/` directories above.

## 4. Notable caveats

- AI Prompt Launcher selectors still brittle when vendors ship DOM changes.
- GitHub Radar only sees what GitHub renders in the DOM — private repos obey your session cookies; nothing syncs centrally.
- Finance Capture cannot silently drop files into arbitrary absolute POSIX paths unless the user grants a folder via Options.
- Execution overlay injects a shadow panel; some hosts forbid `closed` shadows—if that ever regresses flip to open shadow.
- Repo Radar filenames are basenames scraped from anchors; nested monorepo detection may need cloning for ground truth.

## 5. Next checks

Smoke `atlas://extensions` once on a GA Atlas build and capture authoritative menu strings for documentation.
