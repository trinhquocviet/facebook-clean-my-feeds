# Style Injector

> `src/modules/style-injector/style-injector.js` — Injects the session-randomized anti-fingerprinting `<style>` sheet and syncs toggle/dialog placement attributes.

## Flow

```mermaid
flowchart TD
  A["addCSS(VARS, doc)"] --> B{"VARS.cssID exists in DOM?"}
  B -->|No| C["Generate cssID + random attr tokens<br/>Create & append <style> in <head>"]
  B -->|Yes| D["Reuse existing <style> element"]
  C --> E["Compile post + dialog + toggle rules<br/>buildStylesheet(rules, { merge: true })"]
  D --> E
  E --> F{"1 child node AND<br/>firstChild.data === cssText?"}
  F -->|Yes| G["Skip DOM write (no style recalc)"]
  F -->|No| H["replaceChildren() if non-empty<br/>appendChild(createTextNode(cssText))"]
```

## Key Behavior

- **Session-stealth tokens**: Generates randomized alphanumeric attribute names (`hideAtt`, `hideWithNoCaptionAtt`, `cssHideEl`, `cssHideNumberOfShares`, `showAtt`) and stylesheet ID (`cssID`) once per session when creating the `<style>` element.
- **Skip-rewrite invariant**: On subsequent `addCSS()` calls (e.g. settings save), compares the compiled `cssText` against `elStylesheet.firstChild?.data` (when `childNodes.length === 1`) and skips DOM mutation when unchanged, avoiding full-page style recalculation.
- **Static banner offset**: `addExtraCSS()` only updates `data-cmf-pos` (on `.fb-cmf-toggle` and `<html>`) and `data-cmf-dlg` (on `#fbcmf`) when values actually change. The top-right banner `margin-right: 42px` offset lives in `src/styles/toggle-rules.js` keyed on `html[data-cmf-pos="top-right"]`, so no dynamic `<style>` reads or appends are needed.

## Usage

```js
import { addCSS, addExtraCSS } from '@/modules/style-injector/index.js';

addCSS(VARS, document);
addExtraCSS(VARS, masterKeyWords, document);
```

---

<details>
<summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>

*Extends the Flow and Key Behavior above with exact symbols, invariants, and cross-module dependencies.*

### Exports & Constants
- `POS_MAP` (private, frozen): `{ '0': 'bottom-left', '1': 'top-right', '2': 'disabled' }`.
- `setAttributeIfChanged(el, name, value)` (private): calls `el.setAttribute(name, value)` only when `el` exists and `el.getAttribute(name) !== value`.
- `addCSS(VARS, doc = document) → void`
- `addExtraCSS(VARS, masterKeyWords, doc = document) → void`

### State & Invariants
- Stateless module (no mutable module-level cache); all session tokens live on `VARS` (`cssID`, `hideAtt`, `hideWithNoCaptionAtt`, `cssHideEl`, `cssHideNumberOfShares`, `showAtt`).
- `addCSS` preserves the exact `<style>` element and its single `Text` node across idempotent re-calls; if children were tampered (`childNodes.length !== 1` or `firstChild.data !== cssText`), `replaceChildren()` restores a single clean `Text` node.
- Build-time `scripts/utils/transform-styles.js` compiles all rule `styles` objects in `src/styles/*.js` into single-line strings, keeping runtime stylesheet generation allocation-light.

### Execution Rules
- `addCSS(VARS, doc)`:
  - Looks up `doc.getElementById(VARS.cssID)` when `VARS.cssID !== ''`; if missing, creates `<style type="text/css" id="...">`, appends to `<head>`, and populates the 5 random attribute tokens on `VARS`.
  - Aggregates `getPostHideRules`, `getDialogRules`, `getToggleRules` and compiles via `buildStylesheet(rules, { merge: true })`.
  - Early-returns if `elStylesheet.childNodes.length === 1 && elStylesheet.firstChild?.data === cssText`.
- `addExtraCSS(VARS, masterKeyWords, doc)`:
  - Resolves `CMF_BTN_OPTION` (default `'0'`) and `CMF_DIALOG_OPTION` (default `'0'`) from `VARS.Options` over `masterKeyWords?.defaults`.
  - Maps button option through `POS_MAP` (fallback `'bottom-left'`) and dialog option (`'1' → 'right'`, else `'left'`).
  - Syncs `data-cmf-pos` on `.fb-cmf-toggle` and `doc.documentElement`, and `data-cmf-dlg` on `#fbcmf` via `setAttributeIfChanged`.

### Codebase Coupling
- **Callers**: `src/index.js` (startup init), `src/modules/dialog/actions.js` (`refreshAfterSave` on settings save).
- **Style providers**: `src/styles/post-rules.js`, `src/styles/dialog-rules.js`, `src/styles/toggle-rules.js` (owns static `margin-right: 42px` banner rule for `html[data-cmf-pos="top-right"]`).
- **Utilities & constants**: `generateRandomString`, `buildStylesheet` (`src/utils/index.js`), `ICON_NEW_WINDOW_CLASS` (`src/constants/index.js`).
- **Barrel**: re-exported from `src/modules/style-injector/index.js`.
- **Tests**: `tests/style-injector/style-injector.test.js`.

</details>
