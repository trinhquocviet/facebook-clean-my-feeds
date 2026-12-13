import { postPropDS } from '@/constants/index.js';

export function buildCleanerOptionsSignature(VARS) {
  try {
    const opts = VARS?.Options;
    const filters = VARS?.Filters;
    const lang = VARS?.language || '';
    return `${lang}|${opts ? JSON.stringify(opts) : ''}|${filters ? JSON.stringify(filters) : ''}|${VARS?.hideAnInfoBox ? 1 : 0}`;
  } catch {
    return `${Date.now()}`;
  }
}

export function isSettledPostUnchanged(cache, post, optionsSig, maxLoop = 0) {
  if (maxLoop > 0) {
    const dustCount = post[postPropDS];
    if (typeof dustCount !== 'number' || dustCount < maxLoop) {
      return false;
    }
  }
  const prev = cache.get(post);
  if (!prev) {
    return false;
  }
  return (
    prev.optionsSig === optionsSig &&
    prev.childCount === post.childElementCount &&
    prev.textLen === (post.textContent?.length ?? 0)
  );
}

export function recordSettledPost(cache, post, optionsSig, maxLoop = 0) {
  if (maxLoop > 0) {
    const dustCount = post[postPropDS];
    if (typeof dustCount !== 'number' || dustCount < maxLoop) {
      return;
    }
  }
  cache.set(post, {
    optionsSig,
    childCount: post.childElementCount,
    textLen: post.textContent?.length ?? 0
  });
}
