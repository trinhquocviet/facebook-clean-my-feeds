import { describe, it, expect, beforeEach, afterAll } from 'bun:test';
import {
  buildCleanerOptionsSignature,
  isSettledPostUnchanged,
  recordSettledPost
} from '@/modules/feed-cleaners/post-cache.js';
import { createInitialState } from '@/state/index.js';
import { createSharedDom } from '../shared/happy-dom.js';

describe('modules/feed-cleaners/post-cache', () => {
  const dom = createSharedDom();
  let VARS;

  beforeEach(() => {
    dom.reset();
    VARS = createInitialState();
  });

  afterAll(() => {
    dom.cleanup();
  });

  describe('buildCleanerOptionsSignature', () => {
    it('returns stable fallback instead of Date.now when Options is circular', () => {
      const circular = {};
      circular.self = circular;
      VARS.Options = circular;
      VARS.language = 'en';

      const sig1 = buildCleanerOptionsSignature(VARS);
      const sig2 = buildCleanerOptionsSignature(VARS);
      expect(sig1).toBe(sig2);
      expect(sig1).toBe('fallback|en|0');
    });

    it('uses optionsVersion O(1) fast path without JSON.stringify when optionsVersion > 0', () => {
      const circular = {};
      circular.self = circular;
      VARS.Options = circular;
      VARS.optionsVersion = 3;
      VARS.language = 'en';

      expect(buildCleanerOptionsSignature(VARS)).toBe('v3|en|0');
      VARS.optionsVersion = 4;
      expect(buildCleanerOptionsSignature(VARS)).toBe('v4|en|0');
    });
  });

  describe('settled post invalidation', () => {
    it('invalidates settled post on attribute-only href change without reading textContent', () => {
      dom.setHTML('<div class="post"><a href="/post/1">Author</a><span>Hello</span></div>');
      const post = dom.document.querySelector('.post');
      const link = post.querySelector('a');
      const cache = new WeakMap();
      const sig = buildCleanerOptionsSignature(VARS);

      recordSettledPost(cache, post, sig);
      expect(isSettledPostUnchanged(cache, post, sig).unchanged).toBe(true);

      let textReads = 0;
      const proto = Object.getPrototypeOf(post);
      const origDesc = Object.getOwnPropertyDescriptor(proto, 'textContent')
        || Object.getOwnPropertyDescriptor(dom.window.Node.prototype, 'textContent');
      Object.defineProperty(post, 'textContent', {
        configurable: true,
        get() {
          textReads++;
          return origDesc.get.call(this);
        }
      });

      link.setAttribute('href', '/post/1?__cft__[0]=sponsored_token');
      const res = isSettledPostUnchanged(cache, post, sig);
      expect(res.unchanged).toBe(false);
      expect(res.snapshot).toBe(null);
      expect(textReads).toBe(0);
    });

    it('invalidates settled post on attribute-only xlink:href change on <use>', () => {
      dom.setHTML('<div class="post"><svg><use xlink:href="#a"></use></svg><span>Text</span></div>');
      const post = dom.document.querySelector('.post');
      const useEl = post.querySelector('use');
      const cache = new WeakMap();
      const sig = buildCleanerOptionsSignature(VARS);

      recordSettledPost(cache, post, sig);
      expect(isSettledPostUnchanged(cache, post, sig).unchanged).toBe(true);

      useEl.setAttribute('xlink:href', '#sponsored-svg');
      expect(isSettledPostUnchanged(cache, post, sig).unchanged).toBe(false);
    });

    it('invalidates settled post on same-length header text swap', () => {
      dom.setHTML('<div class="post"><span>123456789</span></div>');
      const post = dom.document.querySelector('.post');
      const span = post.querySelector('span');
      const cache = new WeakMap();
      const sig = buildCleanerOptionsSignature(VARS);

      recordSettledPost(cache, post, sig);
      expect(isSettledPostUnchanged(cache, post, sig).unchanged).toBe(true);

      span.textContent = 'Sponsored';
      expect(isSettledPostUnchanged(cache, post, sig).unchanged).toBe(false);
    });

    it('reuses explicit snapshot from check when recording so textContent is read once', () => {
      dom.setHTML('<div class="post"><span>Initial</span></div>');
      const post = dom.document.querySelector('.post');
      const span = post.querySelector('span');
      const cache = new WeakMap();
      const sig = buildCleanerOptionsSignature(VARS);

      recordSettledPost(cache, post, sig);
      span.textContent = 'Changed';

      let reads = 0;
      const proto = Object.getPrototypeOf(post);
      const origDesc = Object.getOwnPropertyDescriptor(proto, 'textContent')
        || Object.getOwnPropertyDescriptor(dom.window.Node.prototype, 'textContent');
      Object.defineProperty(post, 'textContent', {
        configurable: true,
        get() {
          reads++;
          return origDesc.get.call(this);
        }
      });

      const res = isSettledPostUnchanged(cache, post, sig);
      expect(res.unchanged).toBe(false);
      expect(res.snapshot).not.toBe(null);
      recordSettledPost(cache, post, sig, 0, res.snapshot);
      expect(reads).toBe(1);
    });

    it('checks 200 settled posts quickly', () => {
      const html = Array.from(
        { length: 200 },
        (_, i) => `<div class="post"><a href="/p/${i}">Author ${i}</a><span>Body text ${i}</span></div>`
      ).join('');
      dom.setHTML(html);
      const posts = dom.document.querySelectorAll('.post');
      const cache = new WeakMap();
      const sig = buildCleanerOptionsSignature(VARS);

      for (let i = 0; i < posts.length; i++) {
        recordSettledPost(cache, posts[i], sig);
      }

      const start = performance.now();
      let hits = 0;
      for (let i = 0; i < posts.length; i++) {
        if (isSettledPostUnchanged(cache, posts[i], sig).unchanged) {
          hits++;
        }
      }
      const elapsed = performance.now() - start;
      expect(hits).toBe(200);
      expect(elapsed).toBeLessThan(200);
    });
  });
});
