function normalizeStyles(styles) {
  if (typeof styles === 'string') {
    return styles.indexOf('\n') === -1
      ? styles.trim()
      : styles.replace(/\s*\n\s*/g, ' ').trim();
  }
  if (typeof styles === 'object' && styles !== null) {
    return objectToCss(styles);
  }
  return '';
}

export function objectToCss(styles) {
  if (!styles) return '';
  if (typeof styles === 'string') {
    return normalizeStyles(styles);
  }
  if (typeof styles !== 'object') return '';

  const parts = [];
  for (const [key, val] of Object.entries(styles)) {
    if (val === undefined || val === null || val === '') continue;
    const prop = key.startsWith('--')
      ? key
      : key.replace(/[A-Z]/g, (match) => `-${match.toLowerCase()}`);
    parts.push(`${prop}: ${val};`);
  }
  return parts.join(' ');
}

export function compileRules(rules) {
  if (!Array.isArray(rules)) return [];
  return rules
    .filter((rule) => rule && typeof rule.selector === 'string')
    .map((rule) => {
      const styles = normalizeStyles(rule.styles);
      return styles === rule.styles ? rule : { ...rule, styles };
    });
}

export function buildStylesheet(rules, { merge = false } = {}) {
  if (!Array.isArray(rules) || rules.length === 0) {
    return '';
  }

  if (merge) {
    const map = new Map();
    for (const rule of rules) {
      if (!rule || typeof rule.selector !== 'string') continue;
      const key = rule.selector.trim();
      const val = normalizeStyles(rule.styles);
      if (key.length === 0 || val.length === 0) continue;
      const existing = map.get(key) || '';
      map.set(key, existing ? `${existing} ${val}` : val);
    }
    const parts = [];
    for (const [sel, styles] of map) {
      parts.push(`${sel} { ${styles} }`);
    }
    return parts.join('\n');
  }

  const parts = [];
  for (const rule of rules) {
    if (!rule || typeof rule.selector !== 'string') continue;
    const key = rule.selector.trim();
    const val = normalizeStyles(rule.styles);
    if (key.length > 0 && val.length > 0) {
      parts.push(`${key} { ${val} }`);
    }
  }
  return parts.join('\n');
}
