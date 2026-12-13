import { getPostBlocks } from '../text-filter.js';

export function gf_isSuggested(post, KeyWords) {
  const blocks = getPostBlocks(post);

  if (blocks.length > 1) {
    if (blocks[0].querySelector('i[data-visualcompletion="css-img"][style]')) {
      return KeyWords.GF_SUGGESTIONS;
    }
    if (blocks[1].querySelector('h3 > div > span ~ span > span > div > div')) {
      return KeyWords.GF_SUGGESTIONS;
    }
  }

  return '';
}

export function gf_isShortReelVideo(post, KeyWords) {
  return post.querySelectorAll('a[href*="/reel/"]').length !== 1 ? '' : KeyWords.GF_SHORT_REEL_VIDEO;
}
