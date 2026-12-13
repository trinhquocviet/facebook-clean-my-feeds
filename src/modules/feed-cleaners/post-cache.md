# Feed Cleaner Post Cache

> `src/modules/feed-cleaners/post-cache.js` — `WeakMap`-backed unchanged-post skip helpers for settled surviving posts.

## Key Behavior

- **Settled-only caching**: When `maxLoop > 0`, posts are only cached and skipped once `post[postPropDS] >= maxLoop`, ensuring freshly hydrated posts still finish dusting and early classification passes.
- **Automatic invalidation**: Invalidates immediately if `optionsSig` (`VARS.language`, serialized `VARS.Options`, `VARS.Filters`, `hideAnInfoBox`), `post.childElementCount`, or `post.textContent.length` changes.
- **Leak-free**: Uses caller-owned `WeakMap` instances so detached virtualized posts are garbage-collected automatically.

## Usage

```js
import { buildCleanerOptionsSignature, isSettledPostUnchanged, recordSettledPost } from './post-cache.js';

const optionsSig = buildCleanerOptionsSignature(VARS);
if (isSettledPostUnchanged(cache, post, optionsSig, maxLoop)) continue;
recordSettledPost(cache, post, optionsSig, maxLoop);
```

---

<details>
<summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>

*Extends the Key Behavior above with exact symbols, invariants, and cross-module dependencies.*

### Exports & Constants
- `buildCleanerOptionsSignature(VARS) -> string`
- `isSettledPostUnchanged(cache, post, optionsSig, maxLoop = 0) -> boolean`
- `recordSettledPost(cache, post, optionsSig, maxLoop = 0) -> void`

### State & Invariants
- Stateless helpers operating on caller-owned `WeakMap<HTMLElement, { optionsSig: string, childCount: number, textLen: number }>`.

### Execution Rules
- `buildCleanerOptionsSignature` is computed once per dirty mop pass (not per post).
- If `maxLoop > 0` and `typeof post[postPropDS] !== 'number' || post[postPropDS] < maxLoop`, both `isSettledPostUnchanged` and `recordSettledPost` return early without caching.

### Codebase Coupling
- **Dependencies**: `postPropDS` from `@/constants/index.js`.
- **Callers**: `news-feed-cleaner.js`, `groups-cleaner.js`, `watch-cleaner.js`, `profile-cleaner.js`, `search-cleaner.js`.
- **Tests**: `tests/feed-cleaners/feed-cleaners.test.js`

</details>
