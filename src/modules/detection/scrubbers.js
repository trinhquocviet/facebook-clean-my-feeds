import {
  climbUpTheTree,
  getVideoPublisherPathFromURL,
  querySelectorAllNoChildren
} from '@/utils/index.js';
import {
  postAtt,
  postAttChildFlag,
  ICON_NEW_WINDOW,
  ICON_NEW_WINDOW_CLASS
} from '@/constants/index.js';
import { getPostBlocks } from './text-filter.js';

const MOSQUITOS_QUERY = `div[role="button"][aria-label*="GIF"]:not([${postAtt}]) > i:not([data-visualcompletion])`;
const SHARES_QUERY =
  `div[data-visualcompletion="ignore-dynamic"] > div:not([class]) > div:not([class]) > div:not([class]) > div[class] > div:nth-of-type(1) > div > div > span > div:not([id]) > span[dir]:not([${postAtt}])`;
const CONSOLE_TABLE_QUERY = 'div[role="complementary"] > div > div > div > div > div:not([data-visualcompletion])';
const TABLIST_QUERY = 'div[role="main"] > div > div > div > div > div > div > div > div[role="tablist"]';
const CREATE_STORY_QUERY =
  'div[role="main"] > div > div > div > div > div > div > div > div a[href*="/stories/create"]';

export function getMosquitosQuery() {
  return MOSQUITOS_QUERY;
}

export function swatTheMosquitos(post, win = typeof window !== 'undefined' ? window : null) {
  if (!win) {
    return;
  }

  const animatedGIFs = post.querySelectorAll(MOSQUITOS_QUERY);
  if (animatedGIFs.length === 0) {
    return;
  }

  const pendingWrites = [];

  for (let i = 0; i < animatedGIFs.length; i++) {
    const gif = animatedGIFs[i];
    let parent = climbUpTheTree(gif, 2);
    let sibling = parent ? parent.querySelector(':scope > a') : null;
    if (!sibling && parent) {
      parent = parent.parentNode;
      sibling = parent ? parent.querySelector(':scope > a') : null;
    }

    if (sibling && gif.parentElement) {
      const siblingCS = win.getComputedStyle(sibling);
      pendingWrites.push({
        button: gif.parentElement,
        shouldClick: siblingCS.opacity === '0'
      });
    }
  }

  for (let i = 0; i < pendingWrites.length; i++) {
    const item = pendingWrites[i];
    if (item.shouldClick) {
      item.button.click();
    }
    item.button.setAttribute(postAtt, '1');
  }
}

export function nf_hasAnimatedGifContent(post, KeyWords) {
  const postBlocks = getPostBlocks(post);
  if (postBlocks.length >= 2) {
    const contentBlock = postBlocks[1];
    return contentBlock.querySelector(MOSQUITOS_QUERY) !== null ? KeyWords.GF_ANIMATED_GIFS_POSTS : '';
  }
  return '';
}

export function gf_hasAnimatedGifContent(post, KeyWords) {
  const postBlocks = getPostBlocks(post);
  if (postBlocks.length >= 2) {
    const contentBlock = postBlocks[1];
    return contentBlock.querySelector(MOSQUITOS_QUERY) !== null ? KeyWords.GF_ANIMATED_GIFS_POSTS : '';
  }
  return '';
}

export function getStoriesParent(element) {
  const elAFewBranchesUp = climbUpTheTree(element, 4);
  if (!elAFewBranchesUp) {
    return null;
  }

  const moreStories = elAFewBranchesUp.querySelectorAll('a[href*="/stories/"]');
  if (moreStories.length > 1) {
    const region = element.closest ? element.closest('div[aria-label][role="region"]') : null;
    return climbUpTheTree(region, 4);
  }
  return climbUpTheTree(element, 7);
}

export function nf_scrubTheTabbies(VARS, KeyWords, hideFeature, doc = document) {
  const elTabList = doc.querySelector(TABLIST_QUERY);
  if (elTabList) {
    if (elTabList.hasAttribute(postAttChildFlag)) {
      return;
    }
    const elParent = climbUpTheTree(elTabList, 4);
    if (elParent) {
      const rawReason = KeyWords?.NF_TABLIST_STORIES_REELS_ROOMS?.[VARS.language] ?? 'Stories';
      hideFeature(elParent, rawReason.replaceAll('"', ''), false);
      elTabList.setAttribute(postAttChildFlag, 'tablist');
    }
  } else {
    const elCreateStory = doc.querySelector(CREATE_STORY_QUERY);
    if (elCreateStory && !elCreateStory.hasAttribute(postAttChildFlag)) {
      const elParent = getStoriesParent(elCreateStory);
      if (elParent !== null) {
        hideFeature(elParent, KeyWords.NF_TABLIST_STORIES_REELS_ROOMS, false);
        elCreateStory.setAttribute(postAttChildFlag, '1');
      }
    }
  }
}

