import { describe, it, expect, beforeEach, afterAll } from 'bun:test';
import {
  isTheHouseDirty,
  mp_isTheHouseDirty,
  sf_isTheHouseDirty,
  vf_isTheHouseDirty,
  pp_isTheHouseDirty,
  stampContainerClean,
  resetDirtyCheckerCache
} from '@/modules/dirty-checker/index.js';
import { createInitialState } from '@/state/index.js';
import { mainColumnAtt, postAtt } from '@/constants/index.js';
import { createSharedDom } from '../shared/happy-dom.js';

describe('modules/dirty-checker', () => {
  const dom = createSharedDom();
  let VARS;

  beforeEach(() => {
    dom.reset();
    resetDirtyCheckerCache();
    VARS = createInitialState();
  });

  afterAll(() => {
    dom.cleanup();
  });

  describe('isTheHouseDirty', () => {
    it('detects unflagged mainColumn and sets first item in return array', () => {
      dom.setHTML('<div role="navigation"></div><div role="main"><div>content</div></div>');
      const mainCol = dom.document.querySelector('div[role="main"]');

      const [resCol, resDlg] = isTheHouseDirty(VARS, dom.document);
      expect(resCol).toBe(mainCol);
      expect(resDlg).toBe(null);
      expect(VARS.noChangeCounter).toBe(1);
    });

    it('detects size change when mainColumn innerHTML length differs significantly', () => {
      dom.setHTML(`<div role="navigation"></div><div role="main" ${mainColumnAtt}="100">${'a'.repeat(200)}</div>`);
      const mainCol = dom.document.querySelector('div[role="main"]');

      const [resCol] = isTheHouseDirty(VARS, dom.document);
      expect(resCol).toBe(mainCol);
    });

    it('returns [null, null] when no change and elements are already tagged', () => {
      dom.setHTML(`<div role="navigation"></div><div role="main" ${mainColumnAtt}="100">${'a'.repeat(100)}</div>`);

      const [resCol, resDlg] = isTheHouseDirty(VARS, dom.document);
      expect(resCol).toBe(null);
      expect(resDlg).toBe(null);
    });

    it('skips innerHTML serialization on quiet ticks and catches same-tick synchronous mutations', () => {
      dom.setHTML('<div role="navigation"></div><div role="main"><div>initial</div></div>');
      const mainCol = dom.document.querySelector('div[role="main"]');

      const [firstCol] = isTheHouseDirty(VARS, dom.document);
      expect(firstCol).toBe(mainCol);
      stampContainerClean(mainCol);

      let innerHtmlReads = 0;
      const origDesc = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(mainCol), 'innerHTML')
        || Object.getOwnPropertyDescriptor(dom.window.Element.prototype, 'innerHTML');
      Object.defineProperty(mainCol, 'innerHTML', {
        configurable: true,
        get() {
          innerHtmlReads++;
          return origDesc.get.call(this);
        }
      });

      const [quietCol] = isTheHouseDirty(VARS, dom.document);
      expect(quietCol).toBe(null);
      expect(innerHtmlReads).toBe(0);

      const newNode = dom.document.createElement('div');
      newNode.textContent = 'a'.repeat(50);
      mainCol.appendChild(newNode);

      const [dirtyCol] = isTheHouseDirty(VARS, dom.document);
      expect(dirtyCol).toBe(mainCol);
      expect(innerHtmlReads).toBe(0);
    });

    it('detects attribute-only href changes on a clean container', () => {
      dom.setHTML('<div role="navigation"></div><div role="main"><a href="/post/1">Link</a></div>');
      const mainCol = dom.document.querySelector('div[role="main"]');
      const link = mainCol.querySelector('a');

      const [firstCol] = isTheHouseDirty(VARS, dom.document);
      expect(firstCol).toBe(mainCol);
      stampContainerClean(mainCol);

      const [quietCol] = isTheHouseDirty(VARS, dom.document);
      expect(quietCol).toBe(null);

      link.setAttribute('href', '/post/1?__cft__[0]=abc');

      const [dirtyCol] = isTheHouseDirty(VARS, dom.document);
      expect(dirtyCol).toBe(mainCol);
    });

    it('ignores non-detection attribute mutations such as style, role, id, and self markers', () => {
      dom.setHTML('<div role="navigation"></div><div role="main"><div class="post">Post</div></div>');
      const mainCol = dom.document.querySelector('div[role="main"]');
      const post = mainCol.querySelector('.post');

      isTheHouseDirty(VARS, dom.document);
      stampContainerClean(mainCol);

      post.setAttribute('style', 'opacity: 0.5');
      post.setAttribute('role', 'article');
      post.setAttribute('id', 'p1');
      post.setAttribute(postAtt, 'Sponsored');
      mainCol.setAttribute(mainColumnAtt, 'clean');

      const [quietCol] = isTheHouseDirty(VARS, dom.document);
      expect(quietCol).toBe(null);
    });

    it('disconnects live observers on resetDirtyCheckerCache and when containers detach', () => {
      let disconnectCount = 0;
      const OrigMO = dom.window.MutationObserver;
      dom.window.MutationObserver = class TrackingMO extends OrigMO {
        disconnect() {
          disconnectCount++;
          return super.disconnect();
        }
      };

      try {
        dom.setHTML('<div role="navigation"></div><div role="main"><div>one</div></div>');
        const mainCol1 = dom.document.querySelector('div[role="main"]');
        isTheHouseDirty(VARS, dom.document);

        mainCol1.remove();
        const mainCol2 = dom.document.createElement('div');
        mainCol2.setAttribute('role', 'main');
        dom.document.body.appendChild(mainCol2);
        isTheHouseDirty(VARS, dom.document);
        expect(disconnectCount).toBe(1);

        resetDirtyCheckerCache();
        expect(disconnectCount).toBe(2);
      } finally {
        dom.window.MutationObserver = OrigMO;
      }
    });
  });

  describe('mp_isTheHouseDirty', () => {
    it('returns mainColumn when found and unflagged in marketplace feed', () => {
      dom.setHTML('<div role="navigation"></div><div role="main">items</div>');
      const mainCol = dom.document.querySelector('div[role="main"]');

      const res = mp_isTheHouseDirty(VARS, dom.document);
      expect(res).toBe(mainCol);
    });
  });

  describe('sf_isTheHouseDirty', () => {
    it('returns mainColumn for search feed when changed', () => {
      dom.setHTML('<div role="region"></div><div role="main">search results</div>');
      const mainCol = dom.document.querySelector('div[role="main"]');

      const res = sf_isTheHouseDirty(VARS, dom.document);
      expect(res).toBe(mainCol);
    });
  });

  describe('vf_isTheHouseDirty', () => {
    it('checks video feed mainColumn and dialog', () => {
      dom.setHTML(`
        <div role="navigation"></div>
        <div role="main">
          <div role="main">
            <div><div><div><div><div id="vf-stream">videos</div></div></div></div></div>
          </div>
        </div>
      `);
      const mainCol = dom.document.getElementById('vf-stream');

      const [resCol, resDlg] = vf_isTheHouseDirty(VARS, dom.document);
      expect(resCol).toBe(mainCol);
      expect(resDlg).toBe(null);
    });
  });

  describe('pp_isTheHouseDirty', () => {
    it('checks profile page feed mainColumn and dialog', () => {
      dom.setHTML('<div role="main">profile posts</div>');
      const mainCol = dom.document.querySelector('div[role="main"]');

      const [resCol, resDlg] = pp_isTheHouseDirty(VARS, dom.document);
      expect(resCol).toBe(mainCol);
      expect(resDlg).toBe(null);
    });
  });
});
