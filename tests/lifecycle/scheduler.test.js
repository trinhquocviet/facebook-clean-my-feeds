import { describe, it, expect } from 'bun:test';
import { calculateSleepDuration, createScheduler } from '@/modules/lifecycle/index.js';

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

  describe('createScheduler', () => {
    it('dispatches to News Feed cleaner when isNF is true', () => {
      let newsFeedCleaned = false;
      let setFeedSettingsCalled = false;

      const VARS = {
        isNF: true, isGF: false, isVF: false, isMF: false, isSF: false, isRF: false, isPP: false,
        isAF: true, noChangeCounter: 5
      };

      const scheduler = createScheduler({
        VARS,
        setFeedSettings: () => { setFeedSettingsCalled = true; },
        cleaners: { mopUpTheNewsFeed: () => { newsFeedCleaned = true; } },
        windowObj: { scrollY: 0, setTimeout: () => 1, clearTimeout: () => {}, location: { href: 'https://www.facebook.com/' } }
      });

      scheduler.processPage('url-changed');
      expect(setFeedSettingsCalled).toBe(true);
      expect(newsFeedCleaned).toBe(true);
    });

    it('dispatches to Groups, Watch, Marketplace, Search, Reels, and Profile cleaners', () => {
      const feeds = [
        { flag: 'isGF', method: 'mopUpTheGroupsFeed' },
        { flag: 'isVF', method: 'mopUpTheWatchVideosFeed' },
        { flag: 'isMF', method: 'mopUpTheMarketplaceFeed' },
        { flag: 'isSF', method: 'mopUpTheSearchFeed' },
        { flag: 'isRF', method: 'mopUpTheReelFeed' },
        { flag: 'isPP', method: 'mopUpTheProfilePage' },
      ];

      for (const { flag, method } of feeds) {
        let called = false;
        const VARS = {
          isNF: false, isGF: false, isVF: false, isMF: false, isSF: false, isRF: false, isPP: false,
          isAF: true, noChangeCounter: 0, [flag]: true
        };

        const cleaners = {
          [method]: () => { called = true; }
        };

        const scheduler = createScheduler({
          VARS,
          setFeedSettings: () => {},
          cleaners,
          windowObj: { scrollY: 0, setTimeout: () => 1, clearTimeout: () => {}, location: { href: 'https://www.facebook.com/' } }
        });

        scheduler.processPage('scrolling');
        expect(called).toBe(true);
      }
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
        isNF: true, isGF: false, isVF: false, isMF: false, isSF: false, isRF: false, isPP: false,
        isAF: true, noChangeCounter: 0, prevURL: 'https://www.facebook.com/'
      };

      const scheduler = createScheduler({
        VARS,
        setFeedSettings: () => {},
        cleaners: { mopUpTheNewsFeed: () => {} },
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

      const VARS = {
        isNF: true, isGF: false, isVF: false, isMF: false, isSF: false, isRF: false, isPP: false,
        isAF: true, noChangeCounter: 0
      };

      const scheduler = createScheduler({
        VARS,
        setFeedSettings: () => {},
        cleaners: { mopUpTheNewsFeed: () => {} },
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

      const VARS = {
        isNF: true, isGF: false, isVF: false, isMF: false, isSF: false, isRF: false, isPP: false,
        isAF: true, noChangeCounter: 0
      };

      const scheduler = createScheduler({
        VARS,
        setFeedSettings: () => {},
        cleaners: { mopUpTheNewsFeed: () => { cleanCalls++; } },
        windowObj: mockWindow
      });

      scheduler.processPage('url-changed');
      expect(cleanCalls).toBe(1);
      expect(scheduled.length).toBe(1);

      // Simulate timer firing immediately (< 50ms sleepDuration)
      scheduled[0].fn();
      expect(cleanCalls).toBe(1);
      expect(scheduled.length).toBe(2);
      expect(scheduled[1].delay).toBeGreaterThanOrEqual(0);
      expect(scheduled[1].delay).toBeLessThanOrEqual(50);
    });

    it('coalesces scroll bursts into one scheduled tick instead of cleaning synchronously', () => {
      let cleanCalls = 0;
      const listeners = {};
      let pending = 0;

      const mockWindow = {
        scrollY: 0,
        addEventListener: (event, handler) => { listeners[event] = handler; },
        removeEventListener: () => {},
        setInterval: () => 1,
        clearInterval: () => {},
        setTimeout: () => { pending++; return pending; },
        clearTimeout: () => { pending--; },
        location: { href: 'https://www.facebook.com/' }
      };

      const VARS = {
        isNF: true, isGF: false, isVF: false, isMF: false, isSF: false, isRF: false, isPP: false,
        isAF: true, noChangeCounter: 100, prevURL: 'https://www.facebook.com/'
      };

      const scheduler = createScheduler({
        VARS,
        setFeedSettings: () => {},
        cleaners: { mopUpTheNewsFeed: () => { cleanCalls++; } },
        windowObj: mockWindow
      });

      scheduler.start();
      expect(cleanCalls).toBe(1);

      for (let y = 30; y <= 300; y += 30) {
        mockWindow.scrollY = y;
        listeners.scroll();
      }

      expect(cleanCalls).toBe(1);
      expect(pending).toBe(1);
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
        isNF: true, isGF: false, isVF: false, isMF: false, isSF: false, isRF: false, isPP: false,
        isAF: true, noChangeCounter: 0, prevURL: 'https://www.facebook.com/'
      };

      const scheduler = createScheduler({
        VARS,
        setFeedSettings: () => {},
        cleaners: { mopUpTheNewsFeed: () => {} },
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

      const VARS = {
        isNF: false, isGF: false, isVF: false, isMF: false, isSF: false, isRF: false, isPP: false,
        isAF: false, noChangeCounter: 0
      };

      const scheduler = createScheduler({
        VARS,
        setFeedSettings: () => {},
        cleaners: {},
        windowObj: mockWindow
      });

      scheduler.processPage('url-changed');
      expect(delays[delays.length - 1]).toBe(1000);
    });

    it('survives uncaught cleaner exceptions and continues scheduling', () => {
      let scheduledCount = 0;
      const origError = console.error;
      const errors = [];
      console.error = (...args) => { errors.push(args); };

      try {
        const mockWindow = {
          scrollY: 0,
          setTimeout: () => {
            scheduledCount++;
            return scheduledCount;
          },
          clearTimeout: () => {},
          location: { href: 'https://www.facebook.com/' }
        };

        const VARS = {
          isNF: true, isGF: false, isVF: false, isMF: false, isSF: false, isRF: false, isPP: false,
          isAF: true, noChangeCounter: 0
        };

        const scheduler = createScheduler({
          VARS,
          setFeedSettings: () => {},
          cleaners: {
            mopUpTheNewsFeed: () => {
              throw new Error('DOM structure changed');
            }
          },
          windowObj: mockWindow
        });

        expect(() => scheduler.processPage('url-changed')).not.toThrow();
        expect(scheduledCount).toBe(1);
        expect(errors.length).toBe(1);
      } finally {
        console.error = origError;
      }
    });
  });
});
