import { describe, it, expect } from 'bun:test';
import { calculateSleepDuration, createScheduler } from '@/modules/lifecycle/index.js';
import { createFeedCleaners } from '@/modules/feed-cleaners/index.js';

describe('modules/lifecycle', () => {
  describe('calculateSleepDuration', () => {
    it('returns adaptive sleep duration based on noChangeCounter', () => {
      expect(calculateSleepDuration(0)).toBe(50);
      expect(calculateSleepDuration(15)).toBe(50);
      expect(calculateSleepDuration(16)).toBe(75);
      expect(calculateSleepDuration(30)).toBe(75);
      expect(calculateSleepDuration(31)).toBe(100);
      expect(calculateSleepDuration(45)).toBe(100);
      expect(calculateSleepDuration(46)).toBe(150);
      expect(calculateSleepDuration(60)).toBe(150);
      expect(calculateSleepDuration(61)).toBe(1000);
      expect(calculateSleepDuration(200)).toBe(1000);
    });
  });

  describe('createFeedCleaners.runActiveCleaner', () => {
    it('dispatches to the active feed cleaner based on VARS flags', () => {
      const routes = [
        { flag: 'isNF', method: 'mopUpTheNewsFeed', expectedArg: undefined },
        { flag: 'isGF', method: 'mopUpTheGroupsFeed', expectedArg: undefined },
        { flag: 'isVF', method: 'mopUpTheWatchVideosFeed', expectedArg: undefined },
        { flag: 'isMF', method: 'mopUpTheMarketplaceFeed', expectedArg: undefined },
        { flag: 'isSF', method: 'mopUpTheSearchFeed', expectedArg: undefined },
        { flag: 'isRF', method: 'mopUpTheReelFeed', expectedArg: 'sleeping' },
        { flag: 'isPP', method: 'mopUpTheProfilePage', expectedArg: undefined }
      ];

      for (const { flag, method, expectedArg } of routes) {
        let called = false;
        let receivedArg;
        const VARS = {
          isNF: false, isGF: false, isVF: false, isMF: false, isSF: false, isRF: false, isPP: false,
          [flag]: true
        };
        const cleaners = createFeedCleaners({
          VARS,
          getKeyWords: () => ({}),
          masterKeyWords: {},
          postObscurer: {},
          dirtyChecker: {},
          doc: null,
          windowObj: null
        });
        cleaners[method] = (arg) => {
          called = true;
          receivedArg = arg;
        };

        cleaners.runActiveCleaner();
        expect(called).toBe(true);
        expect(receivedArg).toBe(expectedArg);
      }
    });
  });

  describe('createScheduler', () => {
    it('invokes setFeedSettings and runActiveCleaner on url-changed', () => {
      let cleaned = false;
      let setFeedSettingsCalled = false;

      const VARS = { isAF: true, noChangeCounter: 5 };

      const scheduler = createScheduler({
        VARS,
        setFeedSettings: () => { setFeedSettingsCalled = true; },
        runActiveCleaner: () => { cleaned = true; },
        windowObj: { scrollY: 0, setTimeout: () => 1, clearTimeout: () => {}, location: { href: 'https://www.facebook.com/' } }
      });

      scheduler.processPage('url-changed');
      expect(setFeedSettingsCalled).toBe(true);
      expect(cleaned).toBe(true);
    });

    it('runs immediately on cold-start timing tick even when now() is 0', () => {
      let cleaned = false;
      const VARS = { isAF: true, noChangeCounter: 0 };

      const scheduler = createScheduler({
        VARS,
        setFeedSettings: () => {},
        runActiveCleaner: () => { cleaned = true; },
        windowObj: { scrollY: 0, setTimeout: () => 1, clearTimeout: () => {}, location: { href: 'https://www.facebook.com/' } },
        now: () => 0
      });

      scheduler.processPage('timing');
      expect(cleaned).toBe(true);
    });

    it('manages event listeners on start() and cleanup on stop()', () => {
      const listeners = {};
      let intervalCleared = false;
      let timeoutCleared = false;
      let intervalFn = null;

      const mockWindow = {
        scrollY: 0,
        addEventListener: (event, handler) => {
          listeners[event] = handler;
        },
        setInterval: (fn) => {
          intervalFn = fn;
          return 123;
        },
        clearInterval: (id) => {
          if (id === 123) intervalCleared = true;
        },
        setTimeout: () => 456,
        clearTimeout: (id) => {
          if (id === 456) timeoutCleared = true;
        },
        location: { href: 'https://www.facebook.com/' }
      };

      const VARS = {
        isAF: true, noChangeCounter: 0, prevURL: 'https://www.facebook.com/'
      };

      const scheduler = createScheduler({
        VARS,
        setFeedSettings: () => {},
        runActiveCleaner: () => {},
        windowObj: mockWindow
      });

      scheduler.start();
      expect(typeof listeners.scroll).toBe('function');
      expect(typeof listeners.popstate).toBe('function');
      expect(typeof intervalFn).toBe('function');

      // Scroll trigger
      mockWindow.scrollY = 50;
      listeners.scroll();

      // URL change trigger in interval
      VARS.prevURL = 'https://www.facebook.com/old';
      intervalFn();

      scheduler.stop();
      expect(intervalCleared).toBe(true);
      expect(timeoutCleared).toBe(true);
    });

    it('does not double-fire on popstate when prevURL already matches location.href', () => {
      const listeners = {};
      let cleanCalls = 0;

      const mockWindow = {
        scrollY: 0,
        addEventListener: (event, handler) => { listeners[event] = handler; },
        removeEventListener: () => {},
        setInterval: () => 1,
        clearInterval: () => {},
        setTimeout: () => 2,
        clearTimeout: () => {},
        location: { href: 'https://www.facebook.com/groups/feed' }
      };

      const VARS = { isAF: true, noChangeCounter: 0, prevURL: '' };

      const scheduler = createScheduler({
        VARS,
        setFeedSettings: () => { VARS.prevURL = mockWindow.location.href; },
        runActiveCleaner: () => { cleanCalls++; },
        windowObj: mockWindow
      });

      scheduler.start();
      expect(cleanCalls).toBe(1);

      // Same URL popstate should be ignored
      listeners.popstate();
      expect(cleanCalls).toBe(1);

      // New URL popstate should trigger clean
      mockWindow.location.href = 'https://www.facebook.com/watch';
      listeners.popstate();
      expect(cleanCalls).toBe(2);
    });

    it('cancels previous pending timeout to prevent overlapping chains', () => {
      let nextId = 1;
      const activeTimers = new Set();

      const mockWindow = {
        scrollY: 0,
        setTimeout: () => {
          const id = nextId++;
          activeTimers.add(id);
          return id;
        },
        clearTimeout: (id) => {
          activeTimers.delete(id);
        },
        location: { href: 'https://www.facebook.com/' }
      };

      const VARS = { isAF: true, noChangeCounter: 0 };

      const scheduler = createScheduler({
        VARS,
        setFeedSettings: () => {},
        runActiveCleaner: () => {},
        windowObj: mockWindow
      });

      scheduler.processPage('url-changed');
      scheduler.processPage('scrolling');
      scheduler.processPage('scrolling');
      scheduler.processPage('url-changed');

      expect(activeTimers.size).toBe(1);
      scheduler.stop();
      expect(activeTimers.size).toBe(0);
    });

    it('reschedules remaining delay when timing tick fires early (no stall)', () => {
      let cleanCalls = 0;
      let currentTime = 1000;
      const scheduled = [];
      let nextId = 1;

      const mockWindow = {
        scrollY: 0,
        setTimeout: (fn, delay) => {
          const id = nextId++;
          scheduled.push({ id, fn, delay });
          return id;
        },
        clearTimeout: () => {},
        location: { href: 'https://www.facebook.com/' }
      };

      const VARS = { isAF: true, noChangeCounter: 0 };

      const scheduler = createScheduler({
        VARS,
        setFeedSettings: () => {},
        runActiveCleaner: () => { cleanCalls++; },
        windowObj: mockWindow,
        now: () => currentTime
      });

      scheduler.processPage('url-changed');
      expect(cleanCalls).toBe(1);
      expect(scheduled.length).toBe(1);

      // Simulate timer firing 15ms early (35ms remaining)
      currentTime += 15;
      scheduled[0].fn();
      expect(cleanCalls).toBe(1);
      expect(scheduled.length).toBe(2);
      expect(scheduled[1].delay).toBe(35);
    });

    it('coalesces scroll bursts without churning pending FAST_SLEEP timer', () => {
      let cleanCalls = 0;
      let setTimeoutCalls = 0;
      const listeners = {};
      let pending = 0;

      const mockWindow = {
        scrollY: 0,
        addEventListener: (event, handler) => { listeners[event] = handler; },
        removeEventListener: () => {},
        setInterval: () => 1,
        clearInterval: () => {},
        setTimeout: () => { setTimeoutCalls++; pending++; return setTimeoutCalls; },
        clearTimeout: () => { pending--; },
        location: { href: 'https://www.facebook.com/' }
      };

      const VARS = {
        isAF: true, noChangeCounter: 100, prevURL: 'https://www.facebook.com/'
      };

      const scheduler = createScheduler({
        VARS,
        setFeedSettings: () => {},
        runActiveCleaner: () => { cleanCalls++; },
        windowObj: mockWindow,
        now: () => 500
      });

      scheduler.start();
      expect(cleanCalls).toBe(1);
      expect(setTimeoutCalls).toBe(1);

      for (let y = 30; y <= 300; y += 30) {
        mockWindow.scrollY = y;
        listeners.scroll();
      }

      expect(cleanCalls).toBe(1);
      expect(pending).toBe(1);
      // Only 1 reschedule on the first scroll (1000ms -> 50ms); subsequent scrolls do not churn timer
      expect(setTimeoutCalls).toBe(2);
      expect(VARS.noChangeCounter).toBe(0);
    });

    it('removes listeners on stop() and ignores duplicate start()', () => {
      const added = [];
      const removed = [];

      const mockWindow = {
        scrollY: 0,
        addEventListener: (event) => { added.push(event); },
        removeEventListener: (event) => { removed.push(event); },
        setInterval: () => 1,
        clearInterval: () => {},
        setTimeout: () => 2,
        clearTimeout: () => {},
        location: { href: 'https://www.facebook.com/' }
      };

      const VARS = {
        isAF: true, noChangeCounter: 0, prevURL: 'https://www.facebook.com/'
      };

      const scheduler = createScheduler({
        VARS,
        setFeedSettings: () => {},
        runActiveCleaner: () => {},
        windowObj: mockWindow
      });

      scheduler.start();
      scheduler.start();
      expect(added).toEqual(['scroll', 'popstate']);

      scheduler.stop();
      expect(removed).toEqual(['scroll', 'popstate']);
    });

    it('falls back to idle sleep on non-feed pages', () => {
      const delays = [];
      const mockWindow = {
        scrollY: 0,
        setTimeout: (fn, delay) => { delays.push(delay); return delays.length; },
        clearTimeout: () => {},
        location: { href: 'https://www.facebook.com/settings' }
      };

      const VARS = { isAF: false, noChangeCounter: 0 };

      const scheduler = createScheduler({
        VARS,
        setFeedSettings: () => {},
        runActiveCleaner: () => {},
        windowObj: mockWindow
      });

      scheduler.processPage('url-changed');
      expect(delays[delays.length - 1]).toBe(1000);
    });

    it('survives uncaught cleaner exceptions and continues scheduling', () => {
      let scheduledCount = 0;
      const errors = [];

      const mockWindow = {
        scrollY: 0,
        setTimeout: () => {
          scheduledCount++;
          return scheduledCount;
        },
        clearTimeout: () => {},
        location: { href: 'https://www.facebook.com/' }
      };

      const VARS = { isAF: true, noChangeCounter: 0 };

      const scheduler = createScheduler({
        VARS,
        setFeedSettings: () => {},
        runActiveCleaner: () => {
          throw new Error('DOM structure changed');
        },
        windowObj: mockWindow,
        onError: (err) => { errors.push(err); }
      });

      expect(() => scheduler.processPage('url-changed')).not.toThrow();
      expect(scheduledCount).toBe(1);
      expect(errors.length).toBe(1);
    });

    it('pauses timers when tab is hidden and resumes on visibilitychange', () => {
      const docListeners = {};
      const activeIntervals = new Set();
      const activeTimeouts = new Set();
      let nextIntervalId = 1;
      let nextTimeoutId = 1;
      let cleanCalls = 0;
      let removedVisListener = false;

      const mockWindow = {
        scrollY: 0,
        addEventListener: () => {},
        removeEventListener: () => {},
        setInterval: () => {
          const id = nextIntervalId++;
          activeIntervals.add(id);
          return id;
        },
        clearInterval: (id) => { activeIntervals.delete(id); },
        setTimeout: () => {
          const id = nextTimeoutId++;
          activeTimeouts.add(id);
          return id;
        },
        clearTimeout: (id) => { activeTimeouts.delete(id); },
        location: { href: 'https://www.facebook.com/' }
      };

      const mockDocument = {
        hidden: false,
        addEventListener: (event, handler) => { docListeners[event] = handler; },
        removeEventListener: (event) => {
          if (event === 'visibilitychange') removedVisListener = true;
        }
      };

      const VARS = { isAF: true, noChangeCounter: 100, prevURL: '' };

      const scheduler = createScheduler({
        VARS,
        setFeedSettings: () => { VARS.prevURL = mockWindow.location.href; },
        runActiveCleaner: () => { cleanCalls++; },
        windowObj: mockWindow,
        documentObj: mockDocument
      });

      scheduler.start();
      expect(cleanCalls).toBe(1);
      expect(activeIntervals.size).toBe(1);
      expect(activeTimeouts.size).toBe(1);

      // Hide tab -> clears both timers
      mockDocument.hidden = true;
      docListeners.visibilitychange();
      expect(activeIntervals.size).toBe(0);
      expect(activeTimeouts.size).toBe(0);

      // Show tab (same URL) -> restores interval and schedules fast wake
      mockDocument.hidden = false;
      docListeners.visibilitychange();
      expect(activeIntervals.size).toBe(1);
      expect(activeTimeouts.size).toBe(1);
      expect(VARS.noChangeCounter).toBe(0);

      // Hide and change URL while hidden -> showing runs url-changed clean immediately
      mockDocument.hidden = true;
      docListeners.visibilitychange();
      mockWindow.location.href = 'https://www.facebook.com/watch';
      mockDocument.hidden = false;
      docListeners.visibilitychange();
      expect(cleanCalls).toBe(2);
      expect(activeIntervals.size).toBe(1);
      expect(activeTimeouts.size).toBe(1);

      scheduler.stop();
      expect(removedVisListener).toBe(true);
      expect(activeIntervals.size).toBe(0);
      expect(activeTimeouts.size).toBe(0);
    });

    it('defers initial timers when started in a hidden background tab', () => {
      const docListeners = {};
      let cleanCalls = 0;
      let intervalCount = 0;
      let timeoutCount = 0;

      const mockWindow = {
        scrollY: 0,
        addEventListener: () => {},
        removeEventListener: () => {},
        setInterval: () => ++intervalCount,
        clearInterval: () => {},
        setTimeout: () => ++timeoutCount,
        clearTimeout: () => {},
        location: { href: 'https://www.facebook.com/' }
      };

      const mockDocument = {
        hidden: true,
        addEventListener: (event, handler) => { docListeners[event] = handler; },
        removeEventListener: () => {}
      };

      const VARS = { isAF: true, noChangeCounter: 0, prevURL: '' };

      const scheduler = createScheduler({
        VARS,
        setFeedSettings: () => { VARS.prevURL = mockWindow.location.href; },
        runActiveCleaner: () => { cleanCalls++; },
        windowObj: mockWindow,
        documentObj: mockDocument
      });

      scheduler.start();
      expect(cleanCalls).toBe(0);
      expect(intervalCount).toBe(0);
      expect(timeoutCount).toBe(0);

      mockDocument.hidden = false;
      docListeners.visibilitychange();
      expect(cleanCalls).toBe(1);
      expect(intervalCount).toBe(1);
      expect(timeoutCount).toBe(1);
    });
  });
});
