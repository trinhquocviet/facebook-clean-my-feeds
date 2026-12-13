# Button Position Resolver

> `src/utils/position.js` — Single pure resolver mapping `CMF_BTN_OPTION` to its CSS `data-cmf-pos` token (`bottom-left` | `top-right` | `disabled`).

## Key Behavior

- **Single source of truth**: Eliminates duplicate `posMap` / `POS_MAP` tables across `toggle.js` and `style-injector.js`.
- **Deterministic fallback**: Uses `options.CMF_BTN_OPTION` when present and non-empty, else `defaults.CMF_BTN_OPTION`, else `'0'`; unknown codes default to `'bottom-left'`.
- **Pure & immutable**: Frozen `BUTTON_POSITIONS` table with zero module-level mutable state.

## Usage

```js
import { resolveButtonPosition } from '@/utils/index.js';

const posValue = resolveButtonPosition(VARS.Options, masterKeyWords?.defaults);
```

---

<details>
<summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>

*Extends the Key Behavior above with exact symbols, invariants, and cross-module dependencies.*

### Exports & Constants
- `BUTTON_POSITIONS` (frozen): `{ '0': 'bottom-left', '1': 'top-right', '2': 'disabled' }`.
- `resolveButtonPosition(options, defaults) → 'bottom-left' | 'top-right' | 'disabled'`.

### State & Invariants
- Pure stateless module; `BUTTON_POSITIONS` is `Object.freeze(...)`.
- Handles numeric or string option values via `String(raw)`; treats `undefined`, `null`, and `''` as unset.

### Execution Rules
1. If `options` owns `CMF_BTN_OPTION` and it is neither `undefined`, `null`, nor `''`, use `options.CMF_BTN_OPTION`.
2. Else if `defaults` owns `CMF_BTN_OPTION` and it is neither `undefined`, `null`, nor `''`, use `defaults.CMF_BTN_OPTION`.
3. Else use `'0'`.
4. Return `BUTTON_POSITIONS[String(raw)] || 'bottom-left'`.

### Codebase Coupling
- **Barrel**: re-exported from `src/utils/index.js`.
- **Callers**: `src/modules/dialog/toggle.js` (`createToggleButton`), `src/modules/style-injector/style-injector.js` (`addExtraCSS`).
- **CSS consumer**: `src/styles/toggle-rules.js` uses `data-cmf-pos` on `.fb-cmf-toggle` and `<html>` (including `html[data-cmf-pos="top-right"] .fb-cmf` for dialog placement).
- **Tests**: `tests/utils/position.test.js`.

</details>
