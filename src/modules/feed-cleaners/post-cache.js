import { postPropDS } from '@/constants/index.js';

const filtersSignatureCache = new WeakMap();

function serializeFilters(filters) {
  if (!filters || typeof filters !== 'object') {
    return '';
  }
  let cached = filtersSignatureCache.get(filters);
  if (cached !== undefined) {
    return cached;
  }
  cached = JSON.stringify(filters);
  filtersSignatureCache.set(filters, cached);
  return cached;
}

export function buildCleanerOptionsSignature(VARS) {
  const lang = VARS?.language || '';
  const hideInfo = VARS?.hideAnInfoBox ? 1 : 0;
  if (typeof VARS?.optionsVersion === 'number' && VARS.optionsVersion > 0) {
    return `v${VARS.optionsVersion}|${lang}|${hideInfo}`;
  }
  try {
    const opts = VARS?.Options;
    const filters = VARS?.Filters;
    return `${lang}|${opts ? JSON.stringify(opts) : ''}|${serializeFilters(filters)}|${hideInfo}`;
  } catch {
    return `fallback|${lang}|${hideInfo}`;
  }
}

function captureFastPostMeta(post) {
  const links = typeof post.getElementsByTagName === 'function' ? post.getElementsByTagName('a') : [];
  const linkCount = links.length;
  let hrefSig = linkCount;
  let cftCount = 0;
  for (let i = 0; i < linkCount; i++) {
    const href = links[i].getAttribute('href');
    if (href) {
      hrefSig = ((hrefSig * 31) + href.length) | 0;
      if (href.indexOf('__cft__[0]=') !== -1) {
        cftCount++;
      }
      hrefSig = ((hrefSig * 31) + href.charCodeAt(href.length - 1)) | 0;
    }
  }

  const uses = typeof post.getElementsByTagName === 'function' ? post.getElementsByTagName('use') : [];
  let useSig = '';
  for (let i = 0; i < uses.length; i++) {
    const ref = uses[i].getAttribute('xlink:href') || uses[i].getAttribute('href') || '';
    if (ref) {
      useSig += `${ref}|`;
    }
  }

  return {
    childCount: post.childElementCount,
    linkCount,
    hrefSig,
    cftCount,
    useSig
  };
}

export function capturePostSnapshot(post, fastMeta = null) {
  const meta = fastMeta || captureFastPostMeta(post);
  const text = post.textContent || '';
  const textLen = text.length;
  const textHead = textLen > 64 ? text.slice(0, 64) : text;

  return {
    childCount: meta.childCount,
    linkCount: meta.linkCount,
    hrefSig: meta.hrefSig,
    cftCount: meta.cftCount,
    useSig: meta.useSig,
    textLen,
    textHead
  };
}

export function isSettledPostUnchanged(cache, post, optionsSig, maxLoop = 0) {
  if (maxLoop > 0) {
    const dustCount = post[postPropDS];
    if (typeof dustCount !== 'number' || dustCount < maxLoop) {
      return { unchanged: false, snapshot: null };
    }
  }
  const prev = cache.get(post);
  if (!prev || prev.optionsSig !== optionsSig || prev.childCount !== post.childElementCount) {
    return { unchanged: false, snapshot: null };
  }

  const fast = captureFastPostMeta(post);
  if (
    prev.linkCount !== fast.linkCount ||
    prev.cftCount !== fast.cftCount ||
    prev.hrefSig !== fast.hrefSig ||
    prev.useSig !== fast.useSig
  ) {
    return { unchanged: false, snapshot: null };
  }

  const snapshot = capturePostSnapshot(post, fast);
  const unchanged = prev.textLen === snapshot.textLen && prev.textHead === snapshot.textHead;
  return { unchanged, snapshot };
}

export function recordSettledPost(cache, post, optionsSig, maxLoop = 0, snapshot = null) {
  if (maxLoop > 0) {
    const dustCount = post[postPropDS];
    if (typeof dustCount !== 'number' || dustCount < maxLoop) {
      return;
    }
  }
  const snap = snapshot || capturePostSnapshot(post);
  cache.set(post, {
    optionsSig,
    childCount: snap.childCount,
    linkCount: snap.linkCount,
    hrefSig: snap.hrefSig,
    cftCount: snap.cftCount,
    useSig: snap.useSig,
    textLen: snap.textLen,
    textHead: snap.textHead
  });
}
