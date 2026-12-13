import { describe, it, expect, beforeEach, afterAll } from 'bun:test';
import { addCSS, addExtraCSS } from '@/modules/style-injector/index.js';
import { createInitialState } from '@/state/index.js';
import { masterKeyWords } from '@/i18n/index.js';
import { createSharedDom } from '../shared/happy-dom.js';

describe('modules/style-injector', () => {
  const dom = createSharedDom();
  let VARS;

  beforeEach(() => {
    dom.reset();
    VARS = createInitialState();
  });

  afterAll(() => {
    dom.cleanup();
  });

  it('addCSS generates random attributes and injects stylesheet', () => {
    addCSS(VARS, dom.document);

    expect(VARS.cssID).toBeDefined();
    expect(VARS.cssID.length).toBeGreaterThan(0);
    expect(VARS.hideAtt).toBeDefined();
    expect(VARS.hideWithNoCaptionAtt).toBeDefined();
    expect(VARS.cssHideEl).toBeDefined();
    expect(VARS.cssHideNumberOfShares).toBeDefined();
    expect(VARS.showAtt).toBeDefined();

    const styleEl = dom.document.getElementById(VARS.cssID);
    expect(styleEl).not.toBeNull();
    expect(styleEl.getAttribute('type')).toBe('text/css');
    expect(styleEl.textContent.length).toBeGreaterThan(0);
  });

  it('addCSS resets stylesheet on subsequent calls if already created', () => {
    addCSS(VARS, dom.document);
    const firstCSSID = VARS.cssID;

    addCSS(VARS, dom.document);
    expect(VARS.cssID).toBe(firstCSSID);
  });

  it('addExtraCSS configures data attributes on toggle button and dialog', () => {
    dom.setHTML('<div class="fb-cmf-toggle"></div><div id="fbcmf"></div>');
    addCSS(VARS, dom.document);
    VARS.Options = {
      CMF_BTN_OPTION: '1',
      CMF_DIALOG_OPTION: '1'
    };

    addExtraCSS(VARS, masterKeyWords, dom.document);

    expect(dom.document.querySelector('.fb-cmf-toggle').getAttribute('data-cmf-pos')).toBe('top-right');
    expect(dom.document.getElementById('fbcmf').getAttribute('data-cmf-dlg')).toBe('right');
  });

  it('addExtraCSS updates documentElement and injects banner CSS without [role="banner"] in DOM', () => {
    dom.setHTML('<div class="fb-cmf-toggle"></div>');
    addCSS(VARS, dom.document);
    VARS.Options = {
      CMF_BTN_OPTION: '1',
      CMF_DIALOG_OPTION: '0'
    };

    addExtraCSS(VARS, masterKeyWords, dom.document);

    const styleEl = dom.document.getElementById(VARS.cssID);
    expect(dom.document.documentElement.getAttribute('data-cmf-pos')).toBe('top-right');
    expect(styleEl.textContent).toContain('margin-right: 42px');

    const lenBefore = styleEl.textContent.length;
    addExtraCSS(VARS, masterKeyWords, dom.document);
    expect(styleEl.textContent.length).toBe(lenBefore);
  });
});
