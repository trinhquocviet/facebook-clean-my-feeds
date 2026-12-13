# Search Feed Cleaner

> `src/modules/feed-cleaners/search-cleaner.js` — Applies News Feed sponsored and blocked-text filters to Facebook search result streams.

## Key Behavior

- **Zero-serialization empty check & settled cache**: Resets `getPostBlocks` cache at pass start via `resetPostBlocksCache()`, iterates `NodeList` directly, skips empty posts via `post.firstChild === null`, skips unchanged surviving posts via `scannedSearchPostsCache` (resetting `VARS.echoCount = 0`), and stamps `mainColumn` via `stampContainerClean`.

## Usage

```js
import { mopUpTheSearchFeed } from '@/modules/feed-cleaners/search-cleaner.js';

mopUpTheSearchFeed({ VARS, KeyWords, postObscurer, sf_isTheHouseDirty, masterKeyWords, doc, windowObj });
```

---

<details>
<summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>

*Extends the Key Behavior above with exact symbols, invariants, and cross-module dependencies.*

### Exports & Constants
- `mopUpTheSearchFeed({ VARS, KeyWords, postObscurer, isTheHouseDirty, sf_isTheHouseDirty, masterKeyWords, doc, windowObj }, overrideDoc) -> void`

### State & Invariants
- `scannedSearchPostsCache`: `WeakMap` storing surviving search result post signatures.

### Execution Rules
- Scans search posts only when `VARS.Options?.NF_BLOCKED_ENABLED` is truthy; always stamps `mainColumn` clean and resets `VARS.noChangeCounter = 0` when dirty.

### Codebase Coupling
- **Re-exported by**: `src/modules/feed-cleaners/index.js`
- **Dependencies**: `@/modules/detection/index.js`, `stampContainerClean` from `@/modules/dirty-checker/index.js`, `./post-cache.js`.
- **Tests**: `tests/feed-cleaners/feed-cleaners.test.js`

</details>
