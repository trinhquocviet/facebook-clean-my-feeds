const PARAM_FIND = '__cft__[0]=';
const ANY_CFT_LINK_QUERY = 'a[href*="__cft__[0]="]';
const PLAIN_SPONSORED_QUERY = 'div[id] > span > a[role="link"] > span';
const SHADOW_CANVAS_QUERY = 'a > span > span[aria-labelledby] > canvas';
const SHADOW_SVG_USE_QUERY =
  'a > span > span[aria-labelledby] svg > use[href], a > span > span[aria-labelledby] svg > use[xlink\\:href]';

const NF_GF_CFT_QUERIES = [
  'div[aria-posinset] span > a[href*="__cft__[0]="]:not([href^="/groups/"]):not([href*="section_header_type"])',
  'div[aria-describedby] span > a[href*="__cft__[0]="]:not([href^="/groups/"]):not([href*="section_header_type"])',
  'span > a[href*="__cft__[0]="]:not([href^="/groups/"]):not([href*="section_header_type"])',
  'a[href*="__cft__[0]="]:not([href^="/groups/"]):not([href*="section_header_type"])'
];

const VF_CFT_QUERIES = [
  'div > div > div > div > span > span > div > a[href*="__cft__[0]="]',
  'span > a[href*="__cft__[0]="]',
  'a[href*="__cft__[0]="]'
];

const SF_CFT_QUERIES = [
  'div[role="article"] span > a[href*="__cft__[0]="]',
  'span > a[href*="__cft__[0]="]',
  'a[href*="__cft__[0]="]'
];

let cachedSponsoredXlinkId = null;
let xlinkMissSvgCounts = new WeakMap();
const dictionarySetCache = new WeakMap();

function getSponsoredSet(VARS) {
  const dict = VARS?.dictionarySponsored;
  if (!Array.isArray(dict) || dict.length === 0) {
    return null;
  }
  let cached = dictionarySetCache.get(dict);
  if (!cached || cached.length !== dict.length) {
    cached = { length: dict.length, set: new Set(dict) };
    dictionarySetCache.set(dict, cached);
  }
  return cached.set;
}

export function resetSponsoredXlinkCache() {
  cachedSponsoredXlinkId = null;
  xlinkMissSvgCounts = new WeakMap();
}

export function nf_isSponsored_ShadowRoot1(post, VARS, doc = (typeof document !== 'undefined' ? document : null)) {
  if (!doc || (typeof doc.getElementById !== 'function' && typeof doc.querySelector !== 'function')) {
    return false;
  }
  const elCanvas = post.querySelector(SHADOW_CANVAS_QUERY);
  if (elCanvas && elCanvas.parentElement) {
    const elementId = elCanvas.parentElement.getAttribute('aria-labelledby');
    if (elementId && elementId.charCodeAt(0) === 58) {
      const elSpan = typeof doc.getElementById === 'function'
        ? doc.getElementById(elementId)
        : doc.querySelector(`[id="${elementId.replace(/(:)/g, '\\$1')}"]`);
      if (elSpan) {
        const sponsoredSet = getSponsoredSet(VARS);
        if (sponsoredSet) {
          return sponsoredSet.has(elSpan.textContent.trim().toLowerCase());
        }
      }
    }
  }
  return false;
}

export function nf_isSponsored_ShadowRoot2(post, VARS, doc = (typeof document !== 'undefined' ? document : null)) {
  if (!doc || (typeof doc.getElementById !== 'function' && typeof doc.querySelector !== 'function')) {
    return false;
  }
  const elUse = post.querySelector(SHADOW_SVG_USE_QUERY);
  if (elUse) {
    const elementId = elUse.href?.baseVal || elUse.getAttribute('href') || elUse.getAttribute('xlink:href') || '';
    if (elementId.length > 0 && elementId.charCodeAt(0) === 35) {
      const elText = typeof doc.getElementById === 'function'
        ? doc.getElementById(elementId.slice(1))
        : doc.querySelector(elementId);
      if (elText) {
        const sponsoredSet = getSponsoredSet(VARS);
        if (sponsoredSet) {
          return sponsoredSet.has(elText.textContent.trim().toLowerCase());
        }
      }
    }
  }
  return false;
}

