import { findFirstMatch, findFirstMatchRegExp } from '@/utils/index.js';
import { postAtt } from '@/constants/index.js';
import { extractTextContent, mp_scanTreeForText } from './scanner.js';

const BLOCKS_QUERY_8 =
  'div[aria-posinset] > div > div > div > div > div > div > div > div, div[aria-describedby] > div > div > div > div > div > div > div > div';
const BLOCKS_QUERY_9 =
  'div[aria-posinset] > div > div > div > div > div > div > div > div > div, div[aria-describedby] > div > div > div > div > div > div > div > div > div';

const MP_ITEM_QUERIES = [
  `div[style]:not([${postAtt}]) > div > div > span > div > div > div > div > a[href*="/marketplace/item/"]`,
  `div[style]:not([${postAtt}]) > div > div > span > div > div > div > div > a[href*="/marketplace/np/item/"]`,
  `div[style]:not([${postAtt}]) > div > span > div > div > a[href*="/marketplace/item/"]`,
  `div[style]:not([${postAtt}]) > div > span > div > div > a[href*="/marketplace/np/item/"]`,
  `div[style]:not([${postAtt}]) > div > div > span > div > div > a[href*="/marketplace/item/"]`,
  `div[style]:not([${postAtt}]) > div > div > span > div > div > a[href*="/marketplace/np/item/"]`
];

let postBlocksCache = new WeakMap();

export function resetPostBlocksCache() {
  postBlocksCache = new WeakMap();
}

function hasActiveFilter(enabled, terms) {
  return Boolean(enabled && Array.isArray(terms) && terms.length > 0);
}

export function getPostBlocks(post) {
  let blocks = postBlocksCache.get(post);
  if (blocks !== undefined) {
    return blocks;
  }
  blocks = post.querySelectorAll(BLOCKS_QUERY_8);
  if (blocks.length <= 1) {
    blocks = post.querySelectorAll(BLOCKS_QUERY_9);
  }
  postBlocksCache.set(post, blocks);
  return blocks;
}

export function isGloballyBlockedText(postTexts, VARS) {
  if (!VARS?.Options?.GLOBAL_BLOCKED_ENABLED) {
    return '';
  }
  if (VARS.Options.GLOBAL_BLOCKED_RE) {
    return findFirstMatchRegExp(postTexts, VARS.Filters.GLOBAL_BLOCKED_TEXT_LC);
  }
  return findFirstMatch(postTexts, VARS.Filters.GLOBAL_BLOCKED_TEXT_LC);
}

function matchFeedBlockedText(post, getBlocksOrSelector, maxBlocks, feedEnabled, feedIsRe, feedTerms, VARS, doc) {
  const hasFeedFilter = hasActiveFilter(feedEnabled, feedTerms);
  const hasGlobalFilter = hasActiveFilter(VARS?.Options?.GLOBAL_BLOCKED_ENABLED, VARS?.Filters?.GLOBAL_BLOCKED_TEXT_LC);
  if (!hasFeedFilter && !hasGlobalFilter) {
    return '';
  }

  const blocksOrSelector = typeof getBlocksOrSelector === 'function' ? getBlocksOrSelector(post) : getBlocksOrSelector;
  const postTexts = extractTextContent(post, blocksOrSelector, maxBlocks, doc).join(' ').toLowerCase();

  if (hasFeedFilter) {
    const blockedText = feedIsRe
      ? findFirstMatchRegExp(postTexts, feedTerms)
      : findFirstMatch(postTexts, feedTerms);
    if (blockedText.length > 0) {
      return blockedText;
    }
  }

  return hasGlobalFilter ? isGloballyBlockedText(postTexts, VARS) : '';
}

export function nf_isBlockedText(post, VARS, doc = document) {
  return matchFeedBlockedText(
    post,
    getPostBlocks,
    3,
    VARS?.Options?.NF_BLOCKED_ENABLED,
    VARS?.Options?.NF_BLOCKED_RE,
    VARS?.Filters?.NF_BLOCKED_TEXT_LC,
    VARS,
    doc
  );
}

