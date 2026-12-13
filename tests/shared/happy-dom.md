# Shared Happy-DOM Test Helper

> `tests/shared/happy-dom.js` — Reusable suite-scoped `happy-dom` `Window` harness with fast per-test resets and safe global binding/restoration.

## Flow

```mermaid
flowchart TD
  S["Suite start: createSharedDom(url)"] --> B["beforeEach: dom.reset()"]
  B --> G["Optional: restore = installGlobalDom(dom)"]
  G --> T["Test body: dom.setHTML(...) & assertions"]
  T --> A["afterEach: restore()"]
  A --> B
  A --> E["afterAll: dom.cleanup()"]
```

## Key Behavior

- **Fast suite-scoped reuse**: Allocates one `happy-dom` `Window` per test file/suite and resets DOM + storage between tests (`~0.15ms/test` vs `~0.64ms/test` for a fresh `Window` per test).
- **Clean state isolation**: `reset()` clears `document.head`, `document.body`, all `document.documentElement` attributes, `localStorage`, and restores the default URL when modified.
- **Leak-free globals**: `installGlobalDom(dom)` temporarily binds `globalThis.window` and `globalThis.document` for modules that access browser globals directly, returning a `restore()` function that restores prior own-property values or deletes keys that did not exist.

## Usage

```js
import { describe, beforeEach, afterEach, afterAll, test } from 'bun:test';
import { createSharedDom, installGlobalDom } from '../shared/happy-dom.js';

describe('example', () => {
  const dom = createSharedDom();
  let restoreGlobals;

  beforeEach(() => {
    dom.reset();
    restoreGlobals = installGlobalDom(dom);
  });

  afterEach(() => restoreGlobals?.());
  afterAll(() => dom.cleanup());

  test('queries real DOM', () => {
    dom.setHTML('<div role="main"><span>Hello</span></div>');
  });
});
```

---

<details>
<summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>

*Extends the Flow and Key Behavior above with exact symbols, invariants, and cross-module dependencies.*

### Exports & Constants
- `DEFAULT_URL = 'https://www.facebook.com/'` (internal default)
- `createSharedDom(defaultUrl = DEFAULT_URL) → { window, document, setHTML, reset, cleanup }`
  - `setHTML(html = '') → HTMLElement`: sets `document.body.innerHTML = html` and returns `document.body`.
  - `reset(html = '', url = defaultUrl) → Document`: clears `document.head.innerHTML`, sets `document.body.innerHTML = html`, removes all attributes from `document.documentElement`, clears `window.localStorage`, and calls `window.happyDOM?.setURL?.(url)` if `window.location.href !== url`.
  - `cleanup() → Promise<void> | undefined`: returns `window.happyDOM?.close?.()` so `afterAll(() => dom.cleanup())` awaits async teardown.
- `installGlobalDom(dom) → () => void`
  - Snapshots own-property presence and values of `globalThis.window` and `globalThis.document`, assigns `dom.window` and `dom.document`, and returns an idempotent-safe restore callback.

### State & Invariants
- One `Window` instance lives for the duration of the enclosing suite; callers must invoke `dom.reset()` in `beforeEach` and `dom.cleanup()` in `afterAll`.
- Headless `happy-dom` quirk: `<img>` elements have `naturalWidth === 0` because images are not decoded; tests asserting image dimensions must stub `naturalWidth` via `Object.defineProperty`.
- Kept intentionally separate from `tests/shared/dom-fixture.js` to prevent branch merge conflicts with `feat/llm-self-improving-detector`.

### Codebase Coupling
- **Consumers (11 DOM test suites)**:
  - `tests/post-obscurer/post-obscurer.test.js`
  - `tests/dialog/dialog.test.js`
  - `tests/style-injector/style-injector.test.js`
  - `tests/detection/sponsored.test.js`
  - `tests/detection/rules.test.js`
  - `tests/detection/scanner.test.js`
  - `tests/detection/post-collector.test.js`
  - `tests/detection/text-filter.test.js`
  - `tests/dirty-checker/dirty-checker.test.js`
  - `tests/feed-cleaners/feed-cleaners.test.js`
  - `tests/utils/dom.test.js`
- **Dependency**: `happy-dom` (`^21.0.4`, devDependency in `package.json`).

</details>
