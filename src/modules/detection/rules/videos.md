# Videos Feed Detection Rules

> `src/modules/detection/rules/videos.js` — Classifies Live videos, Instagram reposts, and duplicate videos in the Watch / Videos Feed.

## Key Behavior

- **First-match badge checks**: `vf_isVideoLive` and `vf_isInstagram` use `querySelector(...) !== null` instead of `querySelectorAll`.
- **O(P) duplicate video support**: `extractVideoId(post)` parses both `/watch/?v=<id>` and `/<publisher>/videos/<id>/` URLs; `vf_hideDuplicateVideos` accepts an optional `seenVideoIds` `Set` to deduplicate in O(1) per post, falling back to document-wide `findDuplicateVideos` when omitted.

## Usage

```js
import { vf_isVideoLive, vf_isInstagram, vf_hideDuplicateVideos } from '@/modules/detection/rules/videos.js';

const seen = new Set();
vf_hideDuplicateVideos(post, postQuery, vf_hidePost, KeyWords, '', document, seen);
```

---

<details>
<summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>

*Extends the Key Behavior above with exact symbols, invariants, and cross-module dependencies.*

### Exports & Constants
- `vf_isVideoLive(post, KeyWords) -> string`
- `vf_isInstagram(post, KeyWords) -> string`
- `extractVideoId(post) -> { id: string, pattern: '1' | '2' } | null`
- `findDuplicateVideos(urlQuery, postQuery, patternUsed, vf_hidePost, KeyWords, log = '', doc = document) -> void`
- `vf_hideDuplicateVideos(post, postQuery, vf_hidePost, KeyWords, log = '', doc = document, seenVideoIds = null) -> void`

### State & Invariants
- Stateless module; when `seenVideoIds instanceof Set` is supplied, caller owns the `Set` lifetime (typically scoped to a single mop pass).

### Execution Rules
- `vf_hideDuplicateVideos`: if `seenVideoIds` is a `Set`, hides `post` on duplicate `id` and records unseen `id`s without querying `doc`; otherwise queries `doc` via `findDuplicateVideos` preserving index `0` and hiding indices `1..N`.

### Codebase Coupling
- **Re-exported by**: `src/modules/detection/index.js`
- **Callers**: `src/modules/feed-cleaners/watch-cleaner.js`
- **Tests**: `tests/detection/rules.test.js`

</details>