export function gf_isBlockedText(post, VARS, doc = document) {
  return matchFeedBlockedText(
    post,
    getPostBlocks,
    3,
    VARS?.Options?.GF_BLOCKED_ENABLED,
    VARS?.Options?.GF_BLOCKED_RE,
    VARS?.Filters?.GF_BLOCKED_TEXT_LC,
    VARS,
    doc
  );
}

export function vf_isBlockedText(post, queryBlocks, VARS, doc = document) {
  return matchFeedBlockedText(
    post,
    queryBlocks,
    1,
    VARS?.Options?.VF_BLOCKED_ENABLED,
    VARS?.Options?.VF_BLOCKED_RE,
    VARS?.Filters?.VF_BLOCKED_TEXT_LC,
    VARS,
    doc
  );
}

export function pp_isBlockedText(post, VARS, doc = document) {
  return matchFeedBlockedText(
    post,
    getPostBlocks,
    3,
    VARS?.Options?.PP_BLOCKED_ENABLED,
    VARS?.Options?.PP_BLOCKED_RE,
    VARS?.Filters?.PP_BLOCKED_TEXT_LC,
    VARS,
    doc
  );
}

export function mp_doBlockingByBlockedText(VARS, mp_hideBox, doc = document) {
  let items = [];
  for (let i = 0; i < MP_ITEM_QUERIES.length; i++) {
    items = doc.querySelectorAll(MP_ITEM_QUERIES[i]);
    if (items.length > 0) {
      break;
    }
  }

  const hasPriceFilter = (VARS?.Filters?.MP_BLOCKED_TEXT_LC?.length ?? 0) > 0;
  const hasDescFilter = (VARS?.Filters?.MP_BLOCKED_TEXT_DESCRIPTION_LC?.length ?? 0) > 0;
  const hasGlobalFilter = hasActiveFilter(
    VARS?.Options?.GLOBAL_BLOCKED_ENABLED,
    VARS?.Filters?.GLOBAL_BLOCKED_TEXT_LC
  );

  for (const item of items) {
    const box = item.closest ? item.closest('div[style]') : null;
    if (!box) {
      continue;
    }

    const blocksOfText = item.querySelectorAll(':scope > div > div:nth-of-type(2) > div');
    if (blocksOfText.length === 0) {
      continue;
    }

    const scannedBlocks = new Array(blocksOfText.length);
    const joinedBlocks = new Array(blocksOfText.length);
    const getScannedBlock = (index) => {
      if (scannedBlocks[index] === undefined) {
        scannedBlocks[index] = mp_scanTreeForText(blocksOfText[index], doc);
      }
      return scannedBlocks[index];
    };
    const getJoinedBlock = (index) => {
      if (joinedBlocks[index] === undefined) {
        joinedBlocks[index] = getScannedBlock(index).join(' ');
      }
      return joinedBlocks[index];
    };

    let blockedTextPrices = '';
    if (hasPriceFilter) {
      blockedTextPrices = findFirstMatch(getScannedBlock(0), VARS.Filters.MP_BLOCKED_TEXT_LC);
    }

    let blockedTextDescription = '';
    if (!blockedTextPrices && hasDescFilter) {
      for (let i = 1; i < blocksOfText.length; i++) {
        const descriptionText = getJoinedBlock(i);
        const matched = VARS.Options.MP_BLOCKED_RE
          ? findFirstMatchRegExp(descriptionText, VARS.Filters.MP_BLOCKED_TEXT_DESCRIPTION_LC)
          : findFirstMatch(descriptionText, VARS.Filters.MP_BLOCKED_TEXT_DESCRIPTION_LC);
        if (matched.length > 0) {
          blockedTextDescription = matched;
          break;
        }
      }
    }

    if (!blockedTextPrices && !blockedTextDescription && hasGlobalFilter) {
      for (let i = 0; i < blocksOfText.length; i++) {
        const match = isGloballyBlockedText(getJoinedBlock(i), VARS);
        if (match.length > 0) {
          blockedTextDescription = match;
          break;
        }
      }
    }

    if (blockedTextPrices.length > 0) {
      mp_hideBox(box, blockedTextPrices);
    } else if (blockedTextDescription.length > 0) {
      mp_hideBox(box, blockedTextDescription);
    } else {
      box.setAttribute(postAtt, '');
    }
  }
}
