# News Feed Cleaner

> `src/modules/feed-cleaners/news-feed-cleaner.js` — Orchestrates News Feed tablist, survey, sidebar, post classification, and in-post scrubbing passes.

## Key Behavior

- **Zero-serialization empty check**: Skips virtualized empty posts via `post.firstChild === null` instead of `post.innerHTML.length === 0`.
- **Settled post memoization**: Uses `scannedPostsCache` (`WeakMap`) via `post-cache.js` to skip full 14-rule re-evaluation on settled unchanged surviving posts.
- **Clean container stamping & block cache reset**: Resets `getPostBlocks` cache at pass start via `resetPostBlocksCache()` and calls `stampContainerClean(mainColumn)` and `stampContainerClean(elDialog)` to update `mainColumnAtt` and drain self-induced `MutationObserver` records.

## Usage

```js
import { mopUpTheNewsFeed } from '@/modules/feed-cleaners/news-feed-cleaner.js';

mopUpTheNewsFeed({ VARS, KeyWords, postObscurer, isTheHouseDirty, masterKeyWords, doc, windowObj });
```

---

<details>
<summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>

*Extends the Key Behavior above with exact symbols, invariants, and cross-module dependencies.*

### Exports & Constants
- `mopUpTheNewsFeed({ VARS, KeyWords, postObscurer, isTheHouseDirty, masterKeyWords, doc, windowObj }) -> void`

### State & Invariants
- `scannedPostsCache`: module-scoped `WeakMap` storing settled surviving post signatures.

### Execution Rules
- Exits immediately when `isTheHouseDirty()` returns `[null, null]`.
- Evaluates classification rules in priority order (`Reels` -> `ShortReel` -> `PaidPartnership` -> `PYMK` -> `Suggestions` -> `Follow` -> `Participate` -> `SponsoredPaidBy` -> `Events` -> `Stories` -> `AnimatedGifs` -> `Sponsored` -> `BlockedText` -> `LikesMax`).

### Codebase Coupling
- **Re-exported by**: `src/modules/feed-cleaners/index.js`
- **Dependencies**: `@/modules/detection/index.js`, `stampContainerClean` from `@/modules/dirty-checker/index.js`, `./post-cache.js`.
- **Tests**: `tests/feed-cleaners/feed-cleaners.test.js`

</details>
