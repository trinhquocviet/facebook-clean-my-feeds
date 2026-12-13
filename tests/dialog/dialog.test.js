import { describe, test, expect, beforeEach, afterEach, afterAll, spyOn } from 'bun:test';
import {
  checkInputNumber,
  getLanguagesComponent,
  createSingleCB,
  createRB,
  createCheckboxAndInput,
  createSection,
  createFilterPanel,
  createNote,
} from '@/modules/dialog/components.js';
import { createToggleButton, bindSectionEvents } from '@/modules/dialog/toggle.js';
import { updateDialog } from '@/modules/dialog/updateDialog.js';
import { buildMoppingDialog, bindDialogKeys } from '@/modules/dialog/index.js';
import { saveUserOptions, exportUserOptions, importUserOptions, resetUserOptions } from '@/modules/dialog/actions.js';
import { createSharedDom, installGlobalDom } from '../shared/happy-dom.js';

const dom = createSharedDom();

afterAll(() => {
  dom.cleanup();
});

describe('modules/dialog/components', () => {
  describe('checkInputNumber', () => {
    test('returns true for empty string', () => {
      const event = { target: { value: '' } };
      expect(checkInputNumber(event)).toBe(true);
    });

    test('extracts digits and converts to integer', () => {
      const event = { target: { value: '123abc456' } };
      checkInputNumber(event);
      expect(event.target.value).toBe(123456);
    });

    test('sets empty string if no digits found', () => {
      const event = { target: { value: 'abc' } };
      checkInputNumber(event);
      expect(event.target.value).toBe('');
    });
  });

  describe('DOM builders', () => {
    let restoreGlobals;

    beforeEach(() => {
      dom.reset();
      restoreGlobals = installGlobalDom(dom);
    });

    afterEach(() => {
      restoreGlobals?.();
    });

    test('createSingleCB builds label containing text span and checkbox', () => {
      const mockCtx = {
        VARS: { Options: { NF_SPONSORED: true } },
        KeyWords: { SPONSORED: 'Sponsored', NF_SPONSORED: 'Sponsored' }
      };
      const result = createSingleCB('NF_SPONSORED', mockCtx);
      expect(result.tagName).toBe('LABEL');
      expect(result.className).toContain('cmf-row');
      expect(result.children.length).toBe(2);
      const span = result.children[0];
      const cb = result.children[1];
      expect(span.textContent).toBe('Sponsored');
      expect(cb.type).toBe('checkbox');
      expect(cb.name).toBe('NF_SPONSORED');
      expect(cb.checked).toBe(true);
    });

    test('createSingleCB supports readOnly mode', () => {
      const mockCtx = {
        VARS: { Options: { NF_SPONSORED: false } },
        KeyWords: { SPONSORED: 'Sponsored' }
      };
      const result = createSingleCB('NF_SPONSORED', mockCtx, true);
      expect(result.tagName).toBe('LABEL');
      expect(result.className).toContain('cmf-row--locked');
      const cb = result.children[1];
      expect(cb.checked).toBe(true);
      expect(cb.disabled).toBe(true);
    });

    test('createRB builds label with radio button', () => {
      const mockCtx = {
        VARS: { Options: { VERBOSITY_LEVEL: '1' } }
      };
      const result = createRB('VERBOSITY_LEVEL', '1', 'Detailed', mockCtx);
      expect(result.tagName).toBe('LABEL');
      expect(result.className).toContain('cmf-row');
      const span = result.children[0];
      const rb = result.children[1];
      expect(span.textContent).toBe('Detailed');
      expect(rb.type).toBe('radio');
      expect(rb.value).toBe('1');
      expect(rb.checked).toBe(true);
    });

    test('createCheckboxAndInput builds split row with checkbox and number text input', () => {
      const mockCtx = {
        VARS: { Options: { NF_LIKES_MAXIMUM: true, NF_LIKES_MAXIMUM_COUNT: '500' } },
        KeyWords: { NF_LIKES_MAXIMUM: 'Max likes' }
      };
      const result = createCheckboxAndInput('NF_LIKES_MAXIMUM', 'NF_LIKES_MAXIMUM_COUNT', mockCtx);
      expect(result.tagName).toBe('DIV');
      expect(result.className).toContain('cmf-row--split');
      expect(result.children.length).toBe(2);
      const lead = result.children[0];
      const input = result.children[1];
      expect(lead.tagName).toBe('LABEL');
      expect(input.tagName).toBe('INPUT');
      expect(input.type).toBe('text');
      expect(input.value).toBe('500');
    });

    test('createSection builds details element with summary and rows container', () => {
      const mockCtx = { VARS: { iconChevron: '<svg></svg>' } };
      const { section, rows } = createSection('NF', 'News Feed', mockCtx);
      expect(section.tagName).toBe('DETAILS');
      expect(section.className).toBe('cmf-section');
      expect(section.children[0].tagName).toBe('SUMMARY');
      expect(rows.className).toBe('cmf-section__rows');
    });

    test('createFilterPanel builds filter panel with toggle and regex flags', () => {
      const mockCtx = {
        VARS: { Options: { NF_BLOCKED_ENABLED: true, NF_BLOCKED_RE: false, NF_BLOCKED_TEXT: 'cat¦¦dog' }, SEP: '¦¦' },
        KeyWords: { DLG_BLOCK_TEXT_FILTER_TITLE: 'Keywords', DLG_FILTER_ENABLED: 'Enabled', DLG_FILTER_REGEX: 'RegEx' }
      };
      const panel = createFilterPanel('NF', [{ name: 'NF_BLOCKED_TEXT' }], mockCtx);
      expect(panel.tagName).toBe('DIV');
      expect(panel.className).toBe('cmf-filter');
      expect(panel.children.length).toBe(2);
    });

    test('createFilterPanel builds labeled textareas with titles for Marketplace dual fields', () => {
      const mockCtx = {
        VARS: {
          Options: {
            MP_BLOCKED_TEXT: '100\n200',
            MP_BLOCKED_TEXT_DESCRIPTION: 'scam',
          },
          SEP: '\n',
        },
        KeyWords: {
          DLG_BLOCK_TEXT_FILTER_TITLE: 'Text filter',
          DLG_FILTER_ENABLED: 'Enabled',
          DLG_FILTER_REGEX: 'RegEx',
          DLG_MP_PRICES: 'Prices',
          DLG_MP_DESCRIPTION: 'Description',
        },
      };
      const fields = [
        { name: 'MP_BLOCKED_TEXT', labelKey: 'DLG_MP_PRICES', rows: 2 },
        { name: 'MP_BLOCKED_TEXT_DESCRIPTION', labelKey: 'DLG_MP_DESCRIPTION', rows: 2 },
      ];
      const panel = createFilterPanel('MP', fields, mockCtx);
      expect(panel.children.length).toBe(3);

      const priceField = panel.children[1];
      expect(priceField.className).toBe('cmf-field');
      const priceLabel = priceField.children[0];
      const priceTextarea = priceField.children[1];
      expect(priceLabel.textContent).toBe('Prices');
      expect(priceTextarea.title).toBe('Prices');
      expect(priceTextarea.getAttribute('aria-label')).toBe('Prices');
      expect(priceTextarea.name).toBe('MP_BLOCKED_TEXT');

      const descField = panel.children[2];
      expect(descField.className).toBe('cmf-field');
      const descLabel = descField.children[0];
      const descTextarea = descField.children[1];
      expect(descLabel.textContent).toBe('Description');
      expect(descTextarea.title).toBe('Description');
      expect(descTextarea.getAttribute('aria-label')).toBe('Description');
      expect(descTextarea.name).toBe('MP_BLOCKED_TEXT_DESCRIPTION');
    });

    test('createNote builds static note div', () => {
      const note = createNote('Test note', 'cmf-tips');
      expect(note.tagName).toBe('DIV');
      expect(note.className).toBe('cmf-tips');
      expect(note.textContent).toBe('Test note');
    });

    test('getLanguagesComponent creates select element with supported languages', () => {
      const mockCtx = {
        VARS: { language: 'en' },
        getSupportedLanguages: () => [
          { code: 'en', name: 'English', direction: 'ltr' },
          { code: 'vi', name: 'Tiếng Việt', direction: 'ltr' },
        ],
      };
      const select = getLanguagesComponent(mockCtx);
      expect(select.tagName).toBe('SELECT');
      expect(select.name).toBe('CMF_DIALOG_LANGUAGE');
      expect(select.children.length).toBe(2);
      expect(select.children[0].value).toBe('en');
      expect(select.children[0].textContent).toBe('English');
      expect(select.children[0].hasAttribute('selected')).toBe(true);
    });
  });
});

