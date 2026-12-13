// Documentation: ./scheduler.md

const FAST_SLEEP = 50;
const IDLE_SLEEP = 1000;
const SCROLL_THRESHOLD = 20;
const URL_POLL_MS = 500;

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
  cleaners,
  windowObj = typeof window !== 'undefined' ? window : null
}) {
  let prevScrollY = windowObj?.scrollY ?? 0;
  let lastCleaningTime = 0;
  let sleepDuration = FAST_SLEEP;
  let timerId = null;
  let intervalId = null;
  let stopped = false;
  let started = false;

  function scheduleNext(delay) {
    if (stopped) return;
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

  function runActiveCleaner() {
    if (VARS.isNF) cleaners.mopUpTheNewsFeed?.();
    else if (VARS.isGF) cleaners.mopUpTheGroupsFeed?.();
    else if (VARS.isVF) cleaners.mopUpTheWatchVideosFeed?.();
    else if (VARS.isMF) cleaners.mopUpTheMarketplaceFeed?.();
    else if (VARS.isSF) cleaners.mopUpTheSearchFeed?.();
    else if (VARS.isRF) cleaners.mopUpTheReelFeed?.('sleeping');
    else if (VARS.isPP) cleaners.mopUpTheProfilePage?.();
  }

  function processPage(eventType = 'timing') {
    if (eventType === 'timing') {
      const elapsedTime = Date.now() - lastCleaningTime;
      if (elapsedTime < sleepDuration) {
        scheduleNext(sleepDuration - elapsedTime);
        return;
      }
    }

    try {
      if (eventType === 'url-changed') {
        setFeedSettings();
      }
      runActiveCleaner();
    } catch (err) {
      console.error('-- fbcmf :: scheduler error:', err);
    } finally {
      sleepDuration = VARS.isAF ? calculateSleepDuration(VARS.noChangeCounter) : IDLE_SLEEP;
      lastCleaningTime = Date.now();
      scheduleNext(sleepDuration);
    }
  }

  function wake() {
    VARS.noChangeCounter = 0;
    sleepDuration = FAST_SLEEP;
    scheduleNext(FAST_SLEEP - (Date.now() - lastCleaningTime));
  }

  function onScroll() {
    const currentScrollY = windowObj.scrollY;
    if (Math.abs(currentScrollY - prevScrollY) > SCROLL_THRESHOLD) {
      prevScrollY = currentScrollY;
      wake();
    }
  }

  function onPopState() {
    processPage('url-changed');
  }

  function onUrlPoll() {
    if (VARS.prevURL !== windowObj.location?.href) {
      processPage('url-changed');
    }
  }

  function start() {
    if (!windowObj || started) return;
    started = true;
    stopped = false;

    windowObj.addEventListener?.('scroll', onScroll, { passive: true });
    windowObj.addEventListener?.('popstate', onPopState);
    if (windowObj.setInterval) {
      intervalId = windowObj.setInterval(onUrlPoll, URL_POLL_MS);
    }

    processPage('url-changed');
  }

  function stop() {
    stopped = true;
    started = false;
    if (!windowObj) return;

    windowObj.removeEventListener?.('scroll', onScroll);
    windowObj.removeEventListener?.('popstate', onPopState);
    if (intervalId !== null) {
      windowObj.clearInterval?.(intervalId);
      intervalId = null;
    }
    if (timerId !== null) {
      windowObj.clearTimeout?.(timerId);
      timerId = null;
    }
  }

  return {
    start,
    stop,
    processPage
  };
}
