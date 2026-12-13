# Sponsored Detection Engine

> `src/modules/detection/sponsored.js` — Multi-tier Sponsored post detection using plain spans, SVG xlink caching with SPA re-validation, shadow root lookups, and `__cft__[0]=` tracking URL length heuristics.

## Flow

```mermaid
flowchart TD
  S["isSponsored(post, VARS, doc)"] --> NF{"VARS.isNF?"}
  NF -->|Yes| T1["Tier 1: nf_isSponsored_Plain (cheap per-post Set lookup)"]
  T1 -->|No| T2["Tier 2: nf_isSponsored_xlink (validated cached ID + SVG count miss-throttle)"]
  T2 -->|No| T3["Tier 3 & 4: ShadowRoot1 (canvas) / ShadowRoot2 (svg use)"]
  T3 -->|No| T5
  NF -->|No| T5["Tier 5: isAdTrackingUrl (pre-check + __cft__ length)"]
```

## Key Behavior

- **Cheap-first News Feed ordering**: `isSponsored` runs per-post `nf_isSponsored_Plain` before the document-wide `nf_isSponsored_xlink` SVG scan.
- **SPA-safe SVG xlink cache**: `nf_isSponsored_xlink` re-validates `cachedSponsoredXlinkId` with `doc.getElementById(cachedSponsoredXlinkId)` before reuse so SPA DOM swaps invalidate stale IDs; misses are throttled by `doc.getElementsByTagName('svg').length` in a `WeakMap`.
- **Versioned dictionary Set cache**: Lazily builds a `Set` per `VARS.dictionarySponsored` array via `WeakMap`, keyed on `VARS.optionsVersion` when `> 0` (O(1), no string joining) and falling back to a joined signature when `optionsVersion === 0`.
- **Single-pass `__cft__` pre-check**: `isAdTrackingUrl` fast-exits via `post.querySelector('a[href*="__cft__[0]="]') === null`, defaults explicitly to News Feed when `VARS` is omitted/null, and measures `href.length - pos` without `.slice()`.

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
- `isAdTrackingUrl(post, VARS = null) -> boolean`

### State & Invariants
- `cachedSponsoredXlinkId`: module-scoped string or `null`, auto-reset when `doc.getElementById(cachedSponsoredXlinkId)` returns `null` or via `resetSponsoredXlinkCache()`.
- `xlinkMissSvgCounts`: `WeakMap<Document, { svgCount: number, sponsoredSet: Set<string> }>`.
- `nf_isSponsored_ShadowRoot1` / `nf_isSponsored_ShadowRoot2`: use O(1) `doc.getElementById(...)` directly, safely handling colon-prefixed IDs like `:r1a:`.
- `dictionarySetCache`: `WeakMap<string[], { version: number, sig: string | null, set: Set<string> }>`.

### Execution Rules
- `isAdTrackingUrl`: when `VARS` is omitted/null, defaults explicitly to `{ isNF: true }`. Thresholds are `>= 250` (`isSF`), `>= 299` (`isVF`), `>= 311` (`isNF`/`isGF`). Only evaluates posts with `1..9` matching links (`< 10` reshared/embedded guard) and inspects at most the first `2` links.
- `nf_isSponsored_xlink`: walks up to `depth < 4` indirect `<use>` references from `svg[id]` to a `<text>` node matching `dictionarySponsored`.

### Codebase Coupling
- **Re-exported by**: `src/modules/detection/index.js`
- **Callers**: `src/modules/detection/rules/news-feed.js` (`isAdTrackingUrl`), `src/modules/feed-cleaners/news-feed-cleaner.js`, `groups-cleaner.js`, `watch-cleaner.js`, `search-cleaner.js` (`isSponsored`).
- **Tests**: `tests/detection/sponsored.test.js`

</details>
