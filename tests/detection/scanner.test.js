import { describe, it, expect, beforeEach, afterAll, spyOn } from 'bun:test';
import {
  doLightDusting,
  scanTreeForText,
  scanImagesForAltText,
  mp_scanTreeForText,
  extractTextContent
} from '@/modules/detection/scanner.js';
import { postPropDS } from '@/constants/index.js';
import { createInitialState } from '@/state/index.js';
import { createSharedDom } from '../shared/happy-dom.js';

describe('modules/detection/scanner', () => {
  const dom = createSharedDom();

  beforeEach(() => {
    dom.reset();
  });

  afterAll(() => {
    dom.cleanup();
  });

  describe('doLightDusting', () => {
    it('executes without error on empty or clean elements', () => {
      const VARS = createInitialState();
      const root = dom.setHTML('<div class="post"><p>Clean post</p></div>');
      const count = doLightDusting(root.querySelector('.post'), VARS);
      expect(count).toBe(0);
    });

    it('fast-exits without querying DOM once scanCountMaxLoop is reached', () => {
      const VARS = createInitialState();
      VARS.scanCountMaxLoop = 10;
      const root = dom.setHTML('<div class="post"><span data-0="0">decoy</span></div>');
      const post = root.querySelector('.post');
      post[postPropDS] = 10;
      const qsaSpy = spyOn(post, 'querySelectorAll');

      try {
        expect(doLightDusting(post, VARS)).toBe(0);
        expect(qsaSpy).not.toHaveBeenCalled();
      } finally {
        qsaSpy.mockRestore();
      }
    });
  });

  describe('scanTreeForText', () => {
    it('extracts visible text from direct div, blockquote, and span children while filtering noise', () => {
      const root = dom.setHTML(`
        <div class="block">
          <div>
            <span>Hello world</span>
            <span>a</span>
            <span>Facebook</span>
            <span aria-hidden="true">Hidden decoy</span>
            <title>Document Title</title>
            <span>Line one\nLine two</span>
          </div>
          <blockquote aria-hidden="false"><span>Skipped aria-hidden false</span></blockquote>
          <blockquote><span>Quoted text</span></blockquote>
          <p>Direct paragraph ignored</p>
        </div>
      `);

      const results = scanTreeForText(root.querySelector('.block'), dom.document);
      expect(results).toEqual(['Hello world', 'Line one', 'Line two', 'Quoted text']);
    });

    it('preserves anonymous participant button inside object while skipping standard buttons and complex widgets', () => {
      const root = dom.setHTML(`
        <div class="block">
          <div>
            <object><div role="button">Anonymous participant</div></object>
            <div role="button">Like</div>
            <div role="button"><span>Simple label</span></div>
            <div role="button"><span>First</span><span>Second</span></div>
          </div>
        </div>
      `);

      const results = scanTreeForText(root.querySelector('.block'), dom.document);
      expect(results).toContain('Anonymous participant');
      expect(results).toContain('Simple label');
      expect(results).not.toContain('Like');
      expect(results).not.toContain('First');
      expect(results).not.toContain('Second');
    });

    it('climbs unbounded ancestors above scanned node when layout structure shifts', () => {
      const root = dom.setHTML(`
        <div role="button">
          <div><div><div><div><div><div><div><div><div><div>
            <div class="block">
              <div><span>Nested inside distant complex button</span></div>
            </div>
          </div></div></div></div></div></div></div></div></div></div>
        </div>
      `);

      const results = scanTreeForText(root.querySelector('.block'), dom.document);
      expect(results).toEqual([]);
    });

    it('normalizes styled Unicode text via NFKC', () => {
      const root = dom.setHTML('<div class="block"><div><span>𝐒𝐩𝐨𝐧𝐬𝐨𝐫𝐞𝐝\u00A0post</span></div></div>');
      const results = scanTreeForText(root.querySelector('.block'), dom.document);
      expect(results).toEqual(['Sponsored post']);
    });
  });

  describe('scanImagesForAltText', () => {
    it('extracts alt text ignoring short emoji images', () => {
      const root = dom.setHTML(`
        <div class="post">
          <img alt="A beautiful sunset photo" />
          <img alt="😀" />
        </div>
      `);
      const imgs = root.querySelectorAll('img');
      Object.defineProperty(imgs[0], 'naturalWidth', { value: 400 });
      Object.defineProperty(imgs[1], 'naturalWidth', { value: 16 });

      const results = scanImagesForAltText(root.querySelector('.post'));
      expect(results.length).toBe(1);
      expect(results[0]).toBe('A beautiful sunset photo');
    });

    it('deduplicates duplicate alt text strings', () => {
      const root = dom.setHTML(`
        <div class="post">
          <img alt="Product Image" />
          <img alt="Product Image" />
        </div>
      `);
      root.querySelectorAll('img').forEach((img) => {
        Object.defineProperty(img, 'naturalWidth', { value: 200 });
      });

      const results = scanImagesForAltText(root.querySelector('.post'));
      expect(results.length).toBe(1);
      expect(results[0]).toBe('Product Image');
    });
  });

  describe('mp_scanTreeForText', () => {
    it('extracts lowercase text tokens using real TreeWalker', () => {
      const root = dom.setHTML(`
        <div class="mp-card">
          <span>iPhone 15 Pro</span>
          <span>$999</span>
          <span>Facebook</span>
          <span> </span>
        </div>
      `);

      const results = mp_scanTreeForText(root.querySelector('.mp-card'), dom.document);
      expect(results).toContain('iphone 15 pro');
      expect(results).toContain('$999');
      expect(results).not.toContain('facebook');
    });
  });

  describe('extractTextContent', () => {
    it('supports both CSS selectors and pre-queried block lists while respecting maxBlocks', () => {
      const root = dom.setHTML(`
        <div class="post">
          <div class="blk"><div><span>Block zero</span></div><img alt="Alt zero" /></div>
          <div class="blk"><p>No div or span</p></div>
          <div class="blk"><div><span>Block two</span></div></div>
          <div class="blk"><div><span>Block three skipped</span></div></div>
        </div>
      `);
      const post = root.querySelector('.post');
      Object.defineProperty(post.querySelector('img'), 'naturalWidth', { value: 300 });

      const fromSelector = extractTextContent(post, '.blk', 3, dom.document);
      const fromBlocks = extractTextContent(post, post.querySelectorAll('.blk'), 3, dom.document);

      expect(fromSelector).toEqual(['Block zero', 'Alt zero', 'Block two']);
      expect(fromBlocks).toEqual(fromSelector);
    });
  });
});
