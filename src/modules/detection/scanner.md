# DOM Scanner

> `src/modules/detection/scanner.js` — Extracts visible post text and meaningful image alt text while bypassing Facebook decoy elements, hidden spans, and interactive button widgets.

## Flow

```mermaid
flowchart TD
  EXT["extractTextContent(post, selectorOrBlocks, maxBlocks)"] --> RES{"selector string or NodeList?"}
  RES -->|string| QSA["post.querySelectorAll(selector)"]
  RES -->|NodeList / Array| BLK["Use pre-queried blocks"]
  QSA --> LOOP
  BLK --> LOOP["Loop b = 0 .. min(maxBlocks, length)"]
  LOOP --> HAS{"hasAtLeastDescendants(block, 1)"}
  HAS -->|No| LOOP
  HAS -->|Yes| TREE["collectTreeText(block, doc, blockTextSet)"]
  TREE --> IMG["collectImageAltText(block, blockAltSet)"]
  IMG --> LOOP
```

## Key Behavior

- **Cheap DOM guards before normalization**: `scanTreeForText` inspects direct `div`/`blockquote`/`span` children via `firstElementChild`/`nextElementSibling`, checks `aria-hidden`, `<title>`, and direct `div[role="button"]` parent rules before reading `nodeValue` or calling `cleanText`, and skips tokens with length `<= 1` or `'facebook'` (length-gated) before ancestor checks.
- **Unbounded ancestor memoization**: `findClosestButton(startEl, cache)` preserves full unbounded `closest('div[role="button"]')` semantics (never depth-capped, staying resilient to Facebook DOM nesting shifts) using a per-scan path-compressed `Map`.
- **Early-exit widget complexity check**: `isComplexButton` checks `hasAtLeastDescendants(buttonEl, 2)` and caches the boolean per button element instead of running full `querySelectorAll('div, span')` on every text node.
- **Pre-queried block support**: `extractTextContent` accepts either a CSS selector string or pre-queried `NodeList`/array of blocks, using `hasAtLeastDescendants(block, 1)` for existence checks and sharing the button caches and reusable `Set` across all blocks of a post.
- **Zero-allocation dust fast-path**: `doLightDusting` returns `0` immediately when `post[postPropDS]` has already reached `scanCountMaxLoop`.

## Usage

```js
import { doLightDusting, extractTextContent, mp_scanTreeForText } from '@/modules/detection/scanner.js';
import { getPostBlocks } from '@/modules/detection/text-filter.js';

doLightDusting(post, VARS);
const tokens = extractTextContent(post, getPostBlocks(post), 3, document);
const mpTokens = mp_scanTreeForText(priceBlock, document);
```

---

<details>
<summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>

*Extends the Flow and Key Behavior above with exact symbols, invariants, and cross-module dependencies.*

### Exports & Constants
- `SHOW_TEXT = (typeof NodeFilter !== 'undefined' && NodeFilter.SHOW_TEXT) ? NodeFilter.SHOW_TEXT : 4`
- `SCAN_CHILD_TAGS = new Set(['div', 'blockquote', 'span'])`
- `doLightDusting(post, VARS) -> number`
- `scanTreeForText(theNode, doc = document) -> string[]`
- `mp_scanTreeForText(theNode, doc = document) -> string[]`
- `scanImagesForAltText(theNode) -> string[]`
- `extractTextContent(post, selectorOrBlocks, maxBlocks, doc = document) -> string[]`

### State & Invariants
- Module holds no persistent DOM references; `closestButtonCache` and `buttonComplexityCache` are local `Map` instances scoped to a single `collectTreeText` invocation (no memory retention across scans).
- `findClosestButton` walks `parentElement` all the way to root until hitting a cached element, a `div[role="button"]`, or `null`, then caches every node in `trail` -> exact equivalence to `elParent.closest('div[role="button"]')` regardless of wrapper depth.
- `scanTreeForText` preserves empty lines produced by `val.split('\n')` (`skipEmptyLines = false`), while `extractTextContent` excludes empty strings (`skipEmptyLines = true`).

### Execution Rules
- Direct child elements with `aria-hidden="false"` are skipped; text nodes whose direct parent has `aria-hidden="true"` or tag `title` are skipped.
- Direct parent `div[role="button"]` is skipped unless its `parentElement` is `<object>` (preserves "Anonymous participant" group post headers).
- Any text node whose nearest `div[role="button"]` ancestor has `>= 2` `div`/`span` descendants is excluded.
- `scanImagesForAltText` skips images with empty `alt` or `naturalWidth <= 32` (when `naturalWidth !== undefined`) and deduplicates via `Set`.

### Codebase Coupling
- **Re-exported by**: `src/modules/detection/index.js`
- **Dependencies**: `cleanText`, `hasAtLeastDescendants`, `removeDustyElements` from `@/utils/index.js`; `postPropDS` from `@/constants/index.js`.
- **Callers**: `src/modules/detection/text-filter.js` (`extractTextContent`, `mp_scanTreeForText`), `src/modules/feed-cleaners/news-feed-cleaner.js`, `groups-cleaner.js`, `watch-cleaner.js` (`doLightDusting`).
- **Tests**: `tests/detection/scanner.test.js`

</details>
