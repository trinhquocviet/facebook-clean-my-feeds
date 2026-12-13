// Documentation: ./scheduler.md

const FAST_SLEEP = 50;
const IDLE_SLEEP = 1000;
const SCROLL_THRESHOLD = 20;
const URL_POLL_MS = 500;

const defaultNow = () => (
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now()
);
const defaultOnError = (err) => console.error('-- fbcmf :: scheduler error:', err);

export function calculateSleepDuration(noChangeCounter) {
  if (noChangeCounter < 16) return FAST_SLEEP;
  if (noChangeCounter < 31) return 75;
  if (noChangeCounter < 46) return 100;
  if (noChangeCounter < 61) return 150;
  return IDLE_SLEEP;
}

export function createScheduler({
  VARS,
  setFeedSettings,
  runActiveCleaner,
  windowObj = typeof window !== 'undefined' ? window : null,
  documentObj = typeof document !== 'undefined' ? document : null,
  now = defaultNow,
  onError = defaultOnError
}) {
  let prevScrollY = windowObj?.scrollY ?? 0;
  let lastCleaningTime = -Infinity;
  let sleepDuration = FAST_SLEEP;
  let timerId = null;
  let intervalId = null;
  let stopped = false;
  let started = false;

  function isHidden() {
    return Boolean(documentObj?.hidden);
  }

  function clearTimers() {
    if (intervalId !== null) {
      windowObj?.clearInterval?.(intervalId);
      intervalId = null;
    }
    if (timerId !== null) {
      windowObj?.clearTimeout?.(timerId);
      timerId = null;
    }
  }

  function startUrlPolling() {
    if (intervalId === null && windowObj?.setInterval) {
      intervalId = windowObj.setInterval(checkUrlChange, URL_POLL_MS);
    }
  }

  function scheduleNext(delay) {
    if (stopped || isHidden()) return;
    if (timerId !== null) {
      windowObj?.clearTimeout?.(timerId);
      timerId = null;
    }
    if (windowObj?.setTimeout) {
      timerId = windowObj.setTimeout(() => {
        timerId = null;
        processPage('timing');
      }, Math.max(0, delay));
    }
  }

  function processPage(eventType = 'timing') {
    if (eventType === 'timing') {
      const elapsedTime = now() - lastCleaningTime;
      if (elapsedTime < sleepDuration) {
        scheduleNext(sleepDuration - elapsedTime);
        return;
      }
    }

    try {
      if (eventType === 'url-changed') {
        setFeedSettings();
      }
      runActiveCleaner?.();
    } catch (err) {
      onError(err);
    } finally {
      sleepDuration = VARS.isAF ? calculateSleepDuration(VARS.noChangeCounter) : IDLE_SLEEP;
      lastCleaningTime = now();
      scheduleNext(sleepDuration);
    }
  }

  function wake() {
    VARS.noChangeCounter = 0;
    if (sleepDuration === FAST_SLEEP && timerId !== null) return;
    sleepDuration = FAST_SLEEP;
    scheduleNext(FAST_SLEEP - (now() - lastCleaningTime));
  }

  function onScroll() {
    const currentScrollY = windowObj.scrollY;
    if (Math.abs(currentScrollY - prevScrollY) > SCROLL_THRESHOLD) {
      prevScrollY = currentScrollY;
      wake();
    }
  }

  function checkUrlChange() {
    if (VARS.prevURL !== windowObj.location?.href) {
      processPage('url-changed');
    }
  }

  function onVisibilityChange() {
    if (!started || stopped) return;
    if (isHidden()) {
      clearTimers();
      return;
    }

    startUrlPolling();
    if (VARS.prevURL !== windowObj.location?.href) {
      processPage('url-changed');
    } else {
      wake();
    }
  }

  function start() {
    if (!windowObj || started) return;
    started = true;
    stopped = false;

    windowObj.addEventListener?.('scroll', onScroll, { passive: true });
    windowObj.addEventListener?.('popstate', checkUrlChange);
    documentObj?.addEventListener?.('visibilitychange', onVisibilityChange);

    if (!isHidden()) {
      startUrlPolling();
      processPage('url-changed');
    }
  }

  function stop() {
    stopped = true;
    started = false;
    documentObj?.removeEventListener?.('visibilitychange', onVisibilityChange);
    if (!windowObj) return;

    windowObj.removeEventListener?.('scroll', onScroll);
    windowObj.removeEventListener?.('popstate', checkUrlChange);
    clearTimers();
  }

  return {
    start,
    stop,
    processPage
  };
}
