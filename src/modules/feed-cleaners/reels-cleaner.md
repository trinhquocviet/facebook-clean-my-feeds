# Reels Feed Cleaner

> `src/modules/feed-cleaners/reels-cleaner.js` — Injects native video controls, clears description overlays, and disables looping in Facebook's standalone Reels viewer.

## Key Behavior

- **Background-tab skip**: Skips DOM queries when `doc?.hidden` is true so hidden tabs do not poll the Reels DOM.
- **Clean timer lifecycle**: Tracks `reelsTimerId` and clears it immediately when `VARS.isRF` becomes false or before re-arming the next 1000ms tick.
- **No live `HTMLCollection`**: Uses `descriptionOverlay.firstElementChild` instead of `descriptionOverlay.children[0]`.

## Usage

```js
import { mopUpTheReelFeed } from '@/modules/feed-cleaners/reels-cleaner.js';

mopUpTheReelFeed('router', VARS, document);
```

---

<details>
<summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>

*Extends the Key Behavior above with exact symbols, invariants, and cross-module dependencies.*

### Exports & Constants
- `mopUpTheReelFeed(caller, VARS, doc = document) -> void`

### State & Invariants
- `reelsTimerId`: module-scoped timer handle ensuring at most one active `setTimeout` loop and clean teardown on `!VARS.isRF`.

### Execution Rules
- Ignores non-`'self'` triggers while `VARS.isRF_InTimeoutMode === true`.
- Stamps processed `<video>` elements with `rvAtt = '1'`.

### Codebase Coupling
- **Re-exported by**: `src/modules/feed-cleaners/index.js`
- **Dependencies**: `rvAtt` from `@/constants/index.js`.
- **Tests**: `tests/feed-cleaners/feed-cleaners.test.js`

</details>
