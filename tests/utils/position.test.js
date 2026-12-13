import { describe, test, expect } from 'bun:test';
import { BUTTON_POSITIONS, resolveButtonPosition } from '@/utils/position.js';

describe('utils/position', () => {
  test('exports frozen BUTTON_POSITIONS map', () => {
    expect(Object.isFrozen(BUTTON_POSITIONS)).toBe(true);
    expect(BUTTON_POSITIONS).toEqual({
      '0': 'bottom-left',
      '1': 'top-right',
      '2': 'disabled',
    });
  });

  test('prefers options.CMF_BTN_OPTION over defaults', () => {
    expect(resolveButtonPosition({ CMF_BTN_OPTION: '1' }, { CMF_BTN_OPTION: '0' })).toBe('top-right');
    expect(resolveButtonPosition({ CMF_BTN_OPTION: '2' }, { CMF_BTN_OPTION: '1' })).toBe('disabled');
    expect(resolveButtonPosition({ CMF_BTN_OPTION: '0' }, { CMF_BTN_OPTION: '1' })).toBe('bottom-left');
  });

  test('falls back to defaults when options.CMF_BTN_OPTION is empty string or missing', () => {
    expect(resolveButtonPosition({ CMF_BTN_OPTION: '' }, { CMF_BTN_OPTION: '1' })).toBe('top-right');
    expect(resolveButtonPosition({}, { CMF_BTN_OPTION: '2' })).toBe('disabled');
    expect(resolveButtonPosition(null, { CMF_BTN_OPTION: '1' })).toBe('top-right');
  });

  test('coerces numeric values such as 1 to top-right', () => {
    expect(resolveButtonPosition({ CMF_BTN_OPTION: 1 }, {})).toBe('top-right');
    expect(resolveButtonPosition({ CMF_BTN_OPTION: 2 }, {})).toBe('disabled');
    expect(resolveButtonPosition({}, { CMF_BTN_OPTION: 1 })).toBe('top-right');
  });

  test('returns bottom-left for unknown values or when both inputs are missing', () => {
    expect(resolveButtonPosition({ CMF_BTN_OPTION: '99' }, { CMF_BTN_OPTION: '1' })).toBe('bottom-left');
    expect(resolveButtonPosition(undefined, undefined)).toBe('bottom-left');
    expect(resolveButtonPosition({}, {})).toBe('bottom-left');
  });
});
