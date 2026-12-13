# Text & Keyword Filter

> `src/modules/detection/text-filter.js` — Resolves and per-tick memoizes post content blocks, and evaluates plain-text and RegExp keyword filters across News, Groups, Watch, Profile, and Marketplace feeds.

## Flow

```mermaid
flowchart TD
  CALL["nf/gf/pp_isBlockedText(post, VARS, doc)"] --> GATE{"Active feed or global filter?"}
  GATE -->|No| RET["Return ''"]
  GATE -->|Yes| BLK["getPostBlocks(post): WeakMap cache -> 8-level -> 9-level fallback"]
  BLK --> EXT["extractTextContent(post, blocks, 3, doc)"]
  EXT --> FEED{"Feed filter match?"}
  FEED -->|Yes| HIT["Return matched keyword/pattern"]
  FEED -->|No| GLOB["isGloballyBlockedText(postTexts, VARS)"]
```

## Key Behavior

- **Per-tick memoized block segmentation**: `getPostBlocks(post)` caches resolved 8/9-level `NodeList`s in a `WeakMap` (`postBlocksCache`), cleared at the start of each cleaner pass via `resetPostBlocksCache()` so `nf_hasAnimatedGifContent`, `gf_isSuggested`, and `*_isBlockedText` never re-run the deep child-combinator query on the same post.
- **Empty-filter fast-exit**: `nf_isBlockedText`, `gf_isBlockedText`, `vf_isBlockedText`, and `pp_isBlockedText` return `''` before scanning the DOM when no enabled feed or global filter terms exist.
- **Marketplace single-scan reuse**: `mp_doBlockingByBlockedText` deduplicates item card selectors, checks `MP_BLOCKED_TEXT_LC` and `MP_BLOCKED_TEXT_DESCRIPTION_LC` consistently, and lazily caches `mp_scanTreeForText` tokens per card block across price, description, and global-blocked checks.

## Usage

```js
import { getPostBlocks, resetPostBlocksCache, nf_isBlockedText, mp_doBlockingByBlockedText } from '@/modules/detection/text-filter.js';

resetPostBlocksCache();
const blocks = getPostBlocks(post);
const reason = nf_isBlockedText(post, VARS, document);
mp_doBlockingByBlockedText(VARS, hideBoxFn, document);
```

---

<details>
<summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>

*Extends the Flow and Key Behavior above with exact symbols, invariants, and cross-module dependencies.*

### Exports & Constants
- `BLOCKS_QUERY_8`, `BLOCKS_QUERY_9` (module-private 8-level and 9-level `aria-posinset` / `aria-describedby` selectors)
- `MP_ITEM_QUERIES` (module-private 6 deduplicated Marketplace item selectors)
- `resetPostBlocksCache() -> void`
- `getPostBlocks(post) -> NodeList`
- `isGloballyBlockedText(postTexts, VARS) -> string`
- `nf_isBlockedText(post, VARS, doc = document) -> string`
- `gf_isBlockedText(post, VARS, doc = document) -> string`
- `vf_isBlockedText(post, queryBlocks, VARS, doc = document) -> string`
- `pp_isBlockedText(post, VARS, doc = document) -> string`
- `mp_doBlockingByBlockedText(VARS, mp_hideBox, doc = document) -> void`

### State & Invariants
- `postBlocksCache`: `WeakMap<HTMLElement, NodeList>` reset at the start of each mop pass via `resetPostBlocksCache()`.
- Marketplace per-card `scannedBlocks` / `joinedBlocks` caches are scoped to each card iteration inside `mp_doBlockingByBlockedText`.

### Execution Rules
- Feed text filters (`nf_`, `gf_`, `vf_`, `pp_`) check feed-specific rules first (`*_BLOCKED_RE` -> `findFirstMatchRegExp`, else `findFirstMatch`), then cascade to `isGloballyBlockedText`.
- `mp_doBlockingByBlockedText` checks block `0` against `MP_BLOCKED_TEXT_LC`, blocks `1..N` against `MP_BLOCKED_TEXT_DESCRIPTION_LC`, then blocks `0..N` against global filters; stamps `postAtt = ''` when clean.

### Codebase Coupling
- **Re-exported by**: `src/modules/detection/index.js`
- **Dependencies**: `findFirstMatch`, `findFirstMatchRegExp` from `@/utils/index.js`; `postAtt` from `@/constants/index.js`; `extractTextContent`, `mp_scanTreeForText` from `./scanner.js`.
- **Callers**: `src/modules/feed-cleaners/news-feed-cleaner.js`, `groups-cleaner.js`, `watch-cleaner.js`, `profile-cleaner.js`, `search-cleaner.js`, `marketplace-cleaner.js`; `src/modules/detection/scrubbers.js` and `src/modules/detection/rules/groups.js` (`getPostBlocks`).
- **Tests**: `tests/detection/text-filter.test.js`

</details>