export function nf_scrubTheSurvey(KeyWords, hideFeature, doc = document) {
  const btnSurvey = doc.querySelector(`a[href*="/survey/?session="] > div[role="none"]:not([${postAtt}])`);
  if (btnSurvey) {
    const container = btnSurvey.closest ? btnSurvey.closest('[style*="border-radius"]') : null;
    const elContainer = climbUpTheTree(container, 3);
    if (elContainer) {
      hideFeature(elContainer, 'Survey', false);
      btnSurvey.setAttribute(postAttChildFlag, KeyWords.NF_SURVEY);
    }
  }
}

export function scrubInfoBoxes(post, VARS, KeyWords, masterKeyWords, hideBlock) {
  let hiding = false;

  if (VARS?.Options?.OTHER_INFO_BOX_CLIMATE_SCIENCE && masterKeyWords?.pathInfo?.OTHER_INFO_BOX_CLIMATE_SCIENCE) {
    const elLink = post.querySelector(
      `a[href*="${masterKeyWords.pathInfo.OTHER_INFO_BOX_CLIMATE_SCIENCE.pathMatch}"]:not([${postAtt}])`
    );
    if (elLink !== null) {
      const block = climbUpTheTree(elLink, 5);
      hideBlock(block, elLink, KeyWords.OTHER_INFO_BOX_CLIMATE_SCIENCE);
      hiding = true;
    }
  }

  if (!hiding && VARS?.Options?.OTHER_INFO_BOX_CORONAVIRUS && masterKeyWords?.pathInfo?.OTHER_INFO_BOX_CORONAVIRUS) {
    const elLink = post.querySelector(
      `a[href*="${masterKeyWords.pathInfo.OTHER_INFO_BOX_CORONAVIRUS.pathMatch}"]:not([${postAtt}])`
    );
    if (elLink !== null) {
      const block = climbUpTheTree(elLink, 5);
      hideBlock(block, elLink, KeyWords.OTHER_INFO_BOX_CORONAVIRUS);
      hiding = true;
    }
  }

  if (!hiding && VARS?.Options?.OTHER_INFO_BOX_SUBSCRIBE && masterKeyWords?.pathInfo?.OTHER_INFO_BOX_SUBSCRIBE) {
    const elLink = post.querySelector(
      `a[href*="${masterKeyWords.pathInfo.OTHER_INFO_BOX_SUBSCRIBE.pathMatch}"]:not([${postAtt}])`
    );
    if (elLink !== null) {
      const block = climbUpTheTree(elLink, 5);
      hideBlock(block, elLink, KeyWords.OTHER_INFO_BOX_SUBSCRIBE);
    }
  }
}

export function nf_hideNumberOfShares(post, VARS) {
  const shares = post.querySelectorAll(SHARES_QUERY);
  for (let i = 0; i < shares.length; i++) {
    const share = shares[i];
    share.setAttribute(VARS.cssHideNumberOfShares, '');
    if (VARS.Options?.VERBOSITY_DEBUG) {
      share.setAttribute(VARS.showAtt, '');
    }
    share.setAttribute(postAtt, 'Shares');
  }
}

export function gf_hideNumberOfShares(post, VARS) {
  nf_hideNumberOfShares(post, VARS);
}

export function vf_hideSponsoredBlock(post, query, queryBlocks, VARS, log = '') {
  const videoBlocks = post.querySelectorAll(queryBlocks);
  if (videoBlocks.length < 3) {
    return;
  }
  const thirdBlock = videoBlocks[2];
  if (thirdBlock.hasAttribute('class') || thirdBlock.hasAttribute(VARS.hideAtt)) {
    return;
  }
  thirdBlock.setAttribute(VARS.hideAtt, 'Sponsored Content');
  if (log) {
    console.info(`${log}vf_hideSponsoredBlock(); third block hidden:`, thirdBlock);
  }
}

export function vf_scrubSponsoredBlock(post, KeyWords, hideBlock) {
  const blocksContainer = post.querySelector(':scope > div > div > div > div > div > div:nth-of-type(2)');
  if (blocksContainer && blocksContainer.firstElementChild) {
    const adBlock = blocksContainer.querySelector(':scope > a');
    if (adBlock && !adBlock.hasAttribute(postAtt)) {
      hideBlock(adBlock, adBlock, KeyWords.SPONSORED);
    }
  }
}

export function nf_cleanTheConsoleTable(findItem, KeyWords, nf_hidePost, doc = document) {
  const asideContainer = doc.querySelector(CONSOLE_TABLE_QUERY);
  if (!asideContainer || !asideContainer.firstElementChild) {
    return;
  }

  let elItem = null;
  let reason = '';

  if (findItem === 'Sponsored') {
    elItem = asideContainer.querySelector(`:scope > span:not([${postAtt}])`);
    if (elItem && elItem.firstChild !== null) {
      reason = KeyWords.SPONSORED;
    }
  } else if (findItem === 'Suggestions') {
    elItem = asideContainer.querySelector(`:scope > div:not([${postAtt}])`);
    if (elItem && elItem.firstChild !== null) {
      const hasBirthdays = elItem.querySelector('a[href="/events/birthdays/"]') !== null;
      if (!hasBirthdays && elItem.querySelectorAll('div > i[data-visualcompletion="css-img"]').length <= 1) {
        reason = KeyWords.NF_SUGGESTIONS;
      }
    }
  }

  if (reason.length > 0 && elItem) {
    nf_hidePost(elItem, reason);
  }
}

