const hasKey = (obj, key) => Boolean(obj && Object.prototype.hasOwnProperty.call(obj, key));

const SPONSORED_KEYS = ['NF_SPONSORED', 'GF_SPONSORED', 'VF_SPONSORED', 'MP_SPONSORED'];

const STRING_DEFAULT_KEYS = [
  'GLOBAL_BLOCKED_TEXT',
  'NF_BLOCKED_TEXT',
  'GF_BLOCKED_TEXT',
  'VF_BLOCKED_TEXT',
  'MP_BLOCKED_TEXT',
  'MP_BLOCKED_TEXT_DESCRIPTION',
  'PP_BLOCKED_TEXT',
  'NF_LIKES_MAXIMUM_COUNT',
];

export const OBSOLETE_KEYS = Object.freeze([
  'CMF_DIALOG_OPTION',
  'GF_PAID_PARTNERSHIP',
]);

export function resolveLanguage(storedLang, docLang, translations = {}, fallback = 'en') {
  if (hasKey(translations, storedLang)) {
    return storedLang;
  }
  if (hasKey(translations, docLang)) {
    return docLang;
  }
  return fallback;
}

function pruneObsoleteKeys(options) {
  let changed = false;
  for (const key of OBSOLETE_KEYS) {
    if (hasKey(options, key)) {
      delete options[key];
      changed = true;
    }
  }
  return changed;
}

function applySponsoredDefaults(options, defaults) {
  let changed = false;
  const sponsoredDefault = defaults['SPONSORED'] ?? true;
  for (const key of SPONSORED_KEYS) {
    if (!hasKey(options, key)) {
      options[key] = sponsoredDefault;
      changed = true;
    }
  }
  return changed;
}

function applyCanonicalDefaults(options, defaults) {
  let changed = false;
  for (const [key, value] of Object.entries(defaults)) {
    if (key === 'SPONSORED') {
      continue;
    }
    if (!hasKey(options, key)) {
      options[key] = value;
      changed = true;
    }
  }
  return changed;
}

function applyStringDefaults(options) {
  let changed = false;
  for (const key of STRING_DEFAULT_KEYS) {
    if (!hasKey(options, key)) {
      options[key] = '';
      changed = true;
    }
  }
  return changed;
}

function applyDebugDefault(options, defaults) {
  if (
    !hasKey(options, 'VERBOSITY_DEBUG') ||
    options.VERBOSITY_DEBUG === undefined ||
    options.VERBOSITY_DEBUG.toString() === ''
  ) {
    options.VERBOSITY_DEBUG = defaults.VERBOSITY_DEBUG ?? false;
    return true;
  }
  return false;
}

function computeHideInfoBox(options) {
  for (const [key, val] of Object.entries(options)) {
    if (key.startsWith('OTHER_INFO') && Boolean(val)) {
      return true;
    }
  }
  return false;
}

export function applyDefaultOptions(rawOptions = {}, defaults = {}) {
  const options = { ...rawOptions };
  let changed = false;

  changed = pruneObsoleteKeys(options) || changed;
  changed = applySponsoredDefaults(options, defaults) || changed;
  changed = applyCanonicalDefaults(options, defaults) || changed;
  changed = applyStringDefaults(options) || changed;
  changed = applyDebugDefault(options, defaults) || changed;

  const hideAnInfoBox = computeHideInfoBox(options);

  return {
    options,
    changed,
    hideAnInfoBox,
  };
}
