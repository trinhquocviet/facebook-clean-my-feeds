import { findFirstMatch, findFirstMatchRegExp } from '@/utils/index.js';
import { postAtt, postAttMPSkip } from '@/constants/index.js';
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

function hasActiveFilter(enabled, terms) {
  return Boolean(enabled && Array.isArray(terms) && terms.length > 0);
}

function getBlocksQuery(post) {
  const blocks = post.querySelectorAll(BLOCKS_QUERY_8);
  return blocks.length <= 1 ? BLOCKS_QUERY_9 : BLOCKS_QUERY_8;
}

export function getPostBlocks(post) {
  const blocks = post.querySelectorAll(BLOCKS_QUERY_8);
  if (blocks.length <= 1) {
    return post.querySelectorAll(BLOCKS_QUERY_9);
  }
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

export function nf_getBlocksQuery(post) {
  return getBlocksQuery(post);
}

export function gf_getBlocksQuery(post) {
  return getBlocksQuery(post);
}

export function nf_isBlockedText(post, VARS, doc = document) {
  const hasFeedFilter = hasActiveFilter(VARS?.Options?.NF_BLOCKED_ENABLED, VARS?.Filters?.NF_BLOCKED_TEXT_LC);
  const hasGlobalFilter = hasActiveFilter(VARS?.Options?.GLOBAL_BLOCKED_ENABLED, VARS?.Filters?.GLOBAL_BLOCKED_TEXT_LC);
  if (!hasFeedFilter && !hasGlobalFilter) {
    return '';
  }

  const postTexts = extractTextContent(post, getPostBlocks(post), 3, doc).join(' ').toLowerCase();

  if (hasFeedFilter) {
    const blockedText = VARS.Options.NF_BLOCKED_RE
      ? findFirstMatchRegExp(postTexts, VARS.Filters.NF_BLOCKED_TEXT_LC)
      : findFirstMatch(postTexts, VARS.Filters.NF_BLOCKED_TEXT_LC);
    if (blockedText.length > 0) {
      return blockedText;
    }
  }

  return hasGlobalFilter ? isGloballyBlockedText(postTexts, VARS) : '';
}

export function gf_isBlockedText(post, VARS, doc = document) {
  const hasFeedFilter = hasActiveFilter(VARS?.Options?.GF_BLOCKED_ENABLED, VARS?.Filters?.GF_BLOCKED_TEXT_LC);
  const hasGlobalFilter = hasActiveFilter(VARS?.Options?.GLOBAL_BLOCKED_ENABLED, VARS?.Filters?.GLOBAL_BLOCKED_TEXT_LC);
  if (!hasFeedFilter && !hasGlobalFilter) {
    return '';
  }

  const postTexts = extractTextContent(post, getPostBlocks(post), 3, doc).join(' ').toLowerCase();

  if (hasFeedFilter) {
    const blockedText = VARS.Options.GF_BLOCKED_RE
      ? findFirstMatchRegExp(postTexts, VARS.Filters.GF_BLOCKED_TEXT_LC)
      : findFirstMatch(postTexts, VARS.Filters.GF_BLOCKED_TEXT_LC);
    if (blockedText.length > 0) {
      return blockedText;
    }
  }

  return hasGlobalFilter ? isGloballyBlockedText(postTexts, VARS) : '';
}

export function vf_isBlockedText(post, queryBlocks, VARS, doc = document) {
  const hasFeedFilter = hasActiveFilter(VARS?.Options?.VF_BLOCKED_ENABLED, VARS?.Filters?.VF_BLOCKED_TEXT_LC);
  const hasGlobalFilter = hasActiveFilter(VARS?.Options?.GLOBAL_BLOCKED_ENABLED, VARS?.Filters?.GLOBAL_BLOCKED_TEXT_LC);
  if (!hasFeedFilter && !hasGlobalFilter) {
    return '';
  }

  const postTexts = extractTextContent(post, queryBlocks, 1, doc).join(' ').toLowerCase();

  if (hasFeedFilter) {
    const blockedText = VARS.Options.VF_BLOCKED_RE
      ? findFirstMatchRegExp(postTexts, VARS.Filters.VF_BLOCKED_TEXT_LC)
      : findFirstMatch(postTexts, VARS.Filters.VF_BLOCKED_TEXT_LC);
    if (blockedText.length > 0) {
      return blockedText;
    }
  }

  return hasGlobalFilter ? isGloballyBlockedText(postTexts, VARS) : '';
}

export function pp_isBlockedText(post, VARS, doc = document) {
  const hasFeedFilter = hasActiveFilter(VARS?.Options?.PP_BLOCKED_ENABLED, VARS?.Filters?.PP_BLOCKED_TEXT_LC);
  const hasGlobalFilter = hasActiveFilter(VARS?.Options?.GLOBAL_BLOCKED_ENABLED, VARS?.Filters?.GLOBAL_BLOCKED_TEXT_LC);
  if (!hasFeedFilter && !hasGlobalFilter) {
    return '';
  }

  const postTexts = extractTextContent(post, getPostBlocks(post), 3, doc).join(' ').toLowerCase();

  if (hasFeedFilter) {
    const blockedText = VARS.Options.PP_BLOCKED_RE
      ? findFirstMatchRegExp(postTexts, VARS.Filters.PP_BLOCKED_TEXT_LC)
      : findFirstMatch(postTexts, VARS.Filters.PP_BLOCKED_TEXT_LC);
    if (blockedText.length > 0) {
      return blockedText;
    }
  }

  return hasGlobalFilter ? isGloballyBlockedText(postTexts, VARS) : '';
}

export function mp_getBlockedPrices(elBlockOfText, VARS, doc = document) {
  if (VARS?.Filters?.MP_BLOCKED_TEXT?.length > 0) {
    const itemPrices = mp_scanTreeForText(elBlockOfText, doc);
    return findFirstMatch(itemPrices, VARS.Filters.MP_BLOCKED_TEXT_LC);
  }
  return '';
}

export function mp_getBlockedTextDescription(collectionBlocksOfText, VARS, skipFirstBlock = true, doc = document) {
  if (VARS?.Filters?.MP_BLOCKED_TEXT_DESCRIPTION?.length > 0) {
    const startIndex = skipFirstBlock ? 1 : 0;
    for (let i = startIndex; i < collectionBlocksOfText.length; i++) {
      const descriptionText = mp_scanTreeForText(collectionBlocksOfText[i], doc).join(' ');
      const blockedText = VARS.Options.MP_BLOCKED_RE
        ? findFirstMatchRegExp(descriptionText, VARS.Filters.MP_BLOCKED_TEXT_DESCRIPTION_LC)
        : findFirstMatch(descriptionText, VARS.Filters.MP_BLOCKED_TEXT_DESCRIPTION_LC);

      if (blockedText.length > 0) {
        return blockedText;
      }
    }
  }
  return '';
}

export function mp_doBlockingByBlockedText(VARS, mp_hideBox, doc = document) {
  let items = [];
  for (let i = 0; i < MP_ITEM_QUERIES.length; i++) {
    items = doc.querySelectorAll(MP_ITEM_QUERIES[i]);
    if (items.length > 0) {
      break;
    }
  }

  const hasPriceFilter = (VARS?.Filters?.MP_BLOCKED_TEXT?.length ?? 0) > 0;
  const hasDescFilter = (VARS?.Filters?.MP_BLOCKED_TEXT_DESCRIPTION?.length ?? 0) > 0;
  const hasGlobalFilter = hasActiveFilter(
    VARS?.Options?.GLOBAL_BLOCKED_ENABLED,
    VARS?.Filters?.GLOBAL_BLOCKED_TEXT_LC
  );

  for (const item of items) {
    const box = item.closest ? item.closest('div[style]') : null;
    if (!box) {
      continue;
    }

    const skipLen = box.getAttribute(postAttMPSkip);
    if (skipLen !== null && box.innerHTML.length === parseInt(skipLen, 10)) {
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
