# Groups Feed Cleaner

> `src/modules/feed-cleaners/groups-cleaner.js` — Cleans multi-group aggregated streams (tail-scanning last 25 posts) and single group walls.

## Key Behavior

- **Zero-copy post iteration & empty check**: Iterates `doc.querySelectorAll(query)` directly (no `Array.from()`) and skips empty posts with `post.firstChild === null`.
- **Settled post memoization with `echoCount` parity**: Skips unchanged settled surviving posts via `scannedGroupsPostsCache` while still resetting `VARS.echoCount = 0` so consecutive hidden post grouping remains exact.
- **Clean container stamping & block cache reset**: Resets `getPostBlocks` cache at pass start via `resetPostBlocksCache()`, uses `nf_hasAnimatedGifContent` / `nf_hideNumberOfShares` directly, and calls `stampContainerClean(mainColumn)` and `stampContainerClean(elDialog)`.

## Usage

```js
import { mopUpTheGroupsFeed } from '@/modules/feed-cleaners/groups-cleaner.js';

mopUpTheGroupsFeed({ VARS, KeyWords, postObscurer, gf_isTheHouseDirty, masterKeyWords, doc, windowObj });
```

---

<details>
<summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>

*Extends the Key Behavior above with exact symbols, invariants, and cross-module dependencies.*

### Exports & Constants
- `mopUpTheGroupsFeed({ VARS, KeyWords, postObscurer, isTheHouseDirty, gf_isTheHouseDirty, masterKeyWords, log, doc, windowObj }) -> void`

### State & Invariants
- `scannedGroupsPostsCache`: `WeakMap` storing settled surviving group post signatures.
- Multi-group stream scans only indices `Math.max(0, count - 25)..count - 1`.

### Execution Rules
- Resets `VARS.echoCount = 0` on every visible post (including cached skipped posts) and increments on hidden posts.

### Codebase Coupling
- **Re-exported by**: `src/modules/feed-cleaners/index.js`
- **Dependencies**: `@/modules/detection/index.js`, `stampContainerClean` from `@/modules/dirty-checker/index.js`, `./post-cache.js`.
- **Tests**: `tests/feed-cleaners/feed-cleaners.test.js`

</details>
