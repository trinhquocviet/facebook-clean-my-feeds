# News Feed Detection Rules

> `src/modules/detection/rules/news-feed.js` — Structural and heuristic classifiers for News Feed posts (suggestions, reels, PYMK, follow, paid partnerships, stories, like ceilings).

## Key Behavior

- **First-match existence queries**: `nf_isGroupsYouMightLike`, `nf_isPeopleYouMayKnow`, `nf_isPaidPartnership`, `nf_isStoriesPost`, and `nf_postExceedsLikeCount` use `querySelector` instead of full-subtree `querySelectorAll`.
- **Header short-circuit**: `nf_isFollow` queries `post.querySelector('h4')` once up front; if absent, it immediately returns `''`, skipping all 6 `:scope h4...` leaf queries and the unfollowed header button check.
- **Hoisted constants**: Static selector arrays and the multi-script `UNICODE_DIGIT_RE` (8 script systems distinguishing comment-count notices from suggestions) are compiled once at module scope.

## Usage

```js
import { nf_isSuggested, nf_isFollow, nf_isShortReelVideo } from '@/modules/detection/rules/news-feed.js';

const reason = nf_isSuggested(post, KeyWords, VARS) || nf_isFollow(post, KeyWords);
```

---

<details>
<summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>

*Extends the Key Behavior above with exact symbols, invariants, and cross-module dependencies.*

### Exports & Constants
- `nf_isGroupsYouMightLike(post) -> boolean`
- `nf_isUnjoinedGroupPost(post) -> boolean`
- `nf_isReelsAndShortVideos(post, KeyWords, VARS) -> string`
- `nf_isSuggested(post, KeyWords, VARS) -> string`
- `nf_isPeopleYouMayKnow(post, KeyWords) -> string`
- `nf_isPaidPartnership(post, KeyWords) -> string`
- `nf_isSponsoredPaidBy(post, KeyWords) -> string`
- `nf_isShortReelVideo(post, KeyWords) -> string`
- `nf_isEventsYouMayLike(post, KeyWords) -> string`
- `nf_hasUnfollowedButtonInHeader(post) -> boolean`
- `nf_isFollow(post, KeyWords) -> string`
- `nf_isParticipate(post, KeyWords) -> string`
- `nf_isStoriesPost(post, KeyWords) -> string`
- `nf_postExceedsLikeCount(post, KeyWords, VARS) -> string`

### State & Invariants
- Pure stateless functions; no module-level mutable state.

### Execution Rules
- `nf_isSuggested`: checks `SUGGESTED_QUERIES` leaf text (excluding Reels trays and text beginning with any digit in `UNICODE_DIGIT_RE`), then cascades to `nf_isGroupsYouMightLike`, `nf_isUnjoinedGroupPost`, and `isAdTrackingUrl`.
- `nf_isShortReelVideo`: matches iff `post.querySelectorAll('a[href*="/reel/"]').length === 1`.
- `nf_isFollow`: checks `header = post.querySelector('h4')`, then `querySelectorAllNoChildren(post, FOLLOW_QUERIES, 0, false)`, then `hasUnfollowedButtonInHeaderElement(header)`.

### Codebase Coupling
- **Re-exported by**: `src/modules/detection/index.js`
- **Dependencies**: `cleanText`, `getFullNumber`, `querySelectorAllNoChildren` from `@/utils/index.js`; `isAdTrackingUrl` from `@/modules/detection/sponsored.js`.
- **Callers**: `src/modules/feed-cleaners/news-feed-cleaner.js`
- **Tests**: `tests/detection/rules.test.js`

</details>
