# Style Injector

> `src/modules/style-injector/style-injector.js` — Injects the session-randomized anti-fingerprinting `<style>` sheet and syncs `data-cmf-pos` placement attributes.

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
- **CSS-driven dialog & banner placement**: `addExtraCSS()` resolves `data-cmf-pos` via `resolveButtonPosition()` and updates `.fb-cmf-toggle` and `<html>` only when changed. Both the top-right banner `margin-right: 42px` offset and dialog side (`html[data-cmf-pos="top-right"] .fb-cmf`) are pure CSS rules in `src/styles/toggle-rules.js` — no `data-cmf-dlg` attribute or dynamic `<style>` appends are used.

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
  - Resolves `posValue` via `resolveButtonPosition(VARS?.Options, masterKeyWords?.defaults)`.
  - Syncs `data-cmf-pos` on `.fb-cmf-toggle` and `doc.documentElement` via `setAttributeIfChanged`.

### Codebase Coupling
- **Callers**: `src/index.js` (startup init), `src/modules/dialog/actions.js` (`refreshAfterSave` on settings save).
- **Style providers**: `src/styles/post-rules.js`, `src/styles/dialog-rules.js`, `src/styles/toggle-rules.js` (owns static `margin-right: 42px` banner rule and `html[data-cmf-pos="top-right"] .fb-cmf` dialog side rule).
- **Utilities & constants**: `generateRandomString`, `buildStylesheet`, `resolveButtonPosition` (`src/utils/index.js`), `ICON_NEW_WINDOW_CLASS` (`src/constants/index.js`).
- **Barrel**: re-exported from `src/modules/style-injector/index.js`.
- **Tests**: `tests/style-injector/style-injector.test.js`.

</details>