export function nf_isSponsored_xlink(post, VARS, doc = (typeof document !== 'undefined' ? document : null)) {
  if (!doc || typeof doc.querySelectorAll !== 'function') {
    return false;
  }

  if (!cachedSponsoredXlinkId) {
    const sponsoredSet = getSponsoredSet(VARS);
    if (!sponsoredSet) {
      return false;
    }

    const svgCount = typeof doc.getElementsByTagName === 'function'
      ? doc.getElementsByTagName('svg').length
      : -1;
    const missRecord = xlinkMissSvgCounts.get(doc);
    if (svgCount >= 0 && missRecord && missRecord.svgCount === svgCount && missRecord.sponsoredSet === sponsoredSet) {
      return false;
    }

    const svgRoots = doc.querySelectorAll('svg[id]');

    for (let i = 0; i < svgRoots.length; i++) {
      const svg = svgRoots[i];
      const firstUse = svg.querySelector('use');
      if (!firstUse) {
        continue;
      }

      const href = firstUse.getAttribute('xlink:href') || firstUse.getAttribute('href');
      if (!href) {
        continue;
      }

      let currentId = href.charCodeAt(0) === 35 ? href.slice(1) : href;
      let depth = 0;

      while (currentId && depth < 4) {
        const el = doc.getElementById(currentId);
        if (!el) {
          break;
        }

        const tag = el.localName || (el.tagName ? el.tagName.toLowerCase() : '');
        if (tag === 'text' && sponsoredSet.has(el.textContent.trim().toLowerCase())) {
          cachedSponsoredXlinkId = svg.id;
          break;
        }

        const nextUse = el.querySelector?.('use');
        if (!nextUse) {
          break;
        }

        const nextHref = nextUse.getAttribute('xlink:href') || nextUse.getAttribute('href');
        if (!nextHref) {
          break;
        }

        currentId = nextHref.charCodeAt(0) === 35 ? nextHref.slice(1) : nextHref;
        depth++;
      }

      if (cachedSponsoredXlinkId) {
        break;
      }
    }

    if (!cachedSponsoredXlinkId) {
      if (svgCount >= 0) {
        xlinkMissSvgCounts.set(doc, { svgCount, sponsoredSet });
      }
      return false;
    }
  }

  return !!post.querySelector(
    `svg use[xlink\\:href="#${cachedSponsoredXlinkId}"], svg use[href="#${cachedSponsoredXlinkId}"]`
  );
}

export function nf_isSponsored_Plain(post, VARS) {
  const sponsoredSet = getSponsoredSet(VARS);
  if (!sponsoredSet) {
    return false;
  }

  const elSpans = post.querySelectorAll(PLAIN_SPONSORED_QUERY);
  for (let i = 0; i < elSpans.length; i++) {
    const elSpan = elSpans[i];
    const hasSvg = typeof elSpan.getElementsByTagName === 'function'
      ? elSpan.getElementsByTagName('svg').length > 0
      : Boolean(elSpan.querySelector('svg'));
    if (!hasSvg) {
      const lcText = elSpan.textContent.trim().toLowerCase();
      if (sponsoredSet.has(lcText)) {
        return true;
      }
    }
  }

  return false;
}

export function isSponsored(post, VARS, doc = (typeof document !== 'undefined' ? document : null)) {
  let isSponsoredPost = false;

  if (VARS.isNF) {
    isSponsoredPost = nf_isSponsored_xlink(post, VARS, doc);

    if (!isSponsoredPost) {
      isSponsoredPost = nf_isSponsored_Plain(post, VARS);
    }

    if (!isSponsoredPost) {
      isSponsoredPost = nf_isSponsored_ShadowRoot1(post, VARS, doc);
      if (!isSponsoredPost) {
        isSponsoredPost = nf_isSponsored_ShadowRoot2(post, VARS, doc);
      }
    }
  }

  if (!isSponsoredPost) {
    isSponsoredPost = isAdTrackingUrl(post, VARS);
  }

  return isSponsoredPost;
}

export function isAdTrackingUrl(post, VARS = {}) {
  if (!post || typeof post.querySelectorAll !== 'function') {
    return false;
  }

  if (typeof post.querySelector === 'function' && post.querySelector(ANY_CFT_LINK_QUERY) === null) {
    return false;
  }

  const paramMinSize = VARS?.isSF ? 250 : VARS?.isVF ? 299 : 311;
  let queries = null;

  if (!VARS || VARS.isNF || VARS.isGF) {
    queries = NF_GF_CFT_QUERIES;
  } else if (VARS.isVF) {
    queries = VF_CFT_QUERIES;
  } else if (VARS.isSF) {
    queries = SF_CFT_QUERIES;
  }

  if (!queries) {
    return false;
  }

  let elLinks = null;
  for (let i = 0; i < queries.length; i++) {
    const found = post.querySelectorAll(queries[i]);
    if (found.length > 0) {
      elLinks = found;
      break;
    }
  }

  if (elLinks && elLinks.length > 0 && elLinks.length < 10) {
    const elMax = elLinks.length < 2 ? elLinks.length : 2;
    for (let i = 0; i < elMax; i++) {
      const href = elLinks[i].href;
      if (href) {
        const pos = href.indexOf(PARAM_FIND);
        if (pos >= 0 && href.length - pos >= paramMinSize) {
          return true;
        }
      }
    }
  }

  return false;
}

export const isSponsored_TrackingUrl = isAdTrackingUrl;
