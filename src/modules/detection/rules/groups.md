# Groups Feed Detection Rules

> `src/modules/detection/rules/groups.js` — Classifiers for suggested group posts and standalone short reel videos in the Groups Feed.

## Key Behavior

- **Shared block resolution**: `gf_isSuggested` delegates to `getPostBlocks(post)` from `text-filter.js` instead of duplicating the 8/9-level `querySelectorAll` fallback.
- **Zero-copy reel count**: `gf_isShortReelVideo` checks `NodeList.length` directly without wrapping in `Array.from()`.

## Usage

```js
import { gf_isSuggested, gf_isShortReelVideo } from '@/modules/detection/rules/groups.js';

const reason = gf_isSuggested(post, KeyWords) || gf_isShortReelVideo(post, KeyWords);
```

---

<details>
<summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>

*Extends the Key Behavior above with exact symbols, invariants, and cross-module dependencies.*

### Exports & Constants
- `gf_isSuggested(post, KeyWords) -> string`
- `gf_isShortReelVideo(post, KeyWords) -> string`

### State & Invariants
- Stateless pure functions.

### Execution Rules
- `gf_isSuggested`: when `blocks.length > 1`, checks block `0` for `i[data-visualcompletion="css-img"][style]`, else checks block `1` for `h3 > div > span ~ span > span > div > div`.
- `gf_isShortReelVideo`: returns `KeyWords.GF_SHORT_REEL_VIDEO` iff `post.querySelectorAll('a[href*="/reel/"]').length === 1`.

### Codebase Coupling
- **Re-exported by**: `src/modules/detection/index.js`
- **Dependencies**: `getPostBlocks` from `../text-filter.js`.
- **Callers**: `src/modules/feed-cleaners/groups-cleaner.js`
- **Tests**: `tests/detection/rules.test.js`

</details>
