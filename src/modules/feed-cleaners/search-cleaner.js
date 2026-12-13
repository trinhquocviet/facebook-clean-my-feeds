import {
  isSponsored,
  nf_isBlockedText,
  resetPostBlocksCache,
  swatTheMosquitos,
  scrubInfoBoxes
} from '@/modules/detection/index.js';
import { stampContainerClean } from '@/modules/dirty-checker/index.js';
import {
  buildCleanerOptionsSignature,
  isSettledPostUnchanged,
  recordSettledPost
} from './post-cache.js';

const SEARCH_POSTS_QUERY = 'div[role="feed"] > div > div';
const scannedSearchPostsCache = new WeakMap();

export function mopUpTheSearchFeed({
  VARS,
  KeyWords,
  postObscurer,
  isTheHouseDirty,
  sf_isTheHouseDirty,
  masterKeyWords,
  doc = typeof document !== 'undefined' ? document : null,
  windowObj = typeof window !== 'undefined' ? window : null
}, overrideDoc) {
  const actualDoc = overrideDoc || doc;
  const checkDirty = isTheHouseDirty || sf_isTheHouseDirty;
  const mainColumn = checkDirty ? checkDirty() : null;
  if (mainColumn === null) {
    return;
  }

  const {
    nf_isPostAlreadyHidden,
    nf_hidePost,
    hideBlock
  } = postObscurer || {};

  if (VARS.Options?.NF_BLOCKED_ENABLED) {
    resetPostBlocksCache();
    const posts = actualDoc ? actualDoc.querySelectorAll(SEARCH_POSTS_QUERY) : [];
    const optionsSig = posts.length > 0 ? buildCleanerOptionsSignature(VARS) : '';

    for (let i = 0; i < posts.length; i++) {
      const post = posts[i];
      if (post.firstChild === null) {
        continue;
      }

      const settled = isSettledPostUnchanged(scannedSearchPostsCache, post, optionsSig);
      if (settled.unchanged) {
        VARS.echoCount = 0;
        continue;
      }

      let hideReason = '';
      let isSponsoredPost = false;
      let postMutated = false;

      if (nf_isPostAlreadyHidden && nf_isPostAlreadyHidden(post)) {
        hideReason = 'hidden';
      } else {
        if (VARS.Options?.NF_SPONSORED && isSponsored(post, VARS, actualDoc)) {
          hideReason = KeyWords.SPONSORED;
          isSponsoredPost = true;
        }
        if (hideReason === '' && (VARS.Options?.NF_BLOCKED_ENABLED || VARS.Options?.GLOBAL_BLOCKED_ENABLED)) {
          hideReason = nf_isBlockedText(post, VARS, actualDoc);
        }
      }

      if (hideReason.length > 0) {
        VARS.echoCount++;
        if (hideReason !== 'hidden' && nf_hidePost) {
          nf_hidePost(post, hideReason, isSponsoredPost);
        }
      } else {
        VARS.echoCount = 0;
        if (VARS.Options?.NF_ANIMATED_GIFS_PAUSE) {
          swatTheMosquitos(post, windowObj);
          postMutated = true;
        }
        if (VARS.hideAnInfoBox) {
          scrubInfoBoxes(post, VARS, KeyWords, masterKeyWords, hideBlock);
          postMutated = true;
        }
        recordSettledPost(scannedSearchPostsCache, post, optionsSig, 0, postMutated ? null : settled.snapshot);
      }
    }
  }

  stampContainerClean(mainColumn);
  VARS.noChangeCounter = 0;
}
