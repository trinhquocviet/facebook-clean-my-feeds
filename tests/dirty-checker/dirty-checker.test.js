import { describe, it, expect, beforeEach, afterAll } from 'bun:test';
import {
  isTheHouseDirty,
  mp_isTheHouseDirty,
  sf_isTheHouseDirty,
  vf_isTheHouseDirty,
  pp_isTheHouseDirty
} from '@/modules/dirty-checker/index.js';
import { createInitialState } from '@/state/index.js';
import { mainColumnAtt } from '@/constants/index.js';
import { createSharedDom } from '../shared/happy-dom.js';

describe('modules/dirty-checker', () => {
  const dom = createSharedDom();
  let VARS;

  beforeEach(() => {
    dom.reset();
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
