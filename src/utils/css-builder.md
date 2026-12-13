# CSS Builder

> `src/utils/css-builder.js` — Declarative CSS-in-JS compiler that normalizes style objects or strings and builds minified stylesheet text.

## Key Behavior

- **Single normalization path**: Private `normalizeStyles(styles)` handles style objects, single-line strings, and multiline strings consistently across `objectToCss`, `compileRules`, and `buildStylesheet`.
- **Zero-regex runtime fast path**: Build-time `scripts/utils/transform-styles.js` converts `styles: { ... }` literals in `src/styles/*.js` into single-line strings, so runtime calls hit `indexOf('\n') === -1 ? styles.trim() : ...` without running regexes.
- **No-copy `compileRules`**: Returns the original rule object reference when `styles` is already a normalized string, avoiding per-rule spread allocations in `dist/`.
- **Optional selector merging**: `buildStylesheet(rules, { merge: true })` defensively merges duplicate selectors via a `Map` while preserving first-seen selector order.

## Usage

```js
import { objectToCss, compileRules, buildStylesheet } from '@/utils/css-builder.js';

const rules = compileRules([
  { selector: '.card', styles: { backgroundColor: '#fff', borderRadius: '8px' } },
  { selector: '.text', styles: 'font-weight: bold;' },
]);
const cssText = buildStylesheet(rules, { merge: true });
```

---

<details>
<summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>

*Extends the Key Behavior above with exact symbols, invariants, and cross-module dependencies.*

### Exports & Constants
- `objectToCss(styles) → string`: converts camelCase keys to kebab-case (`--*` custom properties preserved), skips `undefined` / `null` / `''` values, joins with `' '`. Delegates string inputs to `normalizeStyles(styles)`.
- `compileRules(rules) → Array<{ selector: string, styles: string }>`: returns `[]` for non-arrays; filters to entries with `typeof rule.selector === 'string'`; returns the original `rule` object when `normalizeStyles(rule.styles) === rule.styles`, else `{ ...rule, styles }`.
- `buildStylesheet(rules, { merge = false } = {}) → string`: returns `''` for non-arrays or empty arrays; trims each `selector` and normalizes `styles`; drops entries where trimmed selector or normalized styles is empty; joins `sel { styles }` lines with `'\n'`.

### State & Invariants
- Pure stateless module (no module-level mutable state or caches).
- `normalizeStyles(styles)` calls `objectToCss` only for non-null objects, and `objectToCss` calls `normalizeStyles` only for strings (no recursion cycle).
- Callers must not mutate rule objects returned by `compileRules` because already-normalized string rules are returned by reference.

### Execution Rules
- `normalizeStyles(styles)`:
  - `typeof styles === 'string'` → `styles.indexOf('\n') === -1 ? styles.trim() : styles.replace(/\s*\n\s*/g, ' ').trim()`.
  - `typeof styles === 'object' && styles !== null` → `objectToCss(styles)`.
  - Otherwise → `''`.
- `buildStylesheet` with `merge: true` concatenates duplicate selector declarations in insertion order separated by a single space.

### Codebase Coupling
- **Build-time**: `scripts/utils/transform-styles.js` imports `objectToCss` to pre-compile `styles: { ... }` object literals in `src/styles/*.js` into single-line strings in `dist/`.
- **Runtime callers**: `src/styles/post-rules.js`, `src/styles/dialog-rules.js`, `src/styles/toggle-rules.js` call `compileRules`; `src/modules/style-injector/style-injector.js` calls `buildStylesheet(rules, { merge: true })`.
- **Barrel**: re-exported from `src/utils/index.js`.
- **Tests**: `tests/utils/css.test.js` (`objectToCss`, `compileRules` reference preservation & normalization, `transformStyleObjects`, `buildStylesheet`).

</details>
