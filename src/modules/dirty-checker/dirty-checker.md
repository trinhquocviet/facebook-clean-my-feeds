# Dirty Checker

> `src/modules/dirty-checker/dirty-checker.js` — Detects feed container and dialog mutations (including detection-relevant attribute changes) without serializing `innerHTML` when `MutationObserver` is active.

## Flow

```mermaid
flowchart TD
  CHK["isContainerDirty(el)"] --> OBS["ensureObserved(el): lazy WeakMap MutationObserver + detach pruning"]
  OBS --> ATTR{"mainColumnAtt present?"}
  ATTR -->|No| DIRTY["mutated = false; return true"]
  ATTR -->|Yes| HASOBS{"observer active?"}
  HASOBS -->|Yes| MUT{"mutated or relevant takeRecords()?"}
  MUT -->|No| CLEAN["Return false in O(1) (zero innerHTML)"]
  MUT -->|Yes| FLAG["mutated = false; return true (zero innerHTML)"]
  HASOBS -->|No| SIZE["mutated = false; return hasSizeChanged(prev, innerHTML.length)"]
```

## Key Behavior

- **Attribute-aware zero-serialization ticks**: Lazily attaches a `MutationObserver` (`childList`, `subtree`, `characterData`, plus `attributes: true` filtered to `href`, `aria-labelledby`, `aria-hidden`) per container via `WeakMap`. High-churn non-detection attributes (`style`, `role`, `id`) and self-marker attributes are excluded by `attributeFilter` so animations, hover states, and cleaner stamps never re-dirty the container. When an observer is active, neither `isContainerDirty` nor `stampContainerClean` serializes `innerHTML`.
- **Clean marker & self-mutation draining**: `stampContainerClean(element)` stamps `mainColumnAtt` with `'clean'` (falling back to `innerHTML.length` only when no observer exists), drains pending `observer.takeRecords()`, and resets `mutated = false`.
- **Observer lifecycle cleanup**: Tracks active observers in a `Set` with `WeakRef`s, disconnecting detached containers on new observations and disconnecting all live observers on `resetDirtyCheckerCache()`.

## Usage

```js
import { isTheHouseDirty, stampContainerClean } from '@/modules/dirty-checker/index.js';

const [mainColumn, elDialog] = isTheHouseDirty(VARS, document);
if (mainColumn) {
  stampContainerClean(mainColumn);
}
```

---

<details>
<summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>

*Extends the Flow and Key Behavior above with exact symbols, invariants, and cross-module dependencies.*

### Exports & Constants
- `CLEAN_MARKER = 'clean'` (module-private)
- `OBSERVED_ATTRIBUTES = ['href', 'aria-labelledby', 'aria-hidden']` (module-private)
- `stampContainerClean(element) -> void`
- `resetDirtyCheckerCache() -> void`
- `isTheHouseDirty(VARS, doc = document) -> [HTMLElement | null, HTMLElement | null]`
- `gf_isTheHouseDirty(VARS, doc = document) -> [HTMLElement | null, HTMLElement | null]`
- `mp_isTheHouseDirty(VARS, doc = document) -> HTMLElement | null`
- `sf_isTheHouseDirty(VARS, doc = document) -> HTMLElement | null`
- `vf_isTheHouseDirty(VARS, doc = document) -> [HTMLElement | null, HTMLElement | null]`
- `pp_isTheHouseDirty(VARS, doc = document) -> [HTMLElement | null, HTMLElement | null]`

### State & Invariants
- `observedContainers`: `WeakMap<Element, { mutated: boolean, observer: MutationObserver | null }>`.
- `activeObserverEntries`: `Set<{ observer, wasConnected, ref, el }>`. Detached containers (`wasConnected && el.isConnected === false`) are disconnected in `pruneDetachedObservers()`; all entries are disconnected in `resetDirtyCheckerCache()`.

### Execution Rules
- Every `*_isTheHouseDirty` increments `VARS.noChangeCounter++`.
- On first observation of a pre-tagged element with a numeric `mainColumnAtt` (e.g., legacy or test HTML), falls back to `hasSizeChanged(prevMarker, element.innerHTML.length)`.
- Falls back cleanly to `hasSizeChanged` if `MutationObserver` is unavailable or `observe()` throws.

### Codebase Coupling
- **Re-exported by**: `src/modules/dirty-checker/index.js`
- **Dependencies**: `hasSizeChanged` from `@/utils/index.js`; `mainColumnAtt` from `@/constants/index.js`.
- **Callers**: All `src/modules/feed-cleaners/*.js`, `src/modules/feed-cleaners/factory.js`
- **Tests**: `tests/dirty-checker/dirty-checker.test.js`

</details>
