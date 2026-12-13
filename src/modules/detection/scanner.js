import {
  cleanText,
  hasAtLeastDescendants,
  removeDustyElements
} from '@/utils/index.js';
import { postPropDS } from '@/constants/index.js';

const SHOW_TEXT = (typeof NodeFilter !== 'undefined' && NodeFilter.SHOW_TEXT) ? NodeFilter.SHOW_TEXT : 4;
const SCAN_CHILD_TAGS = new Set(['div', 'blockquote', 'span']);

function getTagLower(element) {
  return element.localName || (element.tagName ? element.tagName.toLowerCase() : '');
}

function findClosestButton(startEl, cache, stopAt) {
  if (!startEl) {
    return null;
  }
  if (cache.has(startEl)) {
    return cache.get(startEl);
  }

  if (getTagLower(startEl) === 'div' && startEl.getAttribute?.('role') === 'button') {
    cache.set(startEl, startEl);
    return startEl;
  }

  if (startEl === stopAt) {
    cache.set(startEl, null);
    return null;
  }

  const directParent = startEl.parentElement;
  if (!directParent) {
    cache.set(startEl, null);
    return null;
  }

  if (cache.has(directParent)) {
    const cached = cache.get(directParent);
    cache.set(startEl, cached);
    return cached;
  }

  const trail = [startEl];
  let current = directParent;
  let result = null;

  while (current) {
    if (cache.has(current)) {
      result = cache.get(current);
      break;
    }
    if (getTagLower(current) === 'div' && current.getAttribute?.('role') === 'button') {
      result = current;
      break;
    }
    trail.push(current);
    if (current === stopAt) {
      break;
    }
    current = current.parentElement;
  }

  for (let i = 0; i < trail.length; i++) {
    cache.set(trail[i], result);
  }
  if (result) {
    cache.set(result, result);
  }

  return result;
}

function isComplexButton(buttonEl, cache) {
  if (cache.has(buttonEl)) {
    return cache.get(buttonEl);
  }
  const complex = hasAtLeastDescendants(buttonEl, 2);
  cache.set(buttonEl, complex);
  return complex;
}

function collectTreeText(
  theNode,
  doc,
  outputSet,
  skipEmptyLines,
  closestButtonCache = null,
  buttonComplexityCache = null
) {
  let element = theNode?.firstElementChild;
  if (!element) {
    return;
  }

  let btnCache = closestButtonCache || new Map();
  let complexityCache = buttonComplexityCache || new Map();

  const blockAncestorBtn = findClosestButton(theNode, btnCache, null);
  if (blockAncestorBtn && isComplexButton(blockAncestorBtn, complexityCache)) {
    return;
  }

  for (; element; element = element.nextElementSibling) {
    if (!SCAN_CHILD_TAGS.has(getTagLower(element))) {
      continue;
    }
    if (element.getAttribute('aria-hidden') === 'false') {
      continue;
    }

    const walk = doc.createTreeWalker(element, SHOW_TEXT, null);
    let currentNode;

    while ((currentNode = walk.nextNode())) {
      const elParent = currentNode.parentElement;
      if (!elParent) {
        continue;
      }

      if (elParent.getAttribute('aria-hidden') === 'true') {
        continue;
      }

      const elParentTN = getTagLower(elParent);
      if (elParentTN === 'title') {
        continue;
      }

      const isParentButton = elParentTN === 'div' && elParent.getAttribute('role') === 'button';
      if (isParentButton) {
        const grandParent = elParent.parentElement;
        if (grandParent && getTagLower(grandParent) !== 'object') {
          continue;
        }
      }

      const raw = currentNode.nodeValue;
      if (!raw) {
        continue;
      }

      const trimmed = raw.trim();
      if (trimmed.length === 0 || (trimmed.length === 1 && trimmed.charCodeAt(0) < 128)) {
        continue;
      }

      const val = cleanText(trimmed).trim();
      if (val.length <= 1) {
        continue;
      }

      if (val.length === 8 && val.toLowerCase() === 'facebook') {
        continue;
      }

      let elGeneric = null;
      if (isParentButton) {
        elGeneric = elParent;
      } else if (elParent !== theNode) {
        if (!btnCache) {
          btnCache = new Map();
        }
        elGeneric = findClosestButton(elParent.parentElement, btnCache, theNode);
      }

      if (elGeneric) {
        if (!complexityCache) {
          complexityCache = new Map();
        }
        if (isComplexButton(elGeneric, complexityCache)) {
          continue;
        }
      }

      if (val.includes('\n')) {
        const lines = val.split('\n');
        for (let j = 0; j < lines.length; j++) {
          const line = lines[j];
          if (!skipEmptyLines || line !== '') {
            outputSet.add(line);
          }
        }
      } else {
        outputSet.add(val);
      }
    }
  }
}

function collectImageAltText(theNode, outputSet, skipEmpty) {
  const images = typeof theNode.getElementsByTagName === 'function'
    ? theNode.getElementsByTagName('img')
    : theNode.querySelectorAll('img[alt]');

  for (let i = 0; i < images.length; i++) {
    const img = images[i];
    const alt = img.alt;
    if (alt && alt.length > 0 && (img.naturalWidth === undefined || img.naturalWidth > 32)) {
      const sAlt = cleanText(alt);
      if (!skipEmpty || sAlt !== '') {
        outputSet.add(sAlt);
      }
    }
  }
}

export function doLightDusting(post, VARS) {
  return removeDustyElements(post, {
    propDS: postPropDS,
    scanCountStart: VARS?.scanCountStart ?? 0,
    scanCountMaxLoop: VARS?.scanCountMaxLoop ?? 10
  });
}

export function mp_scanTreeForText(theNode, doc = document) {
  const arrayTextValues = [];
  const walk = doc.createTreeWalker(theNode, SHOW_TEXT, null);
  let n;

  while ((n = walk.nextNode())) {
    const raw = n.nodeValue;
    if (!raw) {
      continue;
    }
    const trimmed = raw.trim();
    if (trimmed.length === 0 || (trimmed.length === 1 && trimmed.charCodeAt(0) < 128)) {
      continue;
    }
    const val = cleanText(trimmed).trim();
    if (val.length > 1) {
      const lower = val.toLowerCase();
      if (lower !== 'facebook') {
        arrayTextValues.push(lower);
      }
    }
  }

  return arrayTextValues;
}

export function extractTextContent(post, selectorOrBlocks, maxBlocks, doc = document) {
  const blocks = typeof selectorOrBlocks === 'string'
    ? post.querySelectorAll(selectorOrBlocks)
    : selectorOrBlocks;

  if (!blocks || blocks.length === 0) {
    return [];
  }

  const arrayTextValues = [];
  const limit = Math.min(maxBlocks, blocks.length);
  const blockSet = new Set();
  const closestButtonCache = new Map();
  const buttonComplexityCache = new Map();

  for (let b = 0; b < limit; b++) {
    const block = blocks[b];
    if (hasAtLeastDescendants(block, 1)) {
      blockSet.clear();
      collectTreeText(block, doc, blockSet, true, closestButtonCache, buttonComplexityCache);
      for (const item of blockSet) {
        arrayTextValues.push(item);
      }

      blockSet.clear();
      collectImageAltText(block, blockSet, true);
      for (const item of blockSet) {
        arrayTextValues.push(item);
      }
    }
  }

  return arrayTextValues;
}
