# Text & Keyword Filter

> `src/modules/detection/text-filter.js` — Resolves post content blocks and evaluates plain-text and RegExp keyword filters across News, Groups, Watch, Profile, and Marketplace feeds.

## Flow

```mermaid
flowchart TD
  CALL["nf/gf/pp_isBlockedText(post, VARS, doc)"] --> GATE{"Active feed or global filter?"}
  GATE -->|No| RET["Return ''"]
  GATE -->|Yes| BLK["getPostBlocks(post): 8-level -> 9-level fallback"]
  BLK --> EXT["extractTextContent(post, blocks, 3, doc)"]
  EXT --> FEED{"Feed filter match?"}
  FEED -->|Yes| HIT["Return matched keyword/pattern"]
  FEED -->|No| GLOB["isGloballyBlockedText(postTexts, VARS)"]
```

## Key Behavior

- **Single-pass block segmentation**: `getPostBlocks(post)` queries the 8-level post block hierarchy once and falls back to 9 levels only when `<= 1` block matches, passing the resolved `NodeList` directly into `extractTextContent` instead of querying twice.
- **Empty-filter fast-exit**: `nf_isBlockedText`, `gf_isBlockedText`, `vf_isBlockedText`, and `pp_isBlockedText` return `''` before scanning the DOM when no enabled feed or global filter terms exist.
- **Marketplace single-scan reuse**: `mp_doBlockingByBlockedText` deduplicates item card selectors, lazily caches `mp_scanTreeForText` tokens per card block so price, description, and global-blocked checks never rescan the same block twice, and drops redundant `.toLowerCase()` calls.

## Usage

```js
import { getPostBlocks, nf_isBlockedText, mp_doBlockingByBlockedText } from '@/modules/detection/text-filter.js';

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
- `getPostBlocks(post) -> NodeList`
- `nf_getBlocksQuery(post) -> string` (backward-compatible selector helper)
- `gf_getBlocksQuery(post) -> string` (backward-compatible selector helper)
- `isGloballyBlockedText(postTexts, VARS) -> string`
- `nf_isBlockedText(post, VARS, doc = document) -> string`
- `gf_isBlockedText(post, VARS, doc = document) -> string`
- `vf_isBlockedText(post, queryBlocks, VARS, doc = document) -> string`
- `pp_isBlockedText(post, VARS, doc = document) -> string`
- `mp_getBlockedPrices(elBlockOfText, VARS, doc = document) -> string`
- `mp_getBlockedTextDescription(collectionBlocksOfText, VARS, skipFirstBlock = true, doc = document) -> string`
- `mp_doBlockingByBlockedText(VARS, mp_hideBox, doc = document) -> void`

### State & Invariants
- Stateless module; Marketplace per-card `scannedBlocks` cache is scoped to each card iteration inside `mp_doBlockingByBlockedText`.
- `mp_scanTreeForText` always returns lowercase strings, so Marketplace description and global checks join tokens directly without re-lowercasing.

### Execution Rules
- Feed text filters (`nf_`, `gf_`, `vf_`, `pp_`) check feed-specific rules first (`*_BLOCKED_RE` -> `findFirstMatchRegExp`, else `findFirstMatch`), then cascade to `isGloballyBlockedText`.
- `mp_doBlockingByBlockedText` skips boxes whose `postAttMPSkip` attribute equals `box.innerHTML.length`, checks block `0` for price matches, blocks `1..N` for description matches, then blocks `0..N` for global matches; stamps `postAtt = ''` when clean.

### Codebase Coupling
- **Re-exported by**: `src/modules/detection/index.js`
- **Dependencies**: `findFirstMatch`, `findFirstMatchRegExp` from `@/utils/index.js`; `postAtt`, `postAttMPSkip` from `@/constants/index.js`; `extractTextContent`, `mp_scanTreeForText` from `./scanner.js`.
- **Callers**: `src/modules/feed-cleaners/news-feed-cleaner.js`, `groups-cleaner.js`, `watch-cleaner.js`, `profile-cleaner.js`, `search-cleaner.js`, `marketplace-cleaner.js`; `src/modules/detection/scrubbers.js` and `src/modules/detection/rules/groups.js` (`getPostBlocks`).
- **Tests**: `tests/detection/text-filter.test.js`

</details>
