import { climbUpTheTree, sanitizeReason } from '@/utils/index.js';
import { mainColumnAtt, postAtt, postAttMPSkip } from '@/constants/index.js';
import { mp_doBlockingByBlockedText } from '@/modules/detection/index.js';
import { stampContainerClean } from '@/modules/dirty-checker/index.js';

export function mp_hideBox(box, reason, VARS) {
  box.setAttribute(VARS.hideWithNoCaptionAtt, '');
  box.setAttribute(postAtt, sanitizeReason(reason));
  if (VARS.Options?.VERBOSITY_DEBUG) {
    box.setAttribute(VARS.showAtt, '');
  }
}

export function mp_stopTrackingDirtIntoMyHouse(doc = typeof document !== 'undefined' ? document : null) {
  if (!doc) {
    return;
  }
  const collectionOfLinks = doc.querySelectorAll('a[href*="/?ref="]');
  for (let i = 0; i < collectionOfLinks.length; i++) {
    const trackingLink = collectionOfLinks[i];
    trackingLink.href = trackingLink.href.split('/?ref')[0];
  }
}

export function mp_hideSponsoredItems(VARS, KeyWords, doc = typeof document !== 'undefined' ? document : null) {
  if (!doc) {
    return;
  }
  const query = `div[${mainColumnAtt}] > div > div > div > div > div > div[style] > span`;
  const items = doc.querySelectorAll(query);
  for (let i = 0; i < items.length; i++) {
    const box = items[i].parentElement;
    if (!box) {
      continue;
    }
    const skipLen = box.getAttribute(postAttMPSkip);
    if (skipLen !== null && box.innerHTML.length === parseInt(skipLen, 10)) {
      continue;
    }
    mp_hideBox(box, KeyWords.SPONSORED, VARS);
  }
}

export function mopUpTheMarketplaceFeed({
  VARS,
  KeyWords,
  isTheHouseDirty,
  mp_isTheHouseDirty,
  doc = typeof document !== 'undefined' ? document : null
}, overrideDoc) {
  const actualDoc = overrideDoc || doc;
  const checkDirty = isTheHouseDirty || mp_isTheHouseDirty;
  const mainColumn = checkDirty ? checkDirty() : null;
  if (mainColumn === null) {
    return;
  }

  mp_stopTrackingDirtIntoMyHouse(actualDoc);

  const hideBoxFn = (box, reason) => mp_hideBox(box, reason, VARS);

  if (VARS.mpType === 'marketplace' || VARS.mpType === 'item') {
    if (VARS.Options?.MP_SPONSORED) {
      mp_hideSponsoredItems(VARS, KeyWords, actualDoc);

      const queryHeadings = `div:not([${postAtt}]) > a[href="/ads/about/?entry_product=ad_preferences"], div:not([${postAtt}]) > object > a[href="/ads/about/?entry_product=ad_preferences"]`;
      const headings = actualDoc ? actualDoc.querySelectorAll(queryHeadings) : [];

      let queryItems = `div[style]:not([${postAtt}]) > span > div:first-of-type > a:not([href*="marketplace"])`;
      let items = actualDoc ? actualDoc.querySelectorAll(queryItems) : [];
      if (items.length === 0 && actualDoc) {
        queryItems = `div[style]:not([${postAtt}]) > span > div:first-of-type > div > a:not([href*="marketplace"])`;
        items = actualDoc.querySelectorAll(queryItems);
      }

      if (headings.length > 0 && items.length > 0) {
        for (let i = 0; i < headings.length; i++) {
          if (headings[i].parentElement) {
            mp_hideBox(headings[i].parentElement, KeyWords.SPONSORED, VARS);
          }
        }
        for (let i = 0; i < items.length; i++) {
          const parentItem = climbUpTheTree(items[i], 4);
          if (parentItem) {
            mp_hideBox(parentItem, KeyWords.SPONSORED, VARS);
          }
        }
      }
    }

    if (VARS.Options?.MP_BLOCKED_ENABLED || VARS.Options?.GLOBAL_BLOCKED_ENABLED) {
      mp_doBlockingByBlockedText(VARS, hideBoxFn, actualDoc);
    }
  }

  if (VARS.mpType === 'item') {
    if (VARS.Options?.MP_SPONSORED) {
      const elDialog = actualDoc ? actualDoc.querySelector('div[role="dialog"]') : null;
      if (elDialog) {
        const elLink = elDialog.querySelector(`span h2 [href*="/ads/about/"]:not([${postAtt}])`);
        if (elLink) {
          const box = elLink.closest ? elLink.closest('h2')?.closest('span') : null;
          if (box) {
            mp_hideBox(box, KeyWords.SPONSORED, VARS);
          }
          elLink.setAttribute(postAtt, KeyWords.SPONSORED);
        }
      } else if (actualDoc) {
        const elLink = actualDoc.querySelector(`div[${mainColumnAtt}] span h2 [href*="/ads/about/"]:not([${postAtt}])`);
        if (elLink) {
          const box = elLink.closest ? elLink.closest('h2')?.closest('span') : null;
          if (box) {
            mp_hideBox(box, KeyWords.SPONSORED, VARS);
          }
          elLink.setAttribute(postAtt, KeyWords.SPONSORED);
        }
      }
    }
  } else if (VARS.mpType === 'category' || VARS.mpType === 'search') {
    if (VARS.Options?.MP_SPONSORED) {
      mp_hideSponsoredItems(VARS, KeyWords, actualDoc);
    }
    if (VARS.Options?.MP_BLOCKED_ENABLED || VARS.Options?.GLOBAL_BLOCKED_ENABLED) {
      mp_doBlockingByBlockedText(VARS, hideBoxFn, actualDoc);
    }
  }

  stampContainerClean(mainColumn);
  VARS.noChangeCounter = 0;
}