describe('modules/dialog/actions', () => {
  let restoreGlobals;

  beforeEach(() => {
    dom.reset();
    restoreGlobals = installGlobalDom(dom);
  });

  afterEach(() => {
    restoreGlobals?.();
  });

  test('exports action functions', () => {
    expect(typeof saveUserOptions).toBe('function');
    expect(typeof exportUserOptions).toBe('function');
    expect(typeof importUserOptions).toBe('function');
    expect(typeof resetUserOptions).toBe('function');
  });

  test('exportUserOptions creates download anchor and clicks it', () => {
    const urlSpy = spyOn(dom.window.URL, 'createObjectURL').mockReturnValue('blob:mock-url');
    const clickSpy = spyOn(dom.window.HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const removeSpy = spyOn(dom.window.HTMLAnchorElement.prototype, 'remove').mockImplementation(() => {});

    try {
      const mockCtx = {
        VARS: { Options: { NF_SPONSORED: true } }
      };
      exportUserOptions(mockCtx);
      expect(urlSpy).toHaveBeenCalledTimes(1);
      expect(clickSpy).toHaveBeenCalledTimes(1);
      expect(removeSpy).toHaveBeenCalledTimes(1);
    } finally {
      urlSpy.mockRestore();
      clickSpy.mockRestore();
      removeSpy.mockRestore();
    }
  });
});

describe('modules/dialog/index', () => {
  test('exports buildMoppingDialog function', () => {
    expect(typeof buildMoppingDialog).toBe('function');
  });

  test('exports bindDialogKeys function', () => {
    expect(typeof bindDialogKeys).toBe('function');
  });
});

describe('modules/dialog/createDialog schema', () => {
  let restoreGlobals;

  beforeEach(() => {
    dom.reset();
    restoreGlobals = installGlobalDom(dom);
  });

  afterEach(() => {
    restoreGlobals?.();
  });

  test('includes GLOBAL section in SECTIONS', async () => {
    const { SECTIONS } = await import('@/modules/dialog/createDialog.js');
    const globalSection = SECTIONS.find((s) => s.key === 'GLOBAL');
    expect(globalSection).toBeDefined();
    expect(globalSection.titleKey).toBe('DLG_GLOBAL');
    expect(globalSection.filter).toEqual([{ name: 'GLOBAL_BLOCKED_TEXT' }]);
  });

  test('omits OTHER section and renders no OTHER_INFO checkboxes', async () => {
    const { SECTIONS, createDialog } = await import('@/modules/dialog/createDialog.js');
    const { getTranslation, getSupportedLanguages, masterKeyWords } = await import('@/i18n/index.js');

    expect(SECTIONS.find((s) => s.key === 'OTHER')).toBeUndefined();

    createDialog(false, {
      VARS: {
        language: 'en',
        Options: { ...masterKeyWords.defaults },
        SEP: '¦¦',
      },
      KeyWords: getTranslation('en'),
      masterKeyWords,
      getSupportedLanguages,
      toggleDialog: () => {},
      cloneKeywords: () => {},
    });

    expect(dom.document.querySelector('[data-cmf-section="NF"]')).not.toBeNull();
    expect(dom.document.querySelector('input[name="NF_SPONSORED"]')).not.toBeNull();
    expect(dom.document.querySelector('[data-cmf-section="OTHER"]')).toBeNull();
    expect(dom.document.querySelector('input[name^="OTHER_INFO"]')).toBeNull();
  });
});

describe('modules/dialog/toggle', () => {
  let restoreGlobals;

  beforeEach(() => {
    dom.reset();
    restoreGlobals = installGlobalDom(dom);
  });

  afterEach(() => {
    restoreGlobals?.();
  });

  test('createToggleButton creates and appends toggle button to document.body', () => {
    const mockCtx = {
      VARS: {
        logoHTML: '<svg id="logo"></svg>',
        Options: { CMF_BTN_OPTION: '1' },
      },
      KeyWords: { DLG_TITLE: 'Clean my feeds' },
      toggleDialog: () => {},
    };
    createToggleButton(mockCtx);
    expect(mockCtx.VARS.btnToggleEl).toBeDefined();
    expect(mockCtx.VARS.btnToggleEl.id).toBe('fbcmfToggle');
    expect(mockCtx.VARS.btnToggleEl.className).toBe('fb-cmf-toggle fb-cmf-icon');
    expect(mockCtx.VARS.btnToggleEl.title).toBe('Clean my feeds');
    expect(mockCtx.VARS.btnToggleEl.getAttribute('data-cmf-pos')).toBe('top-right');
    expect(dom.document.body.contains(mockCtx.VARS.btnToggleEl)).toBe(true);
  });

  test('bindSectionEvents wires section open states based on defaultOpenKey', () => {
    dom.setHTML('<div id="fbcmf"><details class="cmf-section" data-cmf-section="NF"></details></div>');
    const section = dom.document.querySelector('.cmf-section');
    bindSectionEvents({});
    expect(section.open).toBe(true);
  });
});

describe('modules/dialog/updateDialog', () => {
  let restoreGlobals;

  beforeEach(() => {
    dom.reset();
    restoreGlobals = installGlobalDom(dom);
  });

  afterEach(() => {
    restoreGlobals?.();
  });

  test('updateDialog synchronizes inputs with VARS.Options', () => {
    dom.setHTML(`
      <div id="fbcmf">
        <div class="content">
          <input type="checkbox" name="NF_SPONSORED" cbtype="T" />
          <textarea name="NF_BLOCKED_TEXT"></textarea>
        </div>
      </div>
    `);

    const mockCtx = {
      VARS: {
        Options: {
          NF_SPONSORED: true,
          NF_BLOCKED_TEXT: 'bad¦¦ugly',
        },
        SEP: '¦¦',
      },
    };

    updateDialog(mockCtx);
    expect(dom.document.querySelector('input[name="NF_SPONSORED"]').checked).toBe(true);
    expect(dom.document.querySelector('textarea[name="NF_BLOCKED_TEXT"]').value).toBe('bad\nugly');
  });
});
