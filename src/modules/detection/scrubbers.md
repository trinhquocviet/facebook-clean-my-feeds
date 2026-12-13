# Feature Scrubbers & Cleaners

> `src/modules/detection/scrubbers.js` — Granular in-post and page-chrome scrubbers for animated GIF pausing, share counts, info boxes, surveys, tablists, sidebars, and open-in-new-tab links.

## Key Behavior

- **Zero layout thrashing in `swatTheMosquitos`**: Separates all `win.getComputedStyle(sibling).opacity` reads into Pass 1 before executing `.click()` and `setAttribute(postAtt, '1')` writes in Pass 2.
- **Fixed share-count exclusion selector**: `nf_hideNumberOfShares` uses `:not([${postAtt}])` (previously missing attribute brackets), preventing already-hidden share counters from being re-matched and re-stamped on every tick.
- **Single-pass block & existence queries**: `nf_hasAnimatedGifContent` / `gf_hasAnimatedGifContent` reuse `getPostBlocks(post)` and `querySelector(MOSQUITOS_QUERY) !== null`; `nf_cleanTheConsoleTable` uses `querySelector`, `firstElementChild`, and `firstChild !== null` (no `innerHTML` serialization); new-tab link injectors use `querySelector` instead of `querySelectorAll(...)[0]`.

## Usage

```js
import { swatTheMosquitos, nf_hideNumberOfShares, nf_cleanTheConsoleTable } from '@/modules/detection/scrubbers.js';

swatTheMosquitos(post, window);
nf_hideNumberOfShares(post, VARS);
nf_cleanTheConsoleTable('Sponsored', KeyWords, nf_hidePost, document);
```

---

<details>
<summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>

*Extends the Key Behavior above with exact symbols, invariants, and cross-module dependencies.*

### Exports & Constants
- `getMosquitosQuery() -> string`
- `swatTheMosquitos(post, win = window) -> void`
- `nf_hasAnimatedGifContent(post, KeyWords) -> string`
- `gf_hasAnimatedGifContent(post, KeyWords) -> string`
- `getStoriesParent(element) -> HTMLElement | null`
- `nf_scrubTheTabbies(VARS, KeyWords, hideFeature, doc = document) -> void`
- `nf_scrubTheSurvey(KeyWords, hideFeature, doc = document) -> void`
- `scrubInfoBoxes(post, VARS, KeyWords, masterKeyWords, hideBlock) -> void`
- `nf_hideNumberOfShares(post, VARS) -> void`
- `gf_hideNumberOfShares(post, VARS) -> void`
- `vf_hideSponsoredBlock(post, query, queryBlocks, VARS, log = '') -> void`
- `vf_scrubSponsoredBlock(post, KeyWords, hideBlock) -> void`
- `nf_cleanTheConsoleTable(findItem, KeyWords, nf_hidePost, doc = document) -> void`
- `gf_cleanTheConsoleTable(findItem, KeyWords, hideFeature, doc = document) -> void`
- `vf_setPostLinkToOpenInNewTab(post, doc = document) -> void`
- `gf_setPostLinkToOpenInNewTab(post, log = '', doc = document) -> void`

### State & Invariants
- Stateless module; stamps `postAtt` / `postAttChildFlag` / `VARS.hideAtt` / `ICON_NEW_WINDOW_CLASS` on processed DOM nodes for idempotency.

### Execution Rules
- `swatTheMosquitos`: returns early if `!win` or `animatedGIFs.length === 0`; reads all computed opacities first, then clicks buttons whose overlay anchor has `opacity === '0'` and stamps `postAtt = '1'`.
- `nf_hideNumberOfShares`: matches `span[dir]:not([${postAtt}])` and stamps `VARS.cssHideNumberOfShares`, optional `VARS.showAtt` in debug mode, and `postAtt = 'Shares'`.
- `nf_cleanTheConsoleTable`: preserves `/events/birthdays/` and multi-icon "Your pages and profiles" sections when cleaning `'Suggestions'`.

### Codebase Coupling
- **Re-exported by**: `src/modules/detection/index.js`
- **Dependencies**: `climbUpTheTree`, `getVideoPublisherPathFromURL`, `querySelectorAllNoChildren` from `@/utils/index.js`; `getPostBlocks` from `./text-filter.js`; constants from `@/constants/index.js`.
- **Callers**: `src/modules/feed-cleaners/news-feed-cleaner.js`, `groups-cleaner.js`, `watch-cleaner.js`, `profile-cleaner.js`, `search-cleaner.js`.
- **Tests**: `tests/detection/rules.test.js`, `tests/detection/scrubbers.test.js`

</details>
