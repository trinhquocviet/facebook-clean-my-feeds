const ROOT_SELECTOR = '[dir=auto]:is(h2, h3) ~ div:not([class])';
const CUSTOM_TAG_SELECTOR = `${ROOT_SELECTOR} [class="x1lliihq"]:is(div, span)~*:not(div, span)`;
const CUSTOM_TAG_RE = /[a-zA-Z0-9]+-[a-zA-Z0-9]+/;
const CUSTOM_TAG_CHAIN = ' > *:is(span, div)'.repeat(10);

const STANDARD_QUERIES = [
  `${ROOT_SELECTOR} [class="x1lliihq"]:is(div, span)${' > *:is(span, div)'.repeat(4)}`,
  `${ROOT_SELECTOR}${' > *:is(span, div)'.repeat(5)}`,
  `${ROOT_SELECTOR} > * * * * *${' > *:is(span, div)'.repeat(5)}`,
  'div[role="feed"] > h3[dir="auto"] ~ div:not([class]) > div[data-pagelet*="FeedUnit_"] > div > div > div > div',
  'div[role="feed"] > h2[dir="auto"] ~ div:not([class]) > div[data-pagelet*="FeedUnit_"] > div > div > div > div'
];

const FEED_UNIT_FALLBACKS = [
  STANDARD_QUERIES[3],
  STANDARD_QUERIES[4]
];

let lastWorkingQueryByDoc = new WeakMap();

export function resetPostCollectorCache() {
  lastWorkingQueryByDoc = new WeakMap();
}

export function nf_getCollectionOfPosts(doc = document) {
  const detectedElement = doc.querySelector(CUSTOM_TAG_SELECTOR);
  const detectedTagName = detectedElement?.tagName || '';
  const customTag = CUSTOM_TAG_RE.test(detectedTagName) ? detectedTagName.toLowerCase() : '';

  if (customTag.length > 0) {
    const customQuery = `${ROOT_SELECTOR} ${customTag}${CUSTOM_TAG_CHAIN}`;
    const customNodes = doc.querySelectorAll(customQuery);
    if (customNodes.length > 0) {
      return Array.from(customNodes);
    }

    for (let i = 0; i < FEED_UNIT_FALLBACKS.length; i++) {
      const nodeList = doc.querySelectorAll(FEED_UNIT_FALLBACKS[i]);
      if (nodeList.length > 0) {
        return Array.from(nodeList);
      }
    }

    return [];
  }

  const cachedQuery = lastWorkingQueryByDoc.get(doc) || null;
  if (cachedQuery !== null) {
    const cachedNodes = doc.querySelectorAll(cachedQuery);
    if (cachedNodes.length > 0) {
      return Array.from(cachedNodes);
    }
  }

  for (let i = 0; i < STANDARD_QUERIES.length; i++) {
    const query = STANDARD_QUERIES[i];
    if (query === cachedQuery) {
      continue;
    }
    const nodeList = doc.querySelectorAll(query);
    if (nodeList.length > 0) {
      lastWorkingQueryByDoc.set(doc, query);
      return Array.from(nodeList);
    }
  }

  return [];
}
