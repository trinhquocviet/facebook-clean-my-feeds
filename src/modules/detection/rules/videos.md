# Videos Feed Detection Rules

> `src/modules/detection/rules/videos.js` — Classifies Live videos, Instagram reposts, and duplicate videos in the Watch / Videos Feed.

## Key Behavior

- **First-match badge checks**: `vf_isVideoLive` and `vf_isInstagram` use `querySelector(...) !== null` instead of `querySelectorAll`.
- **O(P) duplicate video support**: `extractVideoId(post)` parses both `/watch/?v=<id>` and `/<publisher>/videos/<id>/` URLs; `vf_hideDuplicateVideos` deduplicates in O(1) per post using a caller-owned `seenVideoIds` `Set`.

## Usage

```js
import { vf_isVideoLive, vf_isInstagram, vf_hideDuplicateVideos } from '@/modules/detection/rules/videos.js';

const seen = new Set();
vf_hideDuplicateVideos(post, vf_hidePost, KeyWords, '', seen);
```

---

<details>
<summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>

*Extends the Key Behavior above with exact symbols, invariants, and cross-module dependencies.*

### Exports & Constants
- `vf_isVideoLive(post, KeyWords) -> string`
- `vf_isInstagram(post, KeyWords) -> string`
- `extractVideoId(post) -> { id: string, pattern: '1' | '2' } | null`
- `vf_hideDuplicateVideos(post, vf_hidePost, KeyWords, log = '', seenVideoIds = null) -> void`

### State & Invariants
- Stateless module; caller owns the `seenVideoIds` `Set` lifetime (scoped to a single mop pass).

### Execution Rules
- `vf_hideDuplicateVideos`: requires `seenVideoIds instanceof Set`; hides `post` on duplicate `id` and records unseen `id`s without querying `doc`.

### Codebase Coupling
- **Re-exported by**: `src/modules/detection/index.js`
- **Callers**: `src/modules/feed-cleaners/watch-cleaner.js`
- **Tests**: `tests/detection/rules.test.js`

</details>
