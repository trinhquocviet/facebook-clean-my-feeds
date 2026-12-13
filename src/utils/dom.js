const DEFAULT_DESCENDANT_TAGS = new Set(['div', 'span']);

export function climbUpTheTree(element, numberOfBranches = 1) {
  let current = element;
  let remainingBranches = numberOfBranches;

  while (current && remainingBranches > 0) {
    current = current.parentNode;
    remainingBranches--;
  }

  return current || null;
}

export function countDescendants(element, selector = 'div, span') {
  if (!element || typeof element.querySelectorAll !== 'function') {
    return 0;
  }
  return element.querySelectorAll(selector).length;
}

export function hasAtLeastDescendants(element, minCount, allowedTags = DEFAULT_DESCENDANT_TAGS) {
  if (!element || typeof element !== 'object') {
    return false;
  }
  if (minCount <= 0) {
    return 'firstElementChild' in element || 'children' in element;
  }

  let first = element.firstElementChild;
  if (!first) {
    return false;
  }

  const stack = [first];
  let count = 0;

  while (stack.length > 0) {
    let current = stack.pop();
    while (current) {
      const tag = current.localName || (current.tagName ? current.tagName.toLowerCase() : '');
      if (allowedTags.has(tag)) {
        count++;
        if (count >= minCount) {
          return true;
        }
      }
      if (current.firstElementChild) {
        if (current.nextElementSibling) {
          stack.push(current.nextElementSibling);
        }
        current = current.firstElementChild;
      } else {
        current = current.nextElementSibling;
      }
    }
  }

  return false;
}

export function querySelectorAllNoChildren(
  container = (typeof document !== 'undefined' ? document : null),
  queries = [],
  minText = 0,
  executeAllQueries = false
) {
  if (!container || typeof container.querySelectorAll !== 'function') {
    return [];
  }

  if (!queries || (Array.isArray(queries) && queries.length === 0)) {
    return [];
  }

  const queryList = Array.isArray(queries) ? queries.filter(Boolean) : [queries];
  if (queryList.length === 0) {
    return [];
  }

  if (executeAllQueries) {
    const combinedSelector = queryList.join(',');
    const elements = container.querySelectorAll(combinedSelector);
    const matches = [];
    for (let i = 0; i < elements.length; i++) {
      const el = elements[i];
      if (el.firstElementChild === null && (minText <= 0 || (el.textContent || '').length >= minText)) {
        matches.push(el);
      }
    }
    return matches;
  }

  for (let i = 0; i < queryList.length; i++) {
    const elements = container.querySelectorAll(queryList[i]);
    for (let j = 0; j < elements.length; j++) {
      const element = elements[j];
      if (element.firstElementChild === null && (minText <= 0 || (element.textContent || '').length >= minText)) {
        return [element];
      }
    }
  }

  return [];
}

export function hasSizeChanged(oldValue, newValue, tolerance = 16) {
  const oldNum = parseInt(oldValue, 10);
  const newNum = parseInt(newValue, 10);

  if (isNaN(oldNum) || isNaN(newNum)) {
    return false;
  }

  return Math.abs(newNum - oldNum) > tolerance;
}

export function removeDustyElements(post, options = {}) {
  if (!post || typeof post.querySelectorAll !== 'function') {
    return 0;
  }

  const propDS = options.propDS || 'cmf_dusted';
  const scanCountStart = options.scanCountStart ?? 0;
  const scanCountMaxLoop = options.scanCountMaxLoop ?? 15;
  const selector = options.selector || '[data-0="0"]';

  const currentProp = post[propDS];
  let scanCount = scanCountStart;

  if (currentProp !== undefined) {
    const parsed = typeof currentProp === 'number' ? currentProp : parseInt(currentProp, 10);
    scanCount = Number.isNaN(parsed) || parsed < scanCountStart ? scanCountStart : parsed;
  }

  if (scanCount >= scanCountMaxLoop) {
    return 0;
  }

  const dustySpots = post.querySelectorAll(selector);
  const count = dustySpots.length;

  if (count > 0) {
    for (let i = 0; i < count; i++) {
      dustySpots[i].remove();
    }
  }

  post[propDS] = scanCount + 1;
  return count;
}
