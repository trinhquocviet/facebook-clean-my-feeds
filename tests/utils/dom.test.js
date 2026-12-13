import { describe, test, expect, beforeEach, afterAll, spyOn } from 'bun:test';
import {
  climbUpTheTree,
  countDescendants,
  hasAtLeastDescendants,
  querySelectorAllNoChildren,
  hasSizeChanged,
  removeDustyElements
} from '@/utils/dom.js';
import { createSharedDom } from '../shared/happy-dom.js';

describe('utils/dom', () => {
  const dom = createSharedDom();

  beforeEach(() => {
    dom.reset();
  });

  afterAll(() => {
    dom.cleanup();
  });

  describe('climbUpTheTree', () => {
    test('climbs up 1 branch by default', () => {
      dom.setHTML('<div id="parent"><div id="child"></div></div>');
      const parent = dom.document.getElementById('parent');
      const child = dom.document.getElementById('child');
      expect(climbUpTheTree(child)).toBe(parent);
    });

    test('climbs up specified number of branches', () => {
      dom.setHTML('<div id="root"><div id="middle"><div id="leaf"></div></div></div>');
      const root = dom.document.getElementById('root');
      const middle = dom.document.getElementById('middle');
      const leaf = dom.document.getElementById('leaf');

      expect(climbUpTheTree(leaf, 2)).toBe(root);
      expect(climbUpTheTree(leaf, 1)).toBe(middle);
    });

    test('returns null if branches exceed tree depth or element is null', () => {
      const detached = dom.document.createElement('div');
      expect(climbUpTheTree(detached, 5)).toBe(null);
      expect(climbUpTheTree(null, 1)).toBe(null);
    });
  });

  describe('countDescendants', () => {
    test('counts matching descendants via querySelectorAll', () => {
      dom.setHTML('<section id="box"><div><span>1</span></div><span>2</span><p>ignored</p></section>');
      const box = dom.document.getElementById('box');
      expect(countDescendants(box)).toBe(3);
    });

    test('returns 0 for null or invalid elements', () => {
      expect(countDescendants(null)).toBe(0);
      expect(countDescendants({})).toBe(0);
    });
  });

  describe('hasAtLeastDescendants', () => {
    test('returns true once threshold of div/span descendants is reached', () => {
      dom.setHTML('<section id="box"><div><span>1</span></div><p>ignored</p></section>');
      const box = dom.document.getElementById('box');
      expect(hasAtLeastDescendants(box, 1)).toBe(true);
      expect(hasAtLeastDescendants(box, 2)).toBe(true);
      expect(hasAtLeastDescendants(box, 3)).toBe(false);
    });

    test('handles null, empty, and non-positive minCount safely', () => {
      const empty = dom.document.createElement('div');
      expect(hasAtLeastDescendants(null, 1)).toBe(false);
      expect(hasAtLeastDescendants({}, 1)).toBe(false);
      expect(hasAtLeastDescendants(empty, 0)).toBe(true);
      expect(hasAtLeastDescendants(empty, 1)).toBe(false);
    });
  });

  describe('querySelectorAllNoChildren', () => {
    test('filters for childless leaf nodes with minimum text length', () => {
      dom.setHTML('<div id="c"><span><span id="leaf1">Sponsored</span></span><span id="leaf2"></span></div>');
      const container = dom.document.getElementById('c');
      const leaf1 = dom.document.getElementById('leaf1');

      const result = querySelectorAllNoChildren(container, ['span'], 1, false);
      expect(result).toHaveLength(1);
      expect(result[0]).toBe(leaf1);
    });

    test('returns all matching leaves when executeAllQueries is true', () => {
      dom.setHTML('<div id="c"><a href="#">First</a><b>Second</b></div>');
      const container = dom.document.getElementById('c');

      const result = querySelectorAllNoChildren(container, ['a', 'b'], 1, true);
      expect(result).toHaveLength(2);
    });

    test('returns empty array if no queries provided or container is null', () => {
      const container = dom.document.createElement('div');
      expect(querySelectorAllNoChildren(null, ['div'])).toEqual([]);
      expect(querySelectorAllNoChildren(container, [])).toEqual([]);
    });
  });

  describe('hasSizeChanged', () => {
    test('returns false when difference is within tolerance threshold', () => {
      expect(hasSizeChanged(100, 110, 16)).toBe(false);
      expect(hasSizeChanged(100, 116, 16)).toBe(false);
      expect(hasSizeChanged('5000', '5010')).toBe(false);
    });

    test('returns true when difference exceeds tolerance threshold', () => {
      expect(hasSizeChanged(100, 117, 16)).toBe(true);
      expect(hasSizeChanged(100, 150, 16)).toBe(true);
      expect(hasSizeChanged('5000', '5050')).toBe(true);
    });

    test('returns false for invalid non-numeric inputs', () => {
      expect(hasSizeChanged('abc', 'def')).toBe(false);
      expect(hasSizeChanged(null, 100)).toBe(false);
    });
  });

  describe('removeDustyElements', () => {
    test('returns 0 for null or invalid element', () => {
      expect(removeDustyElements(null)).toBe(0);
      expect(removeDustyElements(undefined)).toBe(0);
      expect(removeDustyElements({})).toBe(0);
    });

    test('removes matching elements and updates scan count on element', () => {
      dom.setHTML('<div id="post"><span data-0="0">a</span><span data-0="0">b</span><span id="keep">c</span></div>');
      const post = dom.document.getElementById('post');

      const count = removeDustyElements(post, {
        propDS: 'test_dusted',
        scanCountStart: 0,
        scanCountMaxLoop: 15
      });

      expect(count).toBe(2);
      expect(post.querySelectorAll('[data-0="0"]').length).toBe(0);
      expect(post.querySelector('#keep')).not.toBeNull();
      expect(post.test_dusted).toBe(1);
    });

    test('stops scanning and returns 0 when scanCount reaches scanCountMaxLoop', () => {
      const post = dom.document.createElement('div');
      post.test_dusted = 15;
      const qsaSpy = spyOn(post, 'querySelectorAll');

      try {
        const count = removeDustyElements(post, {
          propDS: 'test_dusted',
          scanCountStart: 0,
          scanCountMaxLoop: 15
        });

        expect(count).toBe(0);
        expect(qsaSpy).not.toHaveBeenCalled();
      } finally {
        qsaSpy.mockRestore();
      }
    });

    test('handles string numeric values in propDS', () => {
      const post = dom.document.createElement('div');
      post.test_dusted = '2';

      const count = removeDustyElements(post, {
        propDS: 'test_dusted',
        scanCountStart: 0,
        scanCountMaxLoop: 5
      });

      expect(count).toBe(0);
      expect(post.test_dusted).toBe(3);
    });

    test('resets invalid or negative scan count to scanCountStart', () => {
      const post = dom.document.createElement('div');
      post.test_dusted = -5;

      removeDustyElements(post, {
        propDS: 'test_dusted',
        scanCountStart: 0,
        scanCountMaxLoop: 5
      });

      expect(post.test_dusted).toBe(1);
    });
  });
});
