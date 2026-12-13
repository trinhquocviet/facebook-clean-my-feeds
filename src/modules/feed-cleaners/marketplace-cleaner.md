# Marketplace Feed Cleaner

> `src/modules/feed-cleaners/marketplace-cleaner.js` — Strips `?ref=` tracking parameters, hides sponsored Marketplace cards/banners, and invokes price/description keyword blocking.

## Key Behavior

- **Single attribute lookup for skip check**: Reads `box.getAttribute(postAttMPSkip)` once instead of `hasAttribute` + `getAttribute`.
- **Clean container stamping**: Calls `stampContainerClean(mainColumn)` after each pass to drain self-induced `MutationObserver` records.

## Usage

```js
import { mopUpTheMarketplaceFeed } from '@/modules/feed-cleaners/marketplace-cleaner.js';

mopUpTheMarketplaceFeed({ VARS, KeyWords, mp_isTheHouseDirty, doc });
```

---

<details>
<summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>

*Extends the Key Behavior above with exact symbols, invariants, and cross-module dependencies.*

### Exports & Constants
- `mp_hideBox(box, reason, VARS) -> void`
- `mp_stopTrackingDirtIntoMyHouse(doc = document) -> void`
- `mp_hideSponsoredItems(VARS, KeyWords, doc = document) -> void`
- `mopUpTheMarketplaceFeed({ VARS, KeyWords, isTheHouseDirty, mp_isTheHouseDirty, doc }, overrideDoc) -> void`

### State & Invariants
- Stateless module; stamps `VARS.hideWithNoCaptionAtt`, `postAtt`, and `mainColumnAtt`.

### Execution Rules
- Supports `VARS.mpType` values `'marketplace'`, `'item'`, `'category'`, and `'search'`.

### Codebase Coupling
- **Re-exported by**: `src/modules/feed-cleaners/index.js`
- **Dependencies**: `climbUpTheTree`, `sanitizeReason` from `@/utils/index.js`, `mp_doBlockingByBlockedText` from `@/modules/detection/index.js`, `stampContainerClean` from `@/modules/dirty-checker/index.js`.
- **Tests**: `tests/feed-cleaners/feed-cleaners.test.js`

</details>
