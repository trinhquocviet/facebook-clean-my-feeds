# Sponsored Detection Engine

> `src/modules/detection/sponsored.js` — Multi-tier Sponsored post detection using SVG xlink caching, plain spans, shadow root lookups, and `__cft__[0]=` tracking URL length heuristics.

## Flow

```mermaid
flowchart TD
  S["isSponsored(post, VARS, doc)"] --> NF{"VARS.isNF?"}
  NF -->|Yes| T1["Tier 1: nf_isSponsored_xlink (cached ID + SVG count miss-throttle)"]
  T1 -->|No| T2["Tier 2: nf_isSponsored_Plain (Set lookup)"]
  T2 -->|No| T3["Tier 3 & 4: ShadowRoot1 (canvas) / ShadowRoot2 (svg use)"]
  T3 -->|No| T5
  NF -->|No| T5["Tier 5: isAdTrackingUrl (pre-check + __cft__ length)"]
```

## Key Behavior

- **SVG miss throttling**: `nf_isSponsored_xlink` caches the resolved sponsored SVG root ID once found; when no sponsored SVG exists yet, it records `doc.getElementsByTagName('svg').length` in a `WeakMap` so subsequent posts in the same pass skip redundant full-document `svg[id]` walks until new `<svg>` nodes appear.
- **O(1) dictionary lookups**: Lazily builds a `Set` per `VARS.dictionarySponsored` array via `WeakMap` (invalidated if array length changes).
- **Single-pass `__cft__` pre-check**: `isAdTrackingUrl` fast-exits via `post.querySelector('a[href*="__cft__[0]="]') === null` before running the multi-tier selector ladder, avoids `Array.from()`, and measures `href.length - pos` without `.slice()`.

## Usage

```js
import { isSponsored, isAdTrackingUrl, resetSponsoredXlinkCache } from '@/modules/detection/sponsored.js';

if (isSponsored(post, VARS, document)) {
  hidePost(post, KeyWords.SPONSORED);
}
```

---

<details>
<summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>

*Extends the Flow and Key Behavior above with exact symbols, invariants, and cross-module dependencies.*

### Exports & Constants
- `PARAM_FIND = '__cft__[0]='`
- `resetSponsoredXlinkCache() -> void`
- `nf_isSponsored_ShadowRoot1(post, VARS, doc = document) -> boolean`
- `nf_isSponsored_ShadowRoot2(post, VARS, doc = document) -> boolean`
- `nf_isSponsored_xlink(post, VARS, doc = document) -> boolean`
- `nf_isSponsored_Plain(post, VARS) -> boolean`
- `isSponsored(post, VARS, doc = document) -> boolean`
- `isAdTrackingUrl(post, VARS = {}) -> boolean`
- `isSponsored_TrackingUrl` (exact alias for `isAdTrackingUrl`)

### State & Invariants
- `cachedSponsoredXlinkId`: module-scoped string or `null`, cleared by `resetSponsoredXlinkCache()`.
- `xlinkMissSvgCounts`: `WeakMap<Document, { svgCount: number, sponsoredSet: Set<string> }>` tracking last `<svg>` count and dictionary set when resolution missed; never caches a miss when `dictionarySponsored` is empty and never retains detached documents.
- `nf_isSponsored_ShadowRoot1` / `nf_isSponsored_ShadowRoot2`: use O(1) `doc.getElementById(...)` (falling back to `doc.querySelector(...)` if unavailable), safely handling colon-prefixed IDs like `:r1a:`.
- `dictionarySetCache`: `WeakMap<string[], { length: number, set: Set<string> }>` avoiding linear `.includes()` scans.

### Execution Rules
- `isAdTrackingUrl`: thresholds are `>= 250` (`isSF`), `>= 299` (`isVF`), `>= 311` (`isNF`/`isGF`/default). Only evaluates posts with `1..9` matching links (`< 10` reshared/embedded guard) and inspects at most the first `2` links.
- `nf_isSponsored_xlink`: walks up to `depth < 4` indirect `<use>` references from `svg[id]` to a `<text>` node matching `dictionarySponsored`.

### Codebase Coupling
- **Re-exported by**: `src/modules/detection/index.js`
- **Callers**: `src/modules/detection/rules/news-feed.js` (`isAdTrackingUrl`), `src/modules/feed-cleaners/news-feed-cleaner.js`, `groups-cleaner.js`, `watch-cleaner.js`, `search-cleaner.js` (`isSponsored`).
- **Tests**: `tests/detection/sponsored.test.js`

</details>
