# Text Utilities

> `src/utils/text.js` — Unicode NFKC normalization, attribute sanitization, random identifier generation, and plain/RegExp keyword matching.

## Key Behavior

- **ASCII fast-path normalization**: `cleanText(text)` skips ICU `.normalize('NFKC')` for pure ASCII strings (`U+0000..U+007F`), where NFKC is a guaranteed no-op, while normalizing styled Unicode math characters and NBSP (`\u00A0`).
- **Cached RegExp matching**: `findFirstMatchRegExp(targetText, patterns)` caches compiled case-insensitive `RegExp` objects (and `null` for malformed patterns) in a bounded `Map` (max `500` entries) so repeated feed scans never recompile patterns or re-throw on invalid user regexes.
- **Safe attribute sanitization**: `sanitizeReason(reason)` strips double quotes to prevent breaking HTML attribute values.

## Usage

```js
import { cleanText, findFirstMatch, findFirstMatchRegExp } from '@/utils/index.js';

const normalized = cleanText('𝐒𝐩𝐨𝐧𝐬𝐨𝐫𝐞𝐝\u00A0post');
const hit = findFirstMatchRegExp(normalized, ['\\bsponsored\\b']);
```

---

<details>
<summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>

*Extends the Key Behavior above with exact symbols, invariants, and cross-module dependencies.*

### Exports & Constants
- `NON_ASCII_RE = /[^\x00-\x7F]/` (module-private ASCII fast-path guard)
- `REGEX_CACHE_LIMIT = 500` (module-private upper bound for `compiledRegexCache`)
- `cleanText(text) -> string`
- `sanitizeReason(reason) -> string`
- `generateRandomString(length = 13) -> string`
- `findFirstMatch(targetText, searchTerms) -> string`
- `findFirstMatchRegExp(targetText, patterns) -> string`

### State & Invariants
- `compiledRegexCache`: `Map<string, RegExp | null>` keyed by raw pattern string, compiled with `'i'` flag only (no `'g'`/`'y'` flag, so `lastIndex` is never mutated across `.test()` calls). Clears when `size >= 500`.
- `generateRandomString`: guarantees first character is `[A-Za-z]` for valid CSS class / DOM attribute identifiers.

### Execution Rules
- `cleanText`: returns `''` for non-string inputs; returns `text` directly if `!NON_ASCII_RE.test(text)`; otherwise returns `text.normalize('NFKC')`.
- `findFirstMatch`: accepts `string` or `Array` as `targetText` (via `.includes(term)`) and `Array` as `searchTerms`; returns first matching string term or `''`.
- `findFirstMatchRegExp`: skips non-string or empty patterns; caches `null` on `SyntaxError` so malformed user patterns fail silently without repeated exception overhead.

### Codebase Coupling
- **Re-exported by**: `src/utils/index.js`
- **Consumers**: `src/modules/detection/scanner.js` (`cleanText`), `src/modules/detection/text-filter.js` (`findFirstMatch`, `findFirstMatchRegExp`), `src/modules/detection/rules/news-feed.js`, `src/modules/post-obscurer/post-obscurer.js`, `src/modules/feed-cleaners/marketplace-cleaner.js`, `src/state/app-state.js`
- **Tests**: `tests/utils/text.test.js`

</details>
