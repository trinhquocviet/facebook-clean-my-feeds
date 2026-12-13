# Feed Cleaner Post Cache

> `src/modules/feed-cleaners/post-cache.js` — `WeakMap`-backed unchanged-post skip helpers for settled surviving posts with cheap short-circuiting, explicit snapshot handoff, and O(1) versioned options signatures.

## Key Behavior

- **O(1) options signature**: Uses `VARS.optionsVersion` when `> 0` (bumped by `getUserOptions`) to avoid `JSON.stringify` on every tick; when `optionsVersion === 0`, memoizes `JSON.stringify(VARS.Filters)` by identity in a `WeakMap` and falls back to a stable `'fallback|...'` string (never `Date.now()`) on serialization errors.
- **Cheap-first invalidation order**: `isSettledPostUnchanged` checks `optionsSig` and `childElementCount` first (O(1)), then `linkCount`, `cftCount`, `hrefSig`, and `useSig`, and only reads `post.textContent` (`textLen` + 64-char `textHead`) if all cheaper checks match (~3.9 ms for 200 settled posts in happy-dom).
- **Explicit stateless snapshot handoff**: Returns `{ unchanged, snapshot }` with zero module-global handoff state. Callers pass `snapshot` to `recordSettledPost` only when no mutating cleaner step ran; otherwise `recordSettledPost` captures a fresh snapshot.
- **Settled-only caching**: When `maxLoop > 0`, posts are only cached and skipped once `post[postPropDS] >= maxLoop`.

## Usage

```js
import { buildCleanerOptionsSignature, isSettledPostUnchanged, recordSettledPost } from './post-cache.js';

const optionsSig = buildCleanerOptionsSignature(VARS);
const settled = isSettledPostUnchanged(cache, post, optionsSig, maxLoop);
if (settled.unchanged) continue;
recordSettledPost(cache, post, optionsSig, maxLoop, postMutated ? null : settled.snapshot);
```

---

<details>
<summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>

*Extends the Key Behavior above with exact symbols, invariants, and cross-module dependencies.*

### Exports & Constants
- `buildCleanerOptionsSignature(VARS) -> string`
- `capturePostSnapshot(post, fastMeta = null) -> { childCount, linkCount, hrefSig, cftCount, useSig, textLen, textHead }`
- `isSettledPostUnchanged(cache, post, optionsSig, maxLoop = 0) -> { unchanged: boolean, snapshot: object | null }`
- `recordSettledPost(cache, post, optionsSig, maxLoop = 0, snapshot = null) -> void`

### State & Invariants
- `filtersSignatureCache`: `WeakMap<object, string>` memoizing serialized `VARS.Filters` when `optionsVersion === 0`.
- Zero module-level post snapshot state.
- Caller-owned `WeakMap<HTMLElement, { optionsSig, childCount, linkCount, hrefSig, cftCount, useSig, textLen, textHead }>`.

### Execution Rules
- `buildCleanerOptionsSignature` is computed once per dirty mop pass (not per post).
- If `maxLoop > 0` and `typeof post[postPropDS] !== 'number' || post[postPropDS] < maxLoop`, `isSettledPostUnchanged` returns `{ unchanged: false, snapshot: null }` and `recordSettledPost` returns early without caching.

### Codebase Coupling
- **Dependencies**: `postPropDS` from `@/constants/index.js`.
- **Callers**: `news-feed-cleaner.js`, `groups-cleaner.js`, `watch-cleaner.js`, `profile-cleaner.js`, `search-cleaner.js`.
- **Tests**: `tests/feed-cleaners/post-cache.test.js`, `tests/feed-cleaners/feed-cleaners.test.js`

</details>
