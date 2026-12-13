# Dirty Checker

> `src/modules/dirty-checker/dirty-checker.js` — Detects feed container and dialog mutations without serializing `innerHTML` on quiet 50ms ticks.

## Flow

```mermaid
flowchart TD
  CHK["isContainerDirty(el)"] --> OBS["ensureObserved(el): lazy WeakMap MutationObserver"]
  OBS --> ATTR{"mainColumnAtt present?"}
  ATTR -->|No| DIRTY["mutated = false; return true"]
  ATTR -->|Yes| MUT{"observer active & !mutated?"}
  MUT -->|Yes| CLEAN["Return false in O(1) (zero innerHTML)"]
  MUT -->|No| SIZE["mutated = false; return hasSizeChanged(prev, innerHTML.length)"]
```

## Key Behavior

- **Zero-serialization quiet ticks**: Lazily attaches a `MutationObserver` (`childList`, `subtree`, `characterData` — not `attributes`) per container via `WeakMap`. Quiet ticks check `!state.mutated && state.observer.takeRecords().length === 0` and return `false` in O(1) without serializing 5–20 MB of `innerHTML` (while still catching same-tick synchronous DOM mutations immediately via `takeRecords()`).
- **Self-mutation draining**: `stampContainerClean(element)` stamps `mainColumnAtt`, drains pending `observer.takeRecords()`, and resets `mutated = false` so cleaner DOM writes do not trigger an extra `innerHTML` check on the next tick.
- **Test-compatible first encounter**: Brand-new elements start with `mutated = true`, preserving exact `hasSizeChanged(prevLength, innerHTML.length)` semantics on first check.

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
- `stampContainerClean(element) -> void`
- `resetDirtyCheckerCache() -> void`
- `isTheHouseDirty(VARS, doc = document) -> [HTMLElement | null, HTMLElement | null]`
- `gf_isTheHouseDirty(VARS, doc = document) -> [HTMLElement | null, HTMLElement | null]`
- `mp_isTheHouseDirty(VARS, doc = document) -> HTMLElement | null`
- `sf_isTheHouseDirty(VARS, doc = document) -> HTMLElement | null`
- `vf_isTheHouseDirty(VARS, doc = document) -> [HTMLElement | null, HTMLElement | null]`
- `pp_isTheHouseDirty(VARS, doc = document) -> [HTMLElement | null, HTMLElement | null]`

### State & Invariants
- `observedContainers`: `WeakMap<Element, { mutated: boolean, observer: MutationObserver | null }>`. Detached containers are garbage-collected automatically.
- Observer omits `attributes: true` so `element.setAttribute(mainColumnAtt, ...)` never flips `mutated` back to `true`.

### Execution Rules
- Every `*_isTheHouseDirty` increments `VARS.noChangeCounter++` when returning clean (or tuple return for multi-container checkers).
- Falls back cleanly to `hasSizeChanged` if `MutationObserver` is unavailable or `observe()` throws.

### Codebase Coupling
- **Re-exported by**: `src/modules/dirty-checker/index.js`
- **Dependencies**: `hasSizeChanged` from `@/utils/index.js`; `mainColumnAtt` from `@/constants/index.js`.
- **Callers**: All `src/modules/feed-cleaners/*.js`, `src/modules/feed-cleaners/factory.js`
- **Tests**: `tests/dirty-checker/dirty-checker.test.js`

</details>
