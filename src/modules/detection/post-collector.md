# Post Collector

> `src/modules/detection/post-collector.js` — Discovers News Feed post containers across custom Web Component tags, standard `.x1lliihq` layouts, and legacy `FeedUnit_` pagelets.

## Flow

```mermaid
flowchart TD
  START["nf_getCollectionOfPosts(doc)"] --> CT{"Custom tag beside .x1lliihq?"}
  CT -->|Yes| CQ["Query 10-level customTag chain -> FeedUnit fallbacks"]
  CT -->|No| CACHE{"lastWorkingStandardQuery matches?"}
  CACHE -->|Yes| RET["Return Array.from(nodes)"]
  CACHE -->|No| LADDER["Scan STANDARD_QUERIES ladder & cache winner"]
```

## Key Behavior

- **Precomputed selectors**: All 4-level, 5-level, 10-level, and `FeedUnit_` selector templates are built once at module load instead of running `Array.from(...).reduce(...)` on every 50ms tick.
- **Winning-tier cache**: Remembers `lastWorkingStandardQuery` and tries it first on standard layouts, skipping redundant failing selector tiers while falling back through the full ladder whenever the layout changes.

## Usage

```js
import { nf_getCollectionOfPosts, resetPostCollectorCache } from '@/modules/detection/post-collector.js';

const posts = nf_getCollectionOfPosts(document);
```

---

<details>
<summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>

*Extends the Flow and Key Behavior above with exact symbols, invariants, and cross-module dependencies.*

### Exports & Constants
- `ROOT_SELECTOR = '[dir=auto]:is(h2, h3) ~ div:not([class])'`
- `CUSTOM_TAG_RE = /[a-zA-Z0-9]+-[a-zA-Z0-9]+/`
- `STANDARD_QUERIES`: 5-tier precomputed selector array (4-level `.x1lliihq`, 5-level root, wildcard descendant fallback, `h3` `FeedUnit_`, `h2` `FeedUnit_`)
- `nf_getCollectionOfPosts(doc = document) -> HTMLElement[]`
- `resetPostCollectorCache() -> void`

### State & Invariants
- `lastWorkingQueryByDoc`: `WeakMap<Document, string>` caching the last standard selector string per document that returned `> 0` nodes; skipped during fallback loop so it is never queried twice in one call.

### Execution Rules
- Detects autonomous custom tags matching `CUSTOM_TAG_RE` adjacent to `.x1lliihq`; if found, tries the 10-level custom tag chain then `FEED_UNIT_FALLBACKS`.
- Otherwise tries `lastWorkingStandardQuery` first, then iterates remaining `STANDARD_QUERIES` and updates `lastWorkingStandardQuery` on first non-empty match.

### Codebase Coupling
- **Re-exported by**: `src/modules/detection/index.js`
- **Callers**: `src/modules/feed-cleaners/news-feed-cleaner.js`
- **Tests**: `tests/detection/post-collector.test.js`

</details>
