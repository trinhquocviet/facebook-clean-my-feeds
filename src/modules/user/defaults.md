# User Options Defaults & Normalization

> `src/modules/user/defaults.js` — Resolves active language, prunes obsolete persisted option keys, populates missing canonical/sponsored/string/debug defaults, and computes `hideAnInfoBox`.

## Key Behavior

- **Language fallback**: `resolveLanguage(storedLang, docLang, translations, fallback = 'en')` picks stored language if supported, else document language, else `'en'`.
- **Obsolete key pruning**: `applyDefaultOptions()` deletes keys listed in frozen `OBSOLETE_KEYS` (`CMF_DIALOG_OPTION`, `GF_PAID_PARTNERSHIP`) and flags `changed = true` so `getUserOptions()` persists the cleaned record back to IndexedDB.
- **Canonical defaults**: Expands `defaults.SPONSORED` across `NF/GF/VF/MP_SPONSORED`, copies remaining keys from `src/i18n/defaults.js` (including `VERBOSITY_LEVEL: '1'`), initializes filter textarea/threshold keys to `''`, and normalizes empty/undefined `VERBOSITY_DEBUG`.
- **Info-box rollup**: Computes `hideAnInfoBox = true` when any `OTHER_INFO*` option is truthy.

## Usage

```js
import { resolveLanguage, applyDefaultOptions } from '@/modules/user/defaults.js';

const lang = resolveLanguage(raw.CMF_DIALOG_LANGUAGE, docLang, translations, 'en');
const { options, changed, hideAnInfoBox } = applyDefaultOptions(raw, defaults);
```

---

<details>
<summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>

*Extends the Key Behavior above with exact symbols, invariants, and cross-module dependencies.*

### Exports & Constants
- `OBSOLETE_KEYS` (frozen): `['CMF_DIALOG_OPTION', 'GF_PAID_PARTNERSHIP']`.
- `SPONSORED_KEYS` (private): `['NF_SPONSORED', 'GF_SPONSORED', 'VF_SPONSORED', 'MP_SPONSORED']`.
- `STRING_DEFAULT_KEYS` (private): `['GLOBAL_BLOCKED_TEXT', 'NF_BLOCKED_TEXT', 'GF_BLOCKED_TEXT', 'VF_BLOCKED_TEXT', 'MP_BLOCKED_TEXT', 'MP_BLOCKED_TEXT_DESCRIPTION', 'PP_BLOCKED_TEXT', 'NF_LIKES_MAXIMUM_COUNT']`.
- `resolveLanguage(storedLang, docLang, translations = {}, fallback = 'en') → string`
- `applyDefaultOptions(rawOptions = {}, defaults = {}) → { options: Object, changed: boolean, hideAnInfoBox: boolean }`

### State & Invariants
- Pure stateless module; `applyDefaultOptions` shallow-clones `rawOptions` (`{ ...rawOptions }`) before mutating.
- `changed` is `true` iff at least one obsolete key was deleted or at least one default value was populated/normalized.

### Execution Rules
1. `pruneObsoleteKeys(options)` deletes any own property matching `OBSOLETE_KEYS`.
2. `applySponsoredDefaults(options, defaults)` seeds missing `SPONSORED_KEYS` from `defaults.SPONSORED ?? true`.
3. `applyCanonicalDefaults(options, defaults)` copies missing keys from `defaults` (skipping `'SPONSORED'`).
4. `applyStringDefaults(options)` sets missing `STRING_DEFAULT_KEYS` to `''`.
5. `applyDebugDefault(options, defaults)` resets missing/undefined/empty-string `VERBOSITY_DEBUG` to `defaults.VERBOSITY_DEBUG ?? false`.
6. `computeHideInfoBox(options)` returns `true` if any key starting with `'OTHER_INFO'` is truthy.

### Codebase Coupling
- **Callers**: `src/modules/user/user-options.js` (`getUserOptions`), re-exported by `src/modules/user/index.js`.
- **Schema source**: `src/i18n/defaults.js`.
- **Tests**: `tests/user/defaults.test.js`.

</details>
