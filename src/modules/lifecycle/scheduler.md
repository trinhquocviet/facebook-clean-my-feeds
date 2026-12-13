# Lifecycle Scheduler

> `src/modules/lifecycle/scheduler.js` — Single-timer adaptive feed-cleaning loop (`50ms` active → `1000ms` idle) without full-DOM `MutationObserver` overhead.

## Flow

```mermaid
flowchart TD
  S["scroll (delta over 20px)"] --> W["wake(): reset counter, 50ms"]
  W --> NEXT
  U["popstate / 500ms URL poll"] --> P["processPage(eventType)"]
  T["setTimeout ('timing')"] --> P

  P --> J{"Early timing tick?"}
  J -->|Yes| R["scheduleNext(remaining)"]
  R --> T
  J -->|No| TRY["try: setFeedSettings + runActiveCleaner()"]

  TRY --> FIN["finally: update sleepDuration and lastCleaningTime"]
  TRY -.->|error| ERR["catch: console.error"]
  ERR --> FIN

  FIN --> NEXT["scheduleNext(sleepDuration)"]
  NEXT -->|clears old timerId| T
```

## Key Behavior

- **Adaptive speed**: Backs off `50ms → 75ms → 100ms → 150ms → 1000ms` as the feed stays quiet; snaps back to `50ms` on DOM changes or scroll, and idles at `1000ms` on non-feed pages.
- **Smooth scrolling**: Passive `scroll` listener coalesces bursts via `wake()` instead of cleaning synchronously, capping scroll-triggered scans to once per `50ms`.
- **Single-timer & stall-safe**: Always cancels the previous timeout before scheduling the next, reschedules early timer jitter, and isolates cleaner errors.

## Usage

```js
import { createScheduler } from '@/modules/lifecycle/index.js';

const scheduler = createScheduler({ VARS, setFeedSettings, cleaners });
scheduler.start();
scheduler.stop();
```

---

<details>
<summary><strong>LLM Reference (Exact Spec &amp; Codebase Coupling)</strong></summary>

*Extends the Flow and Key Behavior above with exact symbols, invariants, and cross-module dependencies.*

### Exports & Constants
- `FAST_SLEEP = 50`, `IDLE_SLEEP = 1000`, `SCROLL_THRESHOLD = 20`, `URL_POLL_MS = 500`
- `calculateSleepDuration(noChangeCounter)`: `<16 → 50`, `<31 → 75`, `<46 → 100`, `<61 → 150`, `>=61 → 1000`
- `createScheduler({ VARS, setFeedSettings, cleaners, windowObj = window }) → { start, stop, processPage }`

### Closure State & Invariants
- `timerId` / `intervalId`: `scheduleNext(delay)` clears `timerId` before `setTimeout(..., Math.max(0, delay))` → at most **1** pending timeout.
- `lastCleaningTime`: stamped in `finally` **after** cleaner returns, preventing back-to-back runs when a scan exceeds `sleepDuration`.
- `started` / `stopped`: `start()` no-ops if `!windowObj || started`; `stop()` sets `stopped = true`, removes `scroll`/`popstate` listeners, and clears both timers so in-flight ticks cannot re-arm.

### Execution Rules
- `processPage(eventType = 'timing')`:
  - `eventType === 'timing'` and `Date.now() - lastCleaningTime < sleepDuration` → `scheduleNext(remaining)` and return early.
  - Non-`'timing'` bypasses jitter guard; `'url-changed'` calls `setFeedSettings()` before cleaning.
  - `finally` computes `sleepDuration = VARS.isAF ? calculateSleepDuration(VARS.noChangeCounter) : IDLE_SLEEP`.
- `runActiveCleaner()` (exclusive `if/else if` priority): `isNF → mopUpTheNewsFeed`, `isGF → mopUpTheGroupsFeed`, `isVF → mopUpTheWatchVideosFeed`, `isMF → mopUpTheMarketplaceFeed`, `isSF → mopUpTheSearchFeed`, `isRF → mopUpTheReelFeed('sleeping')`, `isPP → mopUpTheProfilePage`.
- `onScroll()` (`{ passive: true }`): if `|scrollY - prevScrollY| > 20` → updates `prevScrollY`, calls `wake()` (`VARS.noChangeCounter = 0`, `sleepDuration = 50`, `scheduleNext(50 - elapsed)`).
- `onPopState()` / `onUrlPoll()` (`500ms`): fires `processPage('url-changed')` on `popstate` or `VARS.prevURL !== windowObj.location?.href`.

### Codebase Coupling
- **Caller**: `src/index.js` constructs and starts the scheduler in `startUp()`.
- **Router**: `src/modules/feed-router/feed-router.js` (`setFeedSettings`) mutates `VARS.prevURL`, `VARS.isAF`, `VARS.isNF..isPP`, and resets `VARS.noChangeCounter = 0`.
- **Cleaners & Dirty Checkers**: `src/modules/dirty-checker/` increments `VARS.noChangeCounter`; `src/modules/feed-cleaners/` resets it to `0` on ≥ 16-char DOM length changes.
- **Tests**: `tests/lifecycle/scheduler.test.js` (10 tests: ramp tiers, route dispatch, single-timer cancellation, jitter reschedule, scroll coalescing, idempotent start/stop, off-feed `1000ms` fallback, exception recovery).

</details>
