# DOM Utilities

> `src/utils/dom.js` — DOM traversal, descendant inspection, size-change tolerance, and decoy-element cleanup helpers.

## Key Behavior

- **Bounded descendant checks**: `hasAtLeastDescendants(element, minCount, allowedTags)` walks children iteratively and short-circuits as soon as `minCount` matching elements (`div`, `span` by default) are found, avoiding full-subtree `querySelectorAll` allocations.
- **Ancestor climbing**: `climbUpTheTree(element, numberOfBranches)` walks `parentNode` up to `N` levels, returning `null` if the tree root is exceeded.
- **Leaf text querying**: `querySelectorAllNoChildren(container, queries, minText, executeAllQueries)` returns childless matching elements meeting `minText` length, stopping at the first match unless `executeAllQueries` is `true`.
- **Dusty decoy removal**: `removeDustyElements(post, options)` strips `[data-0="0"]` decoys up to `scanCountMaxLoop` times per post using an expando counter (`propDS`).

## Usage

```js
import { hasAtLeastDescendants, removeDustyElements } from '@/utils/index.js';

if (hasAtLeastDescendants(buttonEl, 2)) {
  // Complex interactive widget
}
removeDustyElements(post, { propDS: 'cmf_dusted', scanCountMaxLoop: 10 });
```

---

<details>
<summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>

*Extends the Key Behavior above with exact symbols, invariants, and cross-module dependencies.*

### Exports & Constants
- `DEFAULT_DESCENDANT_TAGS = new Set(['div', 'span'])` (module-private default for `hasAtLeastDescendants`)
- `climbUpTheTree(element, numberOfBranches = 1) -> Element | Node | null`
- `countDescendants(element, selector = 'div, span') -> number`
- `hasAtLeastDescendants(element, minCount, allowedTags = DEFAULT_DESCENDANT_TAGS) -> boolean`
- `querySelectorAllNoChildren(container = document, queries = [], minText = 0, executeAllQueries = false) -> Element[]`
- `hasSizeChanged(oldValue, newValue, tolerance = 16) -> boolean`
- `removeDustyElements(post, options = {}) -> number`

### State & Invariants
- `hasAtLeastDescendants`: returns `false` if `!element || typeof element !== 'object'`; returns `'firstElementChild' in element || 'children' in element` if `minCount <= 0`. Walks `firstElementChild`/`nextElementSibling` with an explicit stack (no live `HTMLCollection` allocation or recursion overflow) and checks `localName || tagName.toLowerCase()`.
- `removeDustyElements`: stores numeric scan count on `post[propDS]` (default `'cmf_dusted'`). Non-numeric or `< scanCountStart` values reset to `scanCountStart`. Skips `querySelectorAll` once `scanCount >= scanCountMaxLoop`.

### Execution Rules
- `hasSizeChanged`: parses inputs with `parseInt(..., 10)`; returns `false` if either is `NaN`, otherwise `Math.abs(newNum - oldNum) > tolerance`.
- `querySelectorAllNoChildren`: checks `el.firstElementChild === null` (avoiding live `HTMLCollection` allocations) and skips `textContent` reads when `minText <= 0`; when `executeAllQueries === false`, returns `[element]` on the first matching leaf element; when `true`, joins selectors with `,` and returns all matching leaves.

### Codebase Coupling
- **Re-exported by**: `src/utils/index.js`
- **Consumers**: `src/modules/detection/scanner.js` (`hasAtLeastDescendants`, `removeDustyElements`), `src/modules/detection/scrubbers.js`, `src/modules/detection/rules/news-feed.js`, `src/modules/dirty-checker/dirty-checker.js`, `src/modules/feed-cleaners/watch-cleaner.js`, `src/modules/feed-cleaners/marketplace-cleaner.js`
- **Tests**: `tests/utils/dom.test.js`

</details>
