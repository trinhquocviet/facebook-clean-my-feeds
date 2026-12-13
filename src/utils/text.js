const NON_ASCII_RE = /[^\x00-\x7F]/;
const REGEX_CACHE_LIMIT = 500;
const compiledRegexCache = new Map();

function getCompiledRegex(pattern) {
  if (compiledRegexCache.has(pattern)) {
    return compiledRegexCache.get(pattern);
  }
  if (compiledRegexCache.size >= REGEX_CACHE_LIMIT) {
    compiledRegexCache.clear();
  }
  try {
    const compiled = new RegExp(pattern, 'i');
    compiledRegexCache.set(pattern, compiled);
    return compiled;
  } catch {
    compiledRegexCache.set(pattern, null);
    return null;
  }
}

export function cleanText(text) {
  if (typeof text !== 'string') {
    return '';
  }
  if (!NON_ASCII_RE.test(text)) {
    return text;
  }
  return text.normalize('NFKC');
}

export function sanitizeReason(reason) {
  if (typeof reason !== 'string') {
    return '';
  }
  return reason.replaceAll('"', '');
}

export function generateRandomString(length = 13) {
  if (typeof length !== 'number' || length < 1) {
    return '';
  }

  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const result = [chars.charAt(Math.floor(Math.random() * 52))];

  for (let i = 1; i < length; i++) {
    result.push(chars.charAt(Math.floor(Math.random() * 62)));
  }

  return result.join('');
}

export function findFirstMatch(targetText, searchTerms) {
  if ((typeof targetText !== 'string' && !Array.isArray(targetText)) || !Array.isArray(searchTerms)) {
    return '';
  }

  for (let i = 0; i < searchTerms.length; i++) {
    const term = searchTerms[i];
    if (typeof term === 'string' && targetText.includes(term)) {
      return term;
    }
  }

  return '';
}

export function findFirstMatchRegExp(targetText, patterns) {
  if (typeof targetText !== 'string' || !Array.isArray(patterns)) {
    return '';
  }

  for (const pattern of patterns) {
    if (typeof pattern !== 'string' || pattern.length === 0) {
      continue;
    }

    const regex = getCompiledRegex(pattern);
    if (regex && regex.test(targetText)) {
      return pattern;
    }
  }

  return '';
}