export function gf_cleanTheConsoleTable(findItem, KeyWords, hideFeature, doc = document) {
  if (findItem !== 'Suggestions') {
    return;
  }

  const query = `a[href*="/groups/discover"]:not([${postAtt}]) > span > span`;
  const asideBoxes = querySelectorAllNoChildren(doc, query, 1);
  if (asideBoxes.length === 0) {
    return;
  }

  for (let i = 0; i < asideBoxes.length; i++) {
    const asideBox = asideBoxes[i];
    const elParent = climbUpTheTree(asideBox, 21);
    const anchor = asideBox.closest ? asideBox.closest('a') : null;
    if (anchor) {
      anchor.setAttribute(postAtt, KeyWords.GF_SUGGESTIONS);
    }
    if (elParent) {
      hideFeature(elParent, KeyWords.GF_SUGGESTIONS, true);
    }
  }
}

export function vf_setPostLinkToOpenInNewTab(post, doc = document) {
  try {
    if (post.querySelector(`.${ICON_NEW_WINDOW_CLASS}`)) {
      return;
    }

    const postLink = post.querySelector('div > span > a[href*="/watch/?v="][role="link"]');
    if (postLink) {
      const elHeader = climbUpTheTree(postLink, 3);
      if (!elHeader) {
        return;
      }

      const blockOfIcons = elHeader.querySelector(':scope > div:nth-of-type(2) > span');
      if (!blockOfIcons) {
        return;
      }

      const videoId = new URL(postLink.href).searchParams.get('v');
      if (!videoId) {
        return;
      }

      const watchLink = post.querySelector('a[href*="/watch/"]');
      if (!watchLink || !watchLink.href) {
        return;
      }

      const publisherLink = getVideoPublisherPathFromURL(watchLink.href);
      if (!publisherLink) {
        return;
      }

      const newLink = `${publisherLink}videos/${videoId}/`;

      const spanSpacer = doc.createElement('span');
      spanSpacer.innerHTML =
        '<span><span style="position:absolute;width:1px;height:1px;">&nbsp;</span><span aria-hidden="true"> · </span></span>';
      blockOfIcons.appendChild(spanSpacer);

      const container = doc.createElement('span');
      container.className = ICON_NEW_WINDOW_CLASS;
      const span2 = doc.createElement('span');
      const linkNew = doc.createElement('a');
      linkNew.setAttribute('href', newLink);
      linkNew.innerHTML = ICON_NEW_WINDOW;
      linkNew.setAttribute('target', '_blank');
      span2.appendChild(linkNew);
      container.appendChild(span2);

      blockOfIcons.appendChild(container);
    }
  } catch {
  }
}

export function gf_setPostLinkToOpenInNewTab(post, log = '', doc = document) {
  try {
    if (post.hasAttribute('class') && post.classList && post.classList.length > 0) {
      return;
    }
    if (post.querySelector(`.${ICON_NEW_WINDOW_CLASS}`)) {
      return;
    }

    const postLink = post.querySelector('div > div > a[href*="/groups/"][role="link"]');
    if (postLink) {
      const elHeader = climbUpTheTree(postLink, 4);
      if (!elHeader) {
        return;
      }

      const blockOfIcons = elHeader.querySelector(
        ':scope > div:nth-of-type(2) > div > div:nth-of-type(2) > span > span'
      );
      if (!blockOfIcons) {
        return;
      }

      const postId = new URLSearchParams(postLink.href).get('multi_permalinks');
      if (!postId) {
        return;
      }

      const newLink = `${postLink.href.split('?')[0]}posts/${postId}/`;

      const spanSpacer = doc.createElement('span');
      spanSpacer.innerHTML =
        '<span><span style="position:absolute;width:1px;height:1px;">&nbsp;</span><span aria-hidden="true"> · </span></span>';
      blockOfIcons.appendChild(spanSpacer);

      const container = doc.createElement('span');
      container.className = ICON_NEW_WINDOW_CLASS;
      const span2 = doc.createElement('span');
      const linkNew = doc.createElement('a');
      linkNew.setAttribute('href', newLink);
      linkNew.innerHTML = ICON_NEW_WINDOW;
      linkNew.setAttribute('target', '_blank');
      span2.appendChild(linkNew);
      container.appendChild(span2);

      blockOfIcons.appendChild(container);
    }
  } catch (error) {
    if (log) {
      console.error(`${log}gf_setPostLinkToOpenInNewTab(); Error:`, post, error);
    }
  }
}
