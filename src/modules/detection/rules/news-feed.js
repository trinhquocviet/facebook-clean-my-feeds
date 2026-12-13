import { cleanText, getFullNumber, querySelectorAllNoChildren } from '@/utils/index.js';
import { isAdTrackingUrl } from '@/modules/detection/sponsored.js';

const SUGGESTED_QUERIES = [
  'div[aria-posinset] > div > div > div > div > div > div:nth-of-type(2) > div > div > div:nth-of-type(2) > div > div:nth-of-type(2) > div > div:nth-of-type(2) > span > div > span:nth-of-type(1)',
  'div[aria-describedby] > div > div > div > div > div > div:nth-of-type(2) > div > div > div:nth-of-type(2) > div > div:nth-of-type(2) > div > div:nth-of-type(2) > span > div > span:nth-of-type(1)'
];

const FOLLOW_QUERIES = [
  ':scope h4[id] > span > div > span',
  ':scope h4[id] > span > span > div > span',
  ':scope h4[id] > div > span > span[class] > div[class] > span[class]',
  ':scope h4[id] > span > span > span > span',
  ':scope h4 > span > span > span > span > span',
  ':scope h4 > span > span > span > div > span'
];

const UNICODE_DIGIT_RE =
  /([0-9]|[\u0660-\u0669]|[\u06F0-\u06F9]|[\u0966-\u096F]|[\u09E6-\u09EF]|[\u1040-\u1049]|[\u0E50-\u0E59]|[\u0F20-\u0F29])/;

const LIKES_QUERY =
  'span[role="toolbar"] ~ div div[role="button"] > span[class][aria-hidden] > span:not([class]) > span[class]';

function hasUnfollowedButtonInHeaderElement(header) {
  if (!header) {
    return false;
  }
  if (header.querySelector('a[href*="/groups/"]')) {
    return false;
  }
  return Boolean(header.querySelector('[role="button"]'));
}

export function nf_isGroupsYouMightLike(post) {
  return post.querySelector('a[href*="/groups/discover"]') !== null;
}

export function nf_isUnjoinedGroupPost(post) {
  const groupLink = post.querySelector('h4 a[href*="/groups/"][role="link"]');
  if (!groupLink) {
    return false;
  }
  const header = groupLink.closest('h4');
  return Boolean(header && header.querySelector('span[dir] [role="button"]'));
}

export function nf_isReelsAndShortVideos(post, KeyWords, VARS) {
  if (post.querySelector('a[href="/reel/?s=ifu_see_more"]') !== null) {
    return KeyWords.NF_REELS_SHORT_VIDEOS;
  }

  if (post.querySelectorAll('a[href*="/reel/"]').length > 4) {
    return KeyWords.NF_REELS_SHORT_VIDEOS;
  }

  const buttonDiv = post.querySelector('div[role="button"] > i ~ div');
  if (buttonDiv && buttonDiv.textContent) {
    const buttonText = buttonDiv.textContent.trim().toLowerCase();
    if (VARS?.dictionaryReelsAndShortVideos?.includes(buttonText)) {
      return KeyWords.NF_REELS_SHORT_VIDEOS;
    }
  }

  return '';
}

export function nf_isSuggested(post, KeyWords, VARS) {
  const elSuggestion = querySelectorAllNoChildren(post, SUGGESTED_QUERIES, 1);
  if (elSuggestion.length > 0) {
    if (nf_isReelsAndShortVideos(post, KeyWords, VARS).length > 0) {
      return '';
    }

    const firstCharacter = cleanText(elSuggestion[0].textContent).trim().slice(0, 1);
    return UNICODE_DIGIT_RE.test(firstCharacter) ? '' : KeyWords.NF_SUGGESTIONS;
  }

  if (nf_isGroupsYouMightLike(post)) {
    return KeyWords.NF_SUGGESTIONS;
  }
  if (nf_isUnjoinedGroupPost(post)) {
    return KeyWords.NF_SUGGESTIONS;
  }
  if (isAdTrackingUrl(post, VARS)) {
    return KeyWords.NF_SUGGESTIONS;
  }

  return '';
}

export function nf_isPeopleYouMayKnow(post, KeyWords) {
  return post.querySelector('a[href*="/friends/"][role="link"]') === null
    ? ''
    : KeyWords.NF_PEOPLE_YOU_MAY_KNOW;
}

export function nf_isPaidPartnership(post, KeyWords) {
  return post.querySelector('span[dir] > span[id] a[href^="/business/help/"]') === null
    ? ''
    : KeyWords.NF_PAID_PARTNERSHIP;
}

export function nf_isSponsoredPaidBy(post, KeyWords) {
  const querySPB = 'div:nth-child(2) > div > div:nth-child(2) > span[class] > span[id] > div:nth-child(2)';
  const sponsoredPaidBy = querySelectorAllNoChildren(post, querySPB, 1);
  return sponsoredPaidBy.length === 0 ? '' : KeyWords.NF_SPONSORED_PAID;
}

export function nf_isShortReelVideo(post, KeyWords) {
  return post.querySelectorAll('a[href*="/reel/"]').length !== 1 ? '' : KeyWords.NF_SHORT_REEL_VIDEO;
}

export function nf_isEventsYouMayLike(post, KeyWords) {
  const query = ':scope div > div:nth-of-type(2) > div > div >  h3 > span';
  const events = querySelectorAllNoChildren(post, query, 0);
  return events.length === 0 ? '' : KeyWords.NF_EVENTS_YOU_MAY_LIKE;
}

export function nf_hasUnfollowedButtonInHeader(post) {
  return hasUnfollowedButtonInHeaderElement(post.querySelector('h4'));
}

export function nf_isFollow(post, KeyWords) {
  const header = post.querySelector('h4');
  if (!header) {
    return '';
  }

  const elementsFollow = querySelectorAllNoChildren(post, FOLLOW_QUERIES, 0, false);
  if (elementsFollow.length === 1) {
    return KeyWords.NF_FOLLOW;
  }

  if (hasUnfollowedButtonInHeaderElement(header)) {
    return KeyWords.NF_FOLLOW;
  }

  return '';
}

export function nf_isParticipate(post, KeyWords) {
  const queryParticipate = ':scope h4[id] > div[class] > span[dir] > span[class] > div[class] > span[class]';
  const elementsParticipate = querySelectorAllNoChildren(post, queryParticipate, 0);
  return elementsParticipate.length !== 1 ? '' : KeyWords.NF_PARTICIPATE;
}

export function nf_isStoriesPost(post, KeyWords) {
  return post.querySelector('[href^="/stories/"][href*="source=from_feed"]') ? KeyWords.NF_STORIES : '';
}

export function nf_postExceedsLikeCount(post, KeyWords, VARS) {
  const elLike = post.querySelector(LIKES_QUERY);
  if (elLike) {
    const maxLikes = parseInt(VARS.Options.NF_LIKES_MAXIMUM_COUNT, 10);
    const postLikesCount = getFullNumber(elLike.textContent.trim());
    return postLikesCount >= maxLikes ? KeyWords.NF_LIKES_MAXIMUM : '';
  }
  return '';
}
