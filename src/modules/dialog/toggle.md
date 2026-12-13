# Dialog Toggle & Interaction

> `src/modules/dialog/toggle.js` — Creates the floating toggle button, wires section open states and filter-panel gates, and manages Escape/Tab keyboard focus trapping for `#fbcmf`.

## Key Behavior

- **Surface-aware default section**: `defaultOpenKey()` maps `location.pathname` (`/marketplace` → `MP`, `/watch|videos|reel` → `VF`, `/groups` → `GF`, else `NF`) so the active surface opens first.
- **Filter gate delegation**: `bindSectionEvents()` attaches a single idempotent `change` listener (guarded by `dataset.cmfBound`) on `.content` that toggles `.is-off`, `readOnly` on `<textarea>`, and `disabled` on dependent controls.
- **Keyboard accessibility**: `bindDialogKeys()` closes the dialog on `Escape` (restoring focus to `#fbcmfToggle`) and traps `Tab` / `Shift+Tab` inside visible focusable controls.
- **Shared button positioning**: `createToggleButton()` resolves `data-cmf-pos` via `resolveButtonPosition(VARS?.Options, masterKeyWords?.defaults)` and stamps both the button and `document.documentElement` (`<html>`), which also drives CSS dialog side placement.

## Usage

```js
import { createToggleButton, bindSectionEvents, bindDialogKeys } from '@/modules/dialog/toggle.js';

createToggleButton(ctx);
bindSectionEvents(ctx);
bindDialogKeys(ctx);
```

---

<details>
<summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>

*Extends the Key Behavior above with exact symbols, invariants, and cross-module dependencies.*

### Exports & Constants
- `SURFACE_MAP` (private): `[[/^\/marketplace/, 'MP'], [/^\/(watch|videos|reel)/, 'VF'], [/^\/groups/, 'GF']]`.
- `defaultOpenKey() → 'NF' | 'GF' | 'VF' | 'MP'`
- `applyFilterGate(panel) → void`
- `refreshFilterGates(root = document.getElementById('fbcmf')) → void`
- `bindSectionEvents(ctx) → void`
- `bindDialogKeys(ctx) → void`
- `createToggleButton(ctx) → void`

### State & Invariants
- Stateless module; idempotent event binding uses `content.dataset.cmfBound = '1'` on the dialog DOM.
- `createToggleButton` stores the created button on `VARS.btnToggleEl` and sets `data-cmf-pos` on both the button and `document.documentElement`.

### Execution Rules
- `applyFilterGate(panel)`: reads `[data-cmf-filter-toggle].checked`, toggles `.is-off`, sets `el.readOnly = !on` for `TEXTAREA` and `el.disabled = !on` for other `[data-cmf-filter-dependent]` controls.
- `bindDialogKeys(ctx)`: ignores key events unless `#fbcmf` has `VARS?.showAtt || 'data-cmf-show'`.

### Codebase Coupling
- **Callers**: `src/modules/dialog/index.js` (`buildMoppingDialog`), `src/modules/dialog/createDialog.js` (`bindSectionEvents`), `src/modules/dialog/updateDialog.js` (`refreshFilterGates`).
- **Utilities & constants**: `resolveButtonPosition` (`src/utils/index.js`), `LOGO_HTML` (`src/constants/index.js`).
- **Tests**: `tests/dialog/dialog.test.js`.

</details>
