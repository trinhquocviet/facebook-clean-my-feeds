# Profile Page Cleaner

> `src/modules/feed-cleaners/profile-cleaner.js` — Filters blocked keywords, animated GIFs, and info boxes on user profile timelines.

## Key Behavior

- **Fast feature gate**: Exits before dirty checking when all profile options are disabled.
- **Zero-serialization empty check & settled cache**: Resets `getPostBlocks` cache at pass start via `resetPostBlocksCache()`, iterates `NodeList` directly, checks `post.firstChild === null`, skips unchanged surviving posts via `scannedProfilePostsCache`, and stamps containers via `stampContainerClean`.

## Usage

```js
import { mopUpTheProfilePage } from '@/modules/feed-cleaners/profile-cleaner.js';

mopUpTheProfilePage({ VARS, KeyWords, postObscurer, pp_isTheHouseDirty, masterKeyWords, doc, windowObj });
```

---

<details>
<summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>

*Extends the Key Behavior above with exact symbols, invariants, and cross-module dependencies.*

### Exports & Constants
- `mopUpTheProfilePage({ VARS, KeyWords, postObscurer, isTheHouseDirty, pp_isTheHouseDirty, masterKeyWords, doc, windowObj }, overrideDoc) -> void`

### State & Invariants
- `scannedProfilePostsCache`: `WeakMap` storing surviving profile post signatures.

### Execution Rules
- Returns early unless `PP_BLOCKED_ENABLED`, `GLOBAL_BLOCKED_ENABLED`, `PP_ANIMATED_GIFS_POSTS`, or `PP_ANIMATED_GIFS_PAUSE` is truthy.

### Codebase Coupling
- **Re-exported by**: `src/modules/feed-cleaners/index.js`
- **Dependencies**: `@/modules/detection/index.js`, `stampContainerClean` from `@/modules/dirty-checker/index.js`, `./post-cache.js`.
- **Tests**: `tests/feed-cleaners/feed-cleaners.test.js`

</details>
