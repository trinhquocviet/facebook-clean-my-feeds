# DOM Attribute Constants

> `src/constants/dom.js` — Canonical DOM attribute, expando property, and CSS class constants (plus camelCase aliases) used for post hiding, dusting, and container tracking.

## Key Behavior

- **Canonical + alias exports**: Exports `UPPER_SNAKE_CASE` constants alongside historical `camelCase` aliases (`postAtt`, `mainColumnAtt`, etc.) pointing to identical strings.

## Usage

```js
import { postAtt, mainColumnAtt, postPropDS } from '@/constants/index.js';
```

---

<details>
<summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>

### Exports & Constants
- `POST_ATT` / `postAtt = 'cmfr'` (hidden post reason marker)
- `POST_ATT_CPID` / `postAttCPID = 'cmfcpid'` (consecutive hidden post group ID)
- `POST_PROP_DUSTED` / `postPropDS = 'cmfDusted'` (expando dusting pass counter)
- `POST_ATT_CHILD_FLAG` / `postAttChildFlag = 'cmfcf'` (processed child flag)
- `POST_ATT_TAB` / `postAttTab = 'cmftsb'` (mini-caption toggle state bar)
- `REEL_VIDEO_ATT` / `rvAtt = 'cmfrv'` (scanned Reel `<video>` marker)
- `MAIN_COLUMN_ATT` / `mainColumnAtt = 'cmfmc'` (dirty-checker container marker)
- `ICON_NEW_WINDOW_CLASS` / `iconNewWindowClass = 'cmf-link-new'` (external link icon class)

### Codebase Coupling
- **Re-exported by**: `src/constants/index.js`
- **Tests**: `tests/constants/constants.test.js`

</details>
