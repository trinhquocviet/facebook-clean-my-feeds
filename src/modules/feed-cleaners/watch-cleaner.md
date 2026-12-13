# Watch Videos Feed Cleaner

> `src/modules/feed-cleaners/watch-cleaner.js` — Cleans Facebook Watch, Video Search, and single-video watch feeds.

## Key Behavior

- **Early-exit skeleton skip**: Uses `!hasAtLeastDescendants(post, 3)` instead of `countDescendants(post) < 3`, avoiding full-subtree `NodeList` allocations on every video card.
- **O(P) duplicate video elimination**: Passes a pass-local `seenVideoIds` `Set` into `vf_hideDuplicateVideos` (also registering settled cached posts in `seenVideoIds` so later duplicate cards are still caught).
- **Settled post memoization & dual clean stamping**: Uses `scannedWatchPostsCache` (`WeakMap`) across both main and `'search'` branches, queries `container` consistently, stamps both `mainColumn` and `elDialog` via `stampContainerClean`, and pauses dialog GIFs using `VF_ANIMATED_GIFS_PAUSE`.

## Usage

```js
import { mopUpTheWatchVideosFeed } from '@/modules/feed-cleaners/watch-cleaner.js';

mopUpTheWatchVideosFeed({ VARS, KeyWords, postObscurer, vf_isTheHouseDirty, masterKeyWords, doc, windowObj });
```

---

<details>
<summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>

*Extends the Key Behavior above with exact symbols, invariants, and cross-module dependencies.*

### Exports & Constants
- `mopUpTheWatchVideosFeed({ VARS, KeyWords, postObscurer, isTheHouseDirty, vf_isTheHouseDirty, masterKeyWords, log, doc, windowObj }) -> void`

### State & Invariants
- `scannedWatchPostsCache`: `WeakMap` storing settled surviving video post signatures.
- `seenVideoIds`: pass-local `Set<string>` created only when `VARS.Options?.VF_DUPLICATE_VIDEOS` is enabled.

### Execution Rules
- Handles `VARS.vfType` values `'videos'`, `'search'`, and `'item'`; returns early for unknown types.
- Stamps both `mainColumn` and `elDialog` clean when present so `mainColumn` does not remain dirty while a dialog is open.
- Even when a settled post is skipped via cache, its video ID is still checked/recorded in `seenVideoIds` when duplicate video filtering is enabled.

### Codebase Coupling
- **Re-exported by**: `src/modules/feed-cleaners/index.js`
- **Dependencies**: `hasAtLeastDescendants` from `@/utils/index.js`, `@/modules/detection/index.js`, `stampContainerClean` from `@/modules/dirty-checker/index.js`, `./post-cache.js`.
- **Tests**: `tests/feed-cleaners/feed-cleaners.test.js`

</details>
