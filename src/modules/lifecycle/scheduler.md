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

const scheduler = createScheduler({ VARS, setFeedSettings, runActiveCleaner });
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
- `createScheduler({ VARS, setFeedSettings, runActiveCleaner, windowObj = window, documentObj = document, now = performance.now, onError = console.error }) → { start, stop, processPage }`

### Closure State & Invariants
- `timerId` / `intervalId`: `scheduleNext(delay)` clears `timerId` before `setTimeout(..., Math.max(0, delay))` → at most **1** pending timeout; pauses both timers while `documentObj.hidden === true`.
- `lastCleaningTime`: initialized to `-Infinity` (cold-start safe with monotonic `performance.now()`) and stamped via `now()` in `finally` **after** cleaner returns, preventing back-to-back runs when a scan exceeds `sleepDuration`.
- `started` / `stopped`: `start()` no-ops if `!windowObj || started` and defers timers if started while hidden; `stop()` sets `stopped = true`, removes `scroll`/`popstate`/`visibilitychange` listeners, and clears both timers so in-flight ticks cannot re-arm.

### Execution Rules
- `processPage(eventType = 'timing')`:
  - `eventType === 'timing'` and `now() - lastCleaningTime < sleepDuration` → `scheduleNext(remaining)` and return early.
  - Non-`'timing'` bypasses jitter guard; `'url-changed'` calls `setFeedSettings()` before calling `runActiveCleaner?.()`.
  - `finally` computes `sleepDuration = VARS.isAF ? calculateSleepDuration(VARS.noChangeCounter) : IDLE_SLEEP`.
- `onScroll()` (`{ passive: true }`): if `|scrollY - prevScrollY| > 20` → updates `prevScrollY`, calls `wake()` (resets `VARS.noChangeCounter = 0`; skips `scheduleNext` if already in `FAST_SLEEP` with a pending `timerId`, otherwise sets `sleepDuration = 50` and calls `scheduleNext(50 - elapsed)`).
- `checkUrlChange()` (`popstate` + `500ms` interval): fires `processPage('url-changed')` only when `VARS.prevURL !== windowObj.location?.href`.
- `onVisibilityChange()` (`document.visibilitychange`): clears both timers when `documentObj.hidden` becomes `true`; when visible again, restarts URL polling and runs `processPage('url-changed')` (if URL changed) or `wake()`.

### Codebase Coupling
- **Caller**: `src/index.js` wires `cleaners.runActiveCleaner` and starts the scheduler in `startUp()`.
- **Dispatcher**: `src/modules/feed-cleaners/factory.js` (`createFeedCleaners().runActiveCleaner`) maps `VARS.isNF..isPP` to the bound feed cleaners.
- **Router**: `src/modules/feed-router/feed-router.js` (`setFeedSettings`) mutates `VARS.prevURL`, `VARS.isAF`, `VARS.isNF..isPP`, and resets `VARS.noChangeCounter = 0`.
- **Cleaners & Dirty Checkers**: `src/modules/dirty-checker/` increments `VARS.noChangeCounter`; `src/modules/feed-cleaners/` resets it to `0` on ≥ 16-char DOM length changes.
- **Tests**: `tests/lifecycle/scheduler.test.js` (14 tests: ramp tiers, factory route dispatch, cold-start `now() === 0`, single-timer cancellation, deterministic early-tick reschedule, scroll no-churn coalescing, `popstate` deduplication, background-tab pause/resume + hidden start, idempotent start/stop, off-feed `1000ms` fallback, exception recovery).

</details>
