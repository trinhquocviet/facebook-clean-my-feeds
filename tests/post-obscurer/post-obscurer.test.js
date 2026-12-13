import { describe, test, expect, beforeEach, afterEach, afterAll } from 'bun:test';
import {
  createPostObscurer,
  buildDetailsCaption,
  buildMiniCaption,
  isPostAlreadyObscured,
  toggleHiddenElements,
} from '@/modules/post-obscurer/index.js';
import { postAtt, postAttCPID, postAttTab } from '@/constants/index.js';
import { createInitialState } from '@/state/index.js';
import { createSharedDom, installGlobalDom } from '../shared/happy-dom.js';

describe('modules/post-obscurer', () => {
  const dom = createSharedDom();
  let restoreGlobals;
  let VARS;
  let KeyWords;
  let postObscurer;

  beforeEach(() => {
    dom.reset();
    restoreGlobals = installGlobalDom(dom);

    VARS = createInitialState();
    VARS.hideAtt = 'cmf-hide-123';
    VARS.showAtt = 'cmf-show-123';
    VARS.cssHideEl = 'cmf-css-hide';
    VARS.cssHideNumberOfShares = 'cmf-shares-hide';
    VARS.Options.VERBOSITY_LEVEL = '1';
    VARS.Options.VERBOSITY_DEBUG = false;

    KeyWords = {
      VERBOSITY_MESSAGE: ['Hide', 'Hidden - ', 'Show', 'Consecutives']
    };

    postObscurer = createPostObscurer(VARS, () => KeyWords);
  });

  afterEach(() => {
    restoreGlobals?.();
  });

  afterAll(() => {
    dom.cleanup();
  });

  describe('caption-builder submodule', () => {
    test('buildDetailsCaption creates details/summary element, moves post inside, and attaches reason', () => {
      const parent = dom.document.createElement('div');
      const post = dom.document.createElement('div');
      post.classList.add('user-post-class');
      parent.appendChild(post);
      dom.document.body.appendChild(parent);

      const ctx = { VARS, getKeyWords: () => KeyWords };
      buildDetailsCaption(post, 'SPONSORED', 'marker-test', ctx);

      const details = parent.querySelector('details');
      expect(details).not.toBeNull();
      expect(details.getAttribute(postAtt)).toBe('marker-test');
      expect(details.classList.contains('user-post-class')).toBe(true);

      const summary = details.querySelector('summary');
      expect(summary).not.toBeNull();
      expect(summary.childNodes[0].textContent).toBe('Hidden - SPONSORED');
      expect(details.contains(post)).toBe(true);
    });

    test('buildDetailsCaption handles debug mode', () => {
      VARS.Options.VERBOSITY_DEBUG = true;
      const parent = dom.document.createElement('div');
      const post = dom.document.createElement('div');
      parent.appendChild(post);
      dom.document.body.appendChild(parent);

      const ctx = { VARS, getKeyWords: () => KeyWords };
      buildDetailsCaption(post, 'DEBUG_REASON', '', ctx);

      const details = parent.querySelector('details');
      expect(details.getAttribute('open')).toBe('');
      expect(post.getAttribute(VARS.showAtt)).toBe('');
    });

    test('buildMiniCaption inserts h6 element with reason and postAttTab', () => {
      const post = dom.document.createElement('div');
      const inner = dom.document.createElement('span');
      post.appendChild(inner);

      buildMiniCaption(post, 'Suggested', { VARS });

      expect(post.getAttribute(VARS.hideAtt)).toBe('');
      expect(post.firstElementChild.tagName).toBe('H6');
      expect(post.firstElementChild.getAttribute(postAttTab)).toBe('0');
      expect(post.firstElementChild.textContent).toBe('Suggested');
    });

    test('isPostAlreadyObscured detects direct attribute, parent details, and child details', () => {
      const post1 = dom.document.createElement('div');
      post1.setAttribute(postAtt, '1');
      expect(isPostAlreadyObscured(post1)).toBe(true);

      const details = dom.document.createElement('details');
      details.setAttribute(postAtt, 'marker');
      const post2 = dom.document.createElement('div');
      details.appendChild(post2);
      expect(isPostAlreadyObscured(post2)).toBe(true);

      const post3 = dom.document.createElement('div');
      expect(isPostAlreadyObscured(post3)).toBe(false);
      expect(isPostAlreadyObscured(null)).toBe(false);
    });
  });

  describe('visibility-toggle submodule', () => {
    test('toggleHiddenElements performs single-pass batch show/hide', () => {
      const el1 = dom.document.createElement('div');
      el1.setAttribute(VARS.hideAtt, '');
      dom.document.body.appendChild(el1);

      const el2 = dom.document.createElement('div');
      el2.setAttribute(VARS.cssHideEl, '');
      dom.document.body.appendChild(el2);

      toggleHiddenElements({ VARS });
      expect(el1.getAttribute(VARS.showAtt)).toBe(null);

      VARS.Options.VERBOSITY_DEBUG = true;
      toggleHiddenElements({ VARS });
      expect(el1.getAttribute(VARS.showAtt)).toBe('');
      expect(el2.getAttribute(VARS.showAtt)).toBe('');
    });
  });

  describe('hideFeature', () => {
    test('adds caption when VERBOSITY_LEVEL is not 0', () => {
      VARS.Options.VERBOSITY_LEVEL = '1';
      const parent = dom.document.createElement('div');
      const feature = dom.document.createElement('div');
      parent.appendChild(feature);

      postObscurer.hideFeature(feature, 'Stories', 'custom-marker');

      expect(feature.getAttribute(postAtt)).toBe('Stories');
      expect(parent.children[0].tagName).toBe('DETAILS');
    });

    test('sets hide attribute directly when VERBOSITY_LEVEL is 0', () => {
      VARS.Options.VERBOSITY_LEVEL = '0';
      const feature = dom.document.createElement('div');

      postObscurer.hideFeature(feature, 'Stories');

      expect(feature.getAttribute(postAtt)).toBe('Stories');
      expect(feature.getAttribute(VARS.hideAtt)).toBe('');
    });
  });

  describe('hideSingleElement (shared core)', () => {
    test('wraps post in details when verbosity is active', () => {
      VARS.Options.VERBOSITY_LEVEL = '1';
      const parent = dom.document.createElement('div');
      const post = dom.document.createElement('div');
      parent.appendChild(post);

      postObscurer.hideSingleElement(post, 'Block Reason', 'custom-tag', true);

      expect(post.getAttribute(postAtt)).toBe('Block Reason');
      expect(parent.children[0].tagName).toBe('DETAILS');
      expect(parent.children[0].getAttribute(postAtt)).toBe('custom-tag');
    });

    test('respects revealInDebug flag when verbosity is 0', () => {
      VARS.Options.VERBOSITY_LEVEL = '0';
      VARS.Options.VERBOSITY_DEBUG = true;

      const post1 = dom.document.createElement('div');
      postObscurer.hideSingleElement(post1, 'Reason 1', '', true);
      expect(post1.getAttribute(VARS.hideAtt)).toBe('');
      expect(post1.getAttribute(VARS.showAtt)).toBe('');

      const post2 = dom.document.createElement('div');
      postObscurer.hideSingleElement(post2, 'Reason 2', '', false);
      expect(post2.getAttribute(VARS.hideAtt)).toBe('');
      expect(post2.getAttribute(VARS.showAtt)).toBe(null);
    });
  });

  describe('vf_hidePost and nf_hidePost', () => {
    test('vf_hidePost sets postAtt and wraps in details with empty default marker', () => {
      const parent = dom.document.createElement('div');
      const post = dom.document.createElement('div');
      parent.appendChild(post);

      postObscurer.vf_hidePost(post, 'Video Ad');

      expect(post.getAttribute(postAtt)).toBe('Video Ad');
      expect(parent.children[0].tagName).toBe('DETAILS');
      expect(parent.children[0].getAttribute(postAtt)).toBe('');
    });

    test('nf_hidePost sets postAtt and wraps in details with ~ default marker', () => {
      const parent = dom.document.createElement('div');
      const post = dom.document.createElement('div');
      parent.appendChild(post);

      postObscurer.nf_hidePost(post, 'Sponsored');

      expect(post.getAttribute(postAtt)).toBe('Sponsored');
      expect(parent.children[0].tagName).toBe('DETAILS');
      expect(parent.children[0].getAttribute(postAtt)).toBe('~');
    });
  });

  describe('hideBlock', () => {
    test('sets cssHideEl on block and postAtt on link', () => {
      const block = dom.document.createElement('div');
      const link = dom.document.createElement('a');

      postObscurer.hideBlock(block, link, 'Marketplace Ad');

      expect(block.getAttribute(VARS.cssHideEl)).toBe('');
      expect(link.getAttribute(postAtt)).toBe('Marketplace Ad');
    });
  });

  describe('gf_hidePost and consecutive grouping', () => {
    test('handles single post hide in level 1', () => {
      VARS.Options.VERBOSITY_LEVEL = '1';
      const container = dom.document.createElement('div');
      const innerPost = dom.document.createElement('div');
      container.appendChild(innerPost);

      postObscurer.gf_hidePost(container, 'Group Post');

      expect(container.getAttribute(postAtt)).toBe('Group Post');
      expect(container.children[0].tagName).toBe('DETAILS');
    });

    test('handles consecutive post grouping in level 2', () => {
      VARS.Options.VERBOSITY_LEVEL = '2';

      VARS.echoCount = 1;
      const container1 = dom.document.createElement('div');
      const inner1 = dom.document.createElement('div');
      container1.appendChild(inner1);
      dom.document.body.appendChild(container1);
      postObscurer.gf_hidePost(container1, 'Post 1');

      expect(VARS.echoCPID.length).toBeGreaterThan(0);
      expect(VARS.echoEl).toBe(inner1);
      expect(inner1.getAttribute(postAttCPID)).toBe(VARS.echoCPID);

      VARS.echoCount = 2;
      const container2 = dom.document.createElement('div');
      const inner2 = dom.document.createElement('div');
      container2.appendChild(inner2);
      dom.document.body.appendChild(container2);
      postObscurer.gf_hidePost(container2, 'Post 2');

      expect(inner2.getAttribute(postAttCPID)).toBe(VARS.echoCPID);
      const details = container1.children[0];
      expect(details.tagName).toBe('DETAILS');
      const summary = details.querySelector('summary');
      expect(summary.childNodes[0].textContent).toBe('2Hidden - ');
    });
  });
});
