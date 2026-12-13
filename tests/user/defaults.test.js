import { describe, it, expect } from 'bun:test';
import { resolveLanguage, applyDefaultOptions } from '@/modules/user/defaults.js';
import { masterKeyWords } from '@/i18n/index.js';

describe('modules/user/defaults', () => {
  describe('resolveLanguage', () => {
    const translations = {
      en: { NAME: 'English' },
      vi: { NAME: 'Tiếng Việt' },
      de: { NAME: 'Deutsch' },
    };

    it('returns stored language if valid in translations table', () => {
      expect(resolveLanguage('vi', 'en', translations)).toBe('vi');
      expect(resolveLanguage('de', 'vi', translations)).toBe('de');
    });

    it('falls back to document language if stored language is missing or unsupported', () => {
      expect(resolveLanguage(undefined, 'vi', translations)).toBe('vi');
      expect(resolveLanguage('', 'de', translations)).toBe('de');
      expect(resolveLanguage('unsupported_lang', 'vi', translations)).toBe('vi');
    });

    it('falls back to default fallback language ("en") if neither is supported', () => {
      expect(resolveLanguage('unknown1', 'unknown2', translations, 'en')).toBe('en');
      expect(resolveLanguage(undefined, undefined, translations, 'en')).toBe('en');
    });
  });

  describe('applyDefaultOptions', () => {
    it('populates missing defaults and flags changed as true for empty options', () => {
      const { options, changed } = applyDefaultOptions({}, masterKeyWords.defaults);

      expect(changed).toBe(true);

      // Sponsored flags
      expect(options.NF_SPONSORED).toBe(true);
      expect(options.GF_SPONSORED).toBe(true);
      expect(options.VF_SPONSORED).toBe(true);
      expect(options.MP_SPONSORED).toBe(true);

      // Text fields
      expect(options.GLOBAL_BLOCKED_TEXT).toBe('');
      expect(options.NF_BLOCKED_TEXT).toBe('');
      expect(options.GF_BLOCKED_TEXT).toBe('');
      expect(options.VF_BLOCKED_TEXT).toBe('');
      expect(options.MP_BLOCKED_TEXT).toBe('');
      expect(options.MP_BLOCKED_TEXT_DESCRIPTION).toBe('');
      expect(options.PP_BLOCKED_TEXT).toBe('');
      expect(options.NF_LIKES_MAXIMUM_COUNT).toBe('');

      // Verbosity
      expect(options.VERBOSITY_LEVEL).toBe('1');
      expect(options.VERBOSITY_DEBUG).toBe(false);
      expect(options.DLG_VERBOSITY).toBeUndefined();
    });

    it('preserves existing options and marks changed as false when all keys present', () => {
      const initial = {
        ...masterKeyWords.defaults,
        NF_SPONSORED: false,
        GF_SPONSORED: false,
        VF_SPONSORED: false,
        MP_SPONSORED: false,
        VERBOSITY_LEVEL: '2',
        VERBOSITY_DEBUG: true,
        GLOBAL_BLOCKED_TEXT: '',
        NF_BLOCKED_TEXT: 'spam',
        GF_BLOCKED_TEXT: 'ads',
        VF_BLOCKED_TEXT: '',
        MP_BLOCKED_TEXT: 'free',
        MP_BLOCKED_TEXT_DESCRIPTION: 'shipping',
        PP_BLOCKED_TEXT: '',
        NF_LIKES_MAXIMUM_COUNT: '500',
      };

      const { options, changed } = applyDefaultOptions(initial, masterKeyWords.defaults);

      expect(changed).toBe(false);
      expect(options.NF_SPONSORED).toBe(false);
      expect(options.VERBOSITY_LEVEL).toBe('2');
      expect(options.VERBOSITY_DEBUG).toBe(true);
      expect(options.NF_BLOCKED_TEXT).toBe('spam');
      expect(options.DLG_VERBOSITY).toBeUndefined();
    });

    it('prunes obsolete keys and marks changed as true when present', () => {
      const base = applyDefaultOptions({}, masterKeyWords.defaults).options;
      const withObsolete = {
        ...base,
        CMF_DIALOG_OPTION: '1',
        GF_PAID_PARTNERSHIP: true,
      };

      const { options, changed } = applyDefaultOptions(withObsolete, masterKeyWords.defaults);

      expect(changed).toBe(true);
      expect(options.CMF_DIALOG_OPTION).toBeUndefined();
      expect(options.GF_PAID_PARTNERSHIP).toBeUndefined();

      const rerun = applyDefaultOptions(options, masterKeyWords.defaults);
      expect(rerun.changed).toBe(false);
    });

    it('prunes retired OTHER_INFO_BOX_* options from stored settings', () => {
      const base = applyDefaultOptions({}, masterKeyWords.defaults).options;
      const withInfoBoxes = {
        ...base,
        OTHER_INFO_BOX_CORONAVIRUS: true,
        OTHER_INFO_BOX_CLIMATE_SCIENCE: false,
        OTHER_INFO_BOX_SUBSCRIBE: true,
      };

      const { options, changed } = applyDefaultOptions(withInfoBoxes, masterKeyWords.defaults);

      expect(changed).toBe(true);
      expect(options.OTHER_INFO_BOX_CORONAVIRUS).toBeUndefined();
      expect(options.OTHER_INFO_BOX_CLIMATE_SCIENCE).toBeUndefined();
      expect(options.OTHER_INFO_BOX_SUBSCRIBE).toBeUndefined();
      expect(applyDefaultOptions(options, masterKeyWords.defaults).changed).toBe(false);
    });

    it('returns only options and changed, with no info-box rollup flag', () => {
      const result = applyDefaultOptions({}, masterKeyWords.defaults);
      expect(Object.keys(result).sort()).toEqual(['changed', 'options']);
      expect(Object.keys(result.options).some((key) => key.startsWith('OTHER_INFO'))).toBe(false);
    });
  });
});
