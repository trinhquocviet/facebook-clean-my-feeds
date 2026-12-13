import { describe, it, expect, beforeEach, afterAll } from 'bun:test';
import {
  swatTheMosquitos,
  nf_hideNumberOfShares,
  nf_cleanTheConsoleTable
} from '@/modules/detection/scrubbers.js';
import { postAtt } from '@/constants/index.js';
import { createSharedDom } from '../shared/happy-dom.js';

describe('modules/detection/scrubbers', () => {
  const dom = createSharedDom();

  beforeEach(() => {
    dom.reset();
  });

  afterAll(() => {
    dom.cleanup();
  });

  describe('swatTheMosquitos', () => {
    it('batches all getComputedStyle reads before click and setAttribute writes', () => {
      const root = dom.setHTML(`
        <div class="post">
          <div class="wrap">
            <a id="a1"></a>
            <div role="button" aria-label="Play GIF" id="b1"><i></i></div>
          </div>
          <div class="wrap">
            <a id="a2"></a>
            <div role="button" aria-label="Play GIF" id="b2"><i></i></div>
          </div>
        </div>
      `);
      const post = root.querySelector('.post');
      const b1 = root.querySelector('#b1');
      const b2 = root.querySelector('#b2');
      const ops = [];

      b1.click = () => ops.push('write:click:b1');
      b2.click = () => ops.push('write:click:b2');
      const fakeWin = {
        getComputedStyle: (el) => {
          ops.push(`read:${el.id}`);
          return { opacity: '0' };
        }
      };

      swatTheMosquitos(post, fakeWin);

      expect(ops).toEqual(['read:a1', 'read:a2', 'write:click:b1', 'write:click:b2']);
      expect(b1.getAttribute(postAtt)).toBe('1');
      expect(b2.getAttribute(postAtt)).toBe('1');
    });
  });

  describe('nf_hideNumberOfShares', () => {
    it('stamps share spans once and excludes already-stamped spans on subsequent passes', () => {
      const root = dom.setHTML(`
        <div class="post">
          <div data-visualcompletion="ignore-dynamic">
            <div><div><div>
              <div class="x">
                <div><div><div><span><div><span dir="auto" id="share-cnt">12 shares</span></div></span></div></div></div>
              </div>
            </div></div></div>
          </div>
        </div>
      `);
      const post = root.querySelector('.post');
      const shareSpan = root.querySelector('#share-cnt');
      const VARS = {
        cssHideNumberOfShares: 'data-hide-shares',
        showAtt: 'data-show',
        Options: { VERBOSITY_DEBUG: false }
      };

      let setAttrCount = 0;
      const origSetAttr = shareSpan.setAttribute.bind(shareSpan);
      shareSpan.setAttribute = (k, v) => {
        setAttrCount++;
        return origSetAttr(k, v);
      };

      nf_hideNumberOfShares(post, VARS);
      const countAfterFirst = setAttrCount;
      expect(shareSpan.getAttribute(postAtt)).toBe('Shares');
      expect(countAfterFirst).toBe(2);

      nf_hideNumberOfShares(post, VARS);
      expect(setAttrCount).toBe(countAfterFirst);
    });
  });

  describe('nf_cleanTheConsoleTable', () => {
    it('hides non-empty Sponsored sidebar items and preserves birthdays in Suggestions', () => {
      dom.setHTML(`
        <div role="complementary">
          <div><div><div><div><div>
            <span id="ad-box"><div>Ad</div></span>
            <div id="bday-box"><a href="/events/birthdays/">Birthdays</a></div>
          </div></div></div></div></div>
        </div>
      `);
      const hidden = [];
      const KeyWords = { SPONSORED: 'Sponsored', NF_SUGGESTIONS: 'Suggestions' };

      nf_cleanTheConsoleTable('Sponsored', KeyWords, (el, r) => hidden.push({ id: el.id, r }), dom.document);
      nf_cleanTheConsoleTable('Suggestions', KeyWords, (el, r) => hidden.push({ id: el.id, r }), dom.document);

      expect(hidden).toEqual([{ id: 'ad-box', r: 'Sponsored' }]);
    });
  });
});
