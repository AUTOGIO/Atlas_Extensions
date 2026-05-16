# GitHub Repo Radar

Content script activates on `github.com/{owner}/{repo}` trees. Toolbar popup pings the DOM for README excerpts, heuristic manifest hits, README prose, guessed stack notes, then composes:

> _Act as a senior repository auditor..._

## Permissions

| Permission | Why |
|------------|-----|
| `tabs` | Read active-tab metadata + messaging bridge to the content worker. |

No outbound network besides whatever GitHub itself already renders.

```
npm install
npm run build
npm test
```
