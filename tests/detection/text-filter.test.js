import { describe, it, expect, beforeEach, afterAll, spyOn } from 'bun:test';
import {
  getPostBlocks,
  isGloballyBlockedText,
  nf_isBlockedText,
  mp_getBlockedPrices,
  mp_doBlockingByBlockedText
} from '@/modules/detection/text-filter.js';
import { createInitialState } from '@/state/index.js';
import { createSharedDom } from '../shared/happy-dom.js';

describe('modules/detection/text-filter', () => {
  const dom = createSharedDom();
  let VARS;

  beforeEach(() => {
    dom.reset();
    VARS = createInitialState();
  });

  afterAll(() => {
    dom.cleanup();
  });

  describe('isGloballyBlockedText', () => {
    it('returns empty string if GLOBAL_BLOCKED_ENABLED is false', () => {
      VARS.Options.GLOBAL_BLOCKED_ENABLED = false;
      VARS.Filters.GLOBAL_BLOCKED_TEXT_LC = ['crypto'];
      expect(isGloballyBlockedText('crypto scam', VARS)).toBe('');
    });

    it('matches plain keywords when enabled', () => {
      VARS.Options.GLOBAL_BLOCKED_ENABLED = true;
      VARS.Options.GLOBAL_BLOCKED_RE = false;
      VARS.Filters.GLOBAL_BLOCKED_TEXT_LC = ['crypto', 'nft'];

      expect(isGloballyBlockedText('latest crypto news', VARS)).toBe('crypto');
      expect(isGloballyBlockedText('regular post', VARS)).toBe('');
    });

    it('matches regex expressions when GLOBAL_BLOCKED_RE is true', () => {
      VARS.Options.GLOBAL_BLOCKED_ENABLED = true;
      VARS.Options.GLOBAL_BLOCKED_RE = true;
      VARS.Filters.GLOBAL_BLOCKED_TEXT_LC = ['\\b(sale|discount)\\b'];

      expect(isGloballyBlockedText('huge discount today', VARS)).toBe('\\b(sale|discount)\\b');
    });
  });

  describe('getPostBlocks and nf_isBlockedText', () => {
    function build8LevelPostHTML(bodyText) {
      return `
        <div class="post">
          <div aria-posinset="1">
            <div><div><div><div><div><div><div>
              <div><div><span>Header</span></div></div>
              <div><div><span>${bodyText}</span></div></div>
            </div></div></div></div></div></div></div>
          </div>
        </div>
      `;
    }

    it('resolves 8-level blocks in a single querySelectorAll call', () => {
      const root = dom.setHTML(build8LevelPostHTML('Normal post'));
      const post = root.querySelector('.post');
      const qsaSpy = spyOn(post, 'querySelectorAll');

      try {
        const blocks = getPostBlocks(post);
        expect(blocks.length).toBe(2);
        expect(qsaSpy).toHaveBeenCalledTimes(1);
      } finally {
        qsaSpy.mockRestore();
      }
    });

    it('falls back to 9-level blocks when 8-level query returns <= 1 block', () => {
      const root = dom.setHTML(`
        <div class="post">
          <div aria-posinset="1">
            <div><div><div><div><div><div><div><div>
              <div><div><span>Block A</span></div></div>
              <div><div><span>Block B</span></div></div>
            </div></div></div></div></div></div></div></div>
          </div>
        </div>
      `);
      const post = root.querySelector('.post');
      expect(getPostBlocks(post).length).toBe(2);
    });

    it('short-circuits without querying DOM when enabled filter lists are empty', () => {
      VARS.Options.NF_BLOCKED_ENABLED = true;
      VARS.Filters.NF_BLOCKED_TEXT_LC = [];
      const root = dom.setHTML(build8LevelPostHTML('Crypto giveaway'));
      const post = root.querySelector('.post');
      const qsaSpy = spyOn(post, 'querySelectorAll');

      try {
        expect(nf_isBlockedText(post, VARS, dom.document)).toBe('');
        expect(qsaSpy).not.toHaveBeenCalled();
      } finally {
        qsaSpy.mockRestore();
      }
    });

    it('matches feed blocked text without duplicate 8-level block queries', () => {
      VARS.Options.NF_BLOCKED_ENABLED = true;
      VARS.Options.NF_BLOCKED_RE = false;
      VARS.Filters.NF_BLOCKED_TEXT_LC = ['giveaway'];
      const root = dom.setHTML(build8LevelPostHTML('Huge Giveaway Today'));
      const post = root.querySelector('.post');
      const qsaSpy = spyOn(post, 'querySelectorAll');

      try {
        expect(nf_isBlockedText(post, VARS, dom.document)).toBe('giveaway');
        expect(qsaSpy).toHaveBeenCalledTimes(1);
      } finally {
        qsaSpy.mockRestore();
      }
    });
  });

  describe('mp_getBlockedPrices', () => {
    it('returns matched price string from marketplace price block', () => {
      VARS.Filters.MP_BLOCKED_TEXT = ['$0', 'free'];
      VARS.Filters.MP_BLOCKED_TEXT_LC = ['$0', 'free'];

      const root = dom.setHTML('<div class="price-box"><span>Free</span></div>');
      const matched = mp_getBlockedPrices(root.querySelector('.price-box'), VARS, dom.document);
      expect(matched).toBe('free');
    });
  });

  describe('mp_doBlockingByBlockedText', () => {
    it('reuses scanned block tokens across price, description, and global checks', () => {
      VARS.Options.GLOBAL_BLOCKED_ENABLED = true;
      VARS.Filters.GLOBAL_BLOCKED_TEXT_LC = ['scam'];
      VARS.Filters.MP_BLOCKED_TEXT = ['$0'];
      VARS.Filters.MP_BLOCKED_TEXT_LC = ['$0'];
      VARS.Filters.MP_BLOCKED_TEXT_DESCRIPTION = ['broken'];
      VARS.Filters.MP_BLOCKED_TEXT_DESCRIPTION_LC = ['broken'];

      dom.setHTML(`
        <div style="width:200px">
          <div><span><div><div>
            <a href="/marketplace/item/123">
              <div>
                <div><img alt="Item" /></div>
                <div>
                  <div><span>$50</span></div>
                  <div><span>Totally a scam deal</span></div>
                </div>
              </div>
            </a>
          </div></div></span></div>
        </div>
      `);

      const hidden = [];
      const twSpy = spyOn(dom.document, 'createTreeWalker');
      try {
        mp_doBlockingByBlockedText(VARS, (box, reason) => hidden.push({ box, reason }), dom.document);
        expect(hidden.length).toBe(1);
        expect(hidden[0].reason).toBe('scam');
        expect(twSpy).toHaveBeenCalledTimes(2);
      } finally {
        twSpy.mockRestore();
      }
    });
  });
});
