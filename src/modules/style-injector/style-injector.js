import { generateRandomString, buildStylesheet } from '@/utils/index.js';
import { ICON_NEW_WINDOW_CLASS } from '@/constants/index.js';
import {
  getPostHideRules,
  getDialogRules,
  getToggleRules
} from '@/styles/index.js';

const POS_MAP = Object.freeze({
  '0': 'bottom-left',
  '1': 'top-right',
  '2': 'disabled',
});

function setAttributeIfChanged(el, name, value) {
  if (el && el.getAttribute(name) !== value) {
    el.setAttribute(name, value);
  }
}

export function addCSS(VARS, doc = document) {
  let elStylesheet;
  let isNewCSS = true;

  if (VARS.cssID !== '') {
    elStylesheet = doc.getElementById(VARS.cssID);
    if (elStylesheet) {
      isNewCSS = false;
    }
  }

  if (isNewCSS) {
    VARS.cssID = generateRandomString().toUpperCase();
    elStylesheet = doc.createElement('style');
    elStylesheet.setAttribute('type', 'text/css');
    elStylesheet.setAttribute('id', VARS.cssID);
    const head = doc.getElementsByTagName('head')[0];
    if (head) {
      head.appendChild(elStylesheet);
    }

    VARS.hideAtt = generateRandomString();
    VARS.hideWithNoCaptionAtt = generateRandomString();
    VARS.cssHideEl = generateRandomString();
    VARS.cssHideNumberOfShares = generateRandomString();
    VARS.showAtt = generateRandomString();
  }

  const rules = [
    ...getPostHideRules({
      hideAtt: VARS.hideAtt,
      hideWithNoCaptionAtt: VARS.hideWithNoCaptionAtt,
      showAtt: VARS.showAtt,
      cssHideNumberOfShares: VARS.cssHideNumberOfShares,
    }),
    ...getDialogRules({
      showAtt: VARS.showAtt,
      iconNewWindowClass: ICON_NEW_WINDOW_CLASS,
    }),
    ...getToggleRules({
      showAtt: VARS.showAtt,
    }),
  ];

  const cssText = buildStylesheet(rules, { merge: true });
  if (elStylesheet) {
    if (elStylesheet.childNodes.length === 1 && elStylesheet.firstChild?.data === cssText) {
      return;
    }
    if (elStylesheet.childNodes.length > 0) {
      elStylesheet.replaceChildren();
    }
    elStylesheet.appendChild(doc.createTextNode(cssText));
  }
}

export function addExtraCSS(VARS, masterKeyWords, doc = document) {
  let cmfBtnLocation = masterKeyWords?.defaults?.CMF_BTN_OPTION ?? '0';
  let cmfDlgLocation = masterKeyWords?.defaults?.CMF_DIALOG_OPTION ?? '0';

  if (VARS.Options && Object.prototype.hasOwnProperty.call(VARS.Options, 'CMF_BTN_OPTION')) {
    if (VARS.Options.CMF_BTN_OPTION.toString() !== '') {
      cmfBtnLocation = VARS.Options.CMF_BTN_OPTION;
    }
  }
  if (VARS.Options && Object.prototype.hasOwnProperty.call(VARS.Options, 'CMF_DIALOG_OPTION')) {
    if (VARS.Options.CMF_DIALOG_OPTION.toString() !== '') {
      cmfDlgLocation = VARS.Options.CMF_DIALOG_OPTION;
    }
  }
  cmfBtnLocation = cmfBtnLocation.toString();
  cmfDlgLocation = cmfDlgLocation.toString();

  const posValue = POS_MAP[cmfBtnLocation] || 'bottom-left';
  const dlgValue = cmfDlgLocation === '1' ? 'right' : 'left';

  setAttributeIfChanged(doc.querySelector('.fb-cmf-toggle'), 'data-cmf-pos', posValue);
  setAttributeIfChanged(doc.documentElement, 'data-cmf-pos', posValue);
  setAttributeIfChanged(doc.getElementById('fbcmf'), 'data-cmf-dlg', dlgValue);
}
