import { describe, it, expect, beforeEach, afterAll } from 'bun:test';
import {
  doLightDusting,
  scanImagesForAltText,
  mp_scanTreeForText
} from '@/modules/detection/scanner.js';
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
});
