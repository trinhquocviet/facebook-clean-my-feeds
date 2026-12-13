import { describe, it, expect, beforeEach, afterAll, spyOn } from 'bun:test';
import {
  isSponsored,
  isAdTrackingUrl,
  nf_isSponsored_Plain,
  nf_isSponsored_xlink,
  nf_isSponsored_ShadowRoot1,
  nf_isSponsored_ShadowRoot2,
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

    it('throttles repeated document svg[id] scans when svg count is unchanged and re-scans on new svg', () => {
      dom.setHTML('<div class="post1"></div><div class="post2"></div>');
      const post1 = dom.document.querySelector('.post1');
      const post2 = dom.document.querySelector('.post2');
      const qsaSpy = spyOn(dom.document, 'querySelectorAll');

      try {
        expect(nf_isSponsored_xlink(post1, VARS, dom.document)).toBe(false);
        expect(nf_isSponsored_xlink(post2, VARS, dom.document)).toBe(false);
        expect(qsaSpy).toHaveBeenCalledTimes(1);

        const svg = dom.document.createElement('svg');
        svg.id = 'svg_late';
        dom.document.body.appendChild(svg);
        expect(nf_isSponsored_xlink(post2, VARS, dom.document)).toBe(false);
        expect(qsaSpy).toHaveBeenCalledTimes(2);
      } finally {
        qsaSpy.mockRestore();
      }
    });

    it('does not poison miss cache when dictionarySponsored is initially empty', () => {
      dom.setHTML(`
        <svg id="svg_delayed"><use xlink:href="#txt_delayed"></use></svg>
        <svg><text id="txt_delayed">Sponsored</text></svg>
        <div class="post"><svg><use xlink:href="#svg_delayed"></use></svg></div>
      `);
      const post = dom.document.querySelector('.post');
      const emptyVars = { ...VARS, dictionarySponsored: [] };

      expect(nf_isSponsored_xlink(post, emptyVars, dom.document)).toBe(false);
      expect(nf_isSponsored_xlink(post, VARS, dom.document)).toBe(true);
    });
  });

  describe('nf_isSponsored_ShadowRoot1 & ShadowRoot2', () => {
    it('detects colon-prefixed canvas aria-labelledby sponsored label via getElementById', () => {
      dom.setHTML(`
        <span id=":r1a:">Sponsored</span>
        <div class="post"><a><span><span aria-labelledby=":r1a:"><canvas></canvas></span></span></a></div>
      `);
      const post = dom.document.querySelector('.post');
      expect(nf_isSponsored_ShadowRoot1(post, VARS, dom.document)).toBe(true);
    });

    it('detects svg use href/xlink:href sponsored label without throwing on namespace selectors', () => {
      dom.setHTML(`
        <svg><text id="sr2_lbl">Sponsored</text></svg>
        <div class="post"><a><span><span aria-labelledby="x"><svg><use href="#sr2_lbl"></use></svg></span></span></a></div>
      `);
      const post = dom.document.querySelector('.post');
      expect(nf_isSponsored_ShadowRoot2(post, VARS, dom.document)).toBe(true);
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

    it('fast-exits without running multi-tier querySelectorAll when no __cft__ link exists', () => {
      VARS.isNF = true;
      const root = dom.setHTML('<div class="post"><a href="https://www.facebook.com/friend">Friend</a></div>');
      const post = root.querySelector('.post');
      const qsaSpy = spyOn(post, 'querySelectorAll');

      try {
        expect(isAdTrackingUrl(post, VARS)).toBe(false);
        expect(qsaSpy).not.toHaveBeenCalled();
      } finally {
        qsaSpy.mockRestore();
      }
    });

    it('runs plain detection before document-wide xlink SVG scan', () => {
      const root = dom.setHTML(`
        <div class="post">
          <div id="header"><span><a role="link"><span>Sponsored</span></a></span></div>
        </div>
      `);
      const post = root.querySelector('.post');
      const docQsaSpy = spyOn(dom.document, 'querySelectorAll');

      try {
        expect(isSponsored(post, VARS, dom.document)).toBe(true);
        expect(docQsaSpy).not.toHaveBeenCalled();
      } finally {
        docQsaSpy.mockRestore();
      }
    });

    it('re-validates cached xlink id if SVG disappears from DOM during SPA navigation', () => {
      dom.setHTML(`
        <svg id="svg-old"><use xlink:href="#txt-old"></use></svg>
        <svg><text id="txt-old">Sponsored</text></svg>
        <div class="post"><svg><use xlink:href="#svg-old"></use></svg></div>
      `);
      expect(isSponsored(dom.document.querySelector('.post'), VARS, dom.document)).toBe(true);

      dom.setHTML(`
        <svg id="svg-new"><use xlink:href="#txt-new"></use></svg>
        <svg><text id="txt-new">Sponsored</text></svg>
        <div class="post"><svg><use xlink:href="#svg-new"></use></svg></div>
      `);
      expect(isSponsored(dom.document.querySelector('.post'), VARS, dom.document)).toBe(true);
    });

    it('refreshes sponsored dictionary Set on same-length in-place mutation', () => {
      const root = dom.setHTML(`
        <div class="post">
          <div id="header"><span><a role="link"><span>Promoted</span></a></span></div>
        </div>
      `);
      const post = root.querySelector('.post');
      VARS.dictionarySponsored = ['sponsored'];
      expect(isSponsored(post, VARS, dom.document)).toBe(false);

      VARS.dictionarySponsored[0] = 'promoted';
      expect(isSponsored(post, VARS, dom.document)).toBe(true);
    });

    it('defaults to News Feed rules when VARS is omitted in isAdTrackingUrl', () => {
      const longLink = 'https://www.facebook.com/ad/?__cft__[0]=' + 'a'.repeat(311);
      const root = dom.setHTML(`<div class="post"><a href="${longLink}">Ad</a></div>`);
      expect(isAdTrackingUrl(root.querySelector('.post'))).toBe(true);
    });
  });
});
