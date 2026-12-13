import { describe, it, expect, beforeEach, afterAll } from 'bun:test';
import {
  isSponsored,
  isAdTrackingUrl,
  isSponsored_TrackingUrl,
  nf_isSponsored_Plain,
  nf_isSponsored_xlink,
  resetSponsoredXlinkCache
} from '@/modules/detection/sponsored.js';
import { createInitialState } from '@/state/index.js';
import { createSharedDom } from '../shared/happy-dom.js';

describe('modules/detection/sponsored', () => {
  const dom = createSharedDom();
  let VARS;

  beforeEach(() => {
    dom.reset();
    VARS = createInitialState();
    VARS.isNF = true;
    VARS.dictionarySponsored = ['sponsored', 'được tài trợ', 'gesponsert'];
    resetSponsoredXlinkCache();
  });

  afterAll(() => {
    dom.cleanup();
  });

  describe('nf_isSponsored_Plain', () => {
    it('detects plain sponsored text when span does not contain svg', () => {
      const root = dom.setHTML(`
        <div class="post">
          <div id="header"><span><a role="link"><span> Sponsored </span></a></span></div>
        </div>
      `);
      const post = root.querySelector('.post');
      expect(nf_isSponsored_Plain(post, VARS)).toBe(true);
    });

    it('returns false when text is not in sponsored dictionary', () => {
      const root = dom.setHTML(`
        <div class="post">
          <div id="header"><span><a role="link"><span> Public Post </span></a></span></div>
        </div>
      `);
      const post = root.querySelector('.post');
      expect(nf_isSponsored_Plain(post, VARS)).toBe(false);
    });
  });

  describe('nf_isSponsored_xlink', () => {
    it('detects indirect xlink to sponsored SVG and caches id', () => {
      dom.setHTML(`
        <svg id="svg_indirect_1"><use xlink:href="#target_text_1"></use></svg>
        <svg><text id="target_text_1">Sponsored</text></svg>
        <div class="post"><svg><use xlink:href="#svg_indirect_1"></use></svg></div>
      `);
      const post = dom.document.querySelector('.post');
      expect(nf_isSponsored_xlink(post, VARS, dom.document)).toBe(true);
    });
  });

  describe('isSponsored', () => {
    it('returns true when plain detection matches on News Feed', () => {
      const root = dom.setHTML(`
        <div class="post">
          <div id="header"><span><a role="link"><span>Sponsored</span></a></span></div>
        </div>
      `);
      const post = root.querySelector('.post');
      expect(isSponsored(post, VARS, dom.document)).toBe(true);
    });

    it('detects structural __cft__ parameter length heuristic', () => {
      VARS.isNF = false;
      VARS.isGF = true;

      const longLink = 'https://www.facebook.com/ad/?__cft__[0]=' + 'x'.repeat(350);
      const root = dom.setHTML(`<div class="post"><a href="${longLink}">Ad</a></div>`);
      const post = root.querySelector('.post');

      expect(isSponsored(post, VARS, dom.document)).toBe(true);
    });
  });

  describe('isAdTrackingUrl', () => {
    it('returns false for null or invalid post element', () => {
      expect(isAdTrackingUrl(null, VARS)).toBe(false);
      expect(isAdTrackingUrl({}, VARS)).toBe(false);
    });

    it('returns true when link in News Feed meets length threshold (>= 311 chars)', () => {
      VARS.isNF = true;
      const longLink = 'https://www.facebook.com/ad/?__cft__[0]=' + 'a'.repeat(311);
      const root = dom.setHTML(`<div class="post"><a href="${longLink}">Ad</a></div>`);
      expect(isAdTrackingUrl(root.querySelector('.post'), VARS)).toBe(true);
    });

    it('returns false when link in News Feed is below length threshold (< 311 chars)', () => {
      VARS.isNF = true;
      const shortLink = 'https://www.facebook.com/ad/?__cft__[0]=' + 'a'.repeat(50);
      const root = dom.setHTML(`<div class="post"><a href="${shortLink}">Post</a></div>`);
      expect(isAdTrackingUrl(root.querySelector('.post'), VARS)).toBe(false);
    });

    it('uses lower threshold for Watch Videos feed (>= 299 chars)', () => {
      VARS.isNF = false;
      VARS.isVF = true;
      const mediumLink = 'https://www.facebook.com/watch/?__cft__[0]=' + 'b'.repeat(300);
      const root = dom.setHTML(`<div class="post"><a href="${mediumLink}">Video</a></div>`);
      expect(isAdTrackingUrl(root.querySelector('.post'), VARS)).toBe(true);
    });

    it('uses lower threshold for Search Feed (>= 250 chars)', () => {
      VARS.isNF = false;
      VARS.isSF = true;
      const searchLink = 'https://www.facebook.com/search/?__cft__[0]=' + 'c'.repeat(255);
      const root = dom.setHTML(`<div class="post"><a href="${searchLink}">Result</a></div>`);
      expect(isAdTrackingUrl(root.querySelector('.post'), VARS)).toBe(true);
    });

    it('returns false when link count is 10 or greater (reshared / embedded post guard)', () => {
      VARS.isNF = true;
      const longLink = 'https://www.facebook.com/ad/?__cft__[0]=' + 'a'.repeat(350);
      const links = Array.from({ length: 10 }, () => `<a href="${longLink}">Ad</a>`).join('');
      const root = dom.setHTML(`<div class="post">${links}</div>`);
      expect(isAdTrackingUrl(root.querySelector('.post'), VARS)).toBe(false);
    });

    it('exports isSponsored_TrackingUrl as an exact alias', () => {
      expect(isSponsored_TrackingUrl).toBe(isAdTrackingUrl);
    });
  });
});
