# Feed Cleaners Factory

> `src/modules/feed-cleaners/factory.js` — Binds every route cleaner to the runtime context so the scheduler can call them without arguments.

## Flow

```mermaid
flowchart LR
    Index["src/index.js startUp"] --> Factory["createFeedCleaners({ VARS, getKeyWords, postObscurer, dirtyChecker, log, doc, windowObj })"]
    Factory --> Ctx["getContext(dirtyFn) builds per-call context"]
    Ctx --> Cleaners["mopUpThe*Feed / mopUpTheProfilePage"]
    Factory --> Run["runActiveCleaner(): first truthy VARS route flag wins"]
```

## Key Behavior

- **Per-call context**: `getContext(dirtyFn)` re-reads `getKeyWords()` on every invocation so language switches apply on the next pass.
- **Route dispatch**: `runActiveCleaner()` walks `isNF → isGF → isVF → isMF → isSF → isRF → isPP` and runs only the first active route.
- **Reels cleaner and `mp_*` helpers** bypass the context object and receive only what they need (`VARS`, `doc`, keywords). `mopUpTheMarketplaceFeed` itself uses the shared context like the other feed cleaners.

## Usage

```js
import { createFeedCleaners } from '@/modules/feed-cleaners/index.js';

const cleaners = createFeedCleaners({ VARS, getKeyWords: () => KeyWords, postObscurer, dirtyChecker, log, doc, windowObj: window });
cleaners.runActiveCleaner();
```

---

<details>
<summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>

### Exports & Constants
- `createFeedCleaners({ VARS, getKeyWords, postObscurer, dirtyChecker, log = '', doc = document, windowObj = window }) → cleaners`
- `cleaners`: `mopUpTheNewsFeed`, `mopUpTheGroupsFeed`, `mopUpTheWatchVideosFeed`, `mopUpTheMarketplaceFeed`, `mopUpTheSearchFeed`, `mopUpTheReelFeed(caller)`, `mopUpTheProfilePage`, `mp_hideBox(box, reason)`, `mp_stopTrackingDirtIntoMyHouse()`, `mp_hideSponsoredItems()`, `runActiveCleaner()`.

### State & Invariants
- No module-level state; all state lives on the injected `VARS`.
- Context passed to cleaners: `{ VARS, KeyWords, postObscurer, isTheHouseDirty, log, doc, windowObj }`. `masterKeyWords` is no longer injected (its only consumer, the retired info-box scrubber, was removed).

### Execution Rules
1. Each `mopUpThe*` wrapper pairs its cleaner with the matching `dirtyChecker.*_isTheHouseDirty`.
2. `runActiveCleaner()` returns after the first route whose `VARS[flag]` is truthy.

### Codebase Coupling
- **Caller**: `src/index.js` (`startUp`).
- **Consumers**: `news-feed-cleaner.js`, `groups-cleaner.js`, `watch-cleaner.js`, `marketplace-cleaner.js`, `search-cleaner.js`, `reels-cleaner.js`, `profile-cleaner.js`.
- **Tests**: `tests/feed-cleaners/feed-cleaners.test.js`.

</details>
