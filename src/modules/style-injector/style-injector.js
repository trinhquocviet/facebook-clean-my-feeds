import {
  generateRandomString,
  buildStylesheet,
  resolveButtonPosition
} from '@/utils/index.js';
import { ICON_NEW_WINDOW_CLASS } from '@/constants/index.js';
import {
  getPostHideRules,
  getDialogRules,
  getToggleRules
} from '@/styles/index.js';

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
  const posValue = resolveButtonPosition(VARS?.Options, masterKeyWords?.defaults);

  setAttributeIfChanged(doc.querySelector('.fb-cmf-toggle'), 'data-cmf-pos', posValue);
  setAttributeIfChanged(doc.documentElement, 'data-cmf-pos', posValue);
}
