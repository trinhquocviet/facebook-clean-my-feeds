import {
  nf_hasAnimatedGifContent,
  pp_isBlockedText,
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

const PROFILE_POSTS_QUERY =
  'div[role="main"] > div > div > div > div:nth-of-type(2) > div:not([class]) > div > div[class]';
const scannedProfilePostsCache = new WeakMap();

export function mopUpTheProfilePage({
  VARS,
  KeyWords,
  postObscurer,
  isTheHouseDirty,
  pp_isTheHouseDirty,
  masterKeyWords,
  doc = typeof document !== 'undefined' ? document : null,
  windowObj = typeof window !== 'undefined' ? window : null
}, overrideDoc) {
  const proceed =
    VARS.Options?.PP_BLOCKED_ENABLED ||
    VARS.Options?.GLOBAL_BLOCKED_ENABLED ||
    VARS.Options?.PP_ANIMATED_GIFS_POSTS ||
    VARS.Options?.PP_ANIMATED_GIFS_PAUSE;

  if (!proceed) {
    return;
  }

  const actualDoc = overrideDoc || doc;
  const checkDirty = isTheHouseDirty || pp_isTheHouseDirty;
  const [mainColumn, elDialog] = checkDirty ? checkDirty() : [null, null];
  if (mainColumn === null && elDialog === null) {
    return;
  }

  const {
    nf_isPostAlreadyHidden,
    nf_hidePost,
    hideBlock
  } = postObscurer || {};

  if (mainColumn) {
    resetPostBlocksCache();
    const posts = actualDoc ? actualDoc.querySelectorAll(PROFILE_POSTS_QUERY) : [];
    const optionsSig = posts.length > 0 ? buildCleanerOptionsSignature(VARS) : '';

    for (let i = 0; i < posts.length; i++) {
      const post = posts[i];
      if (post.firstChild === null) {
        continue;
      }

      const settled = isSettledPostUnchanged(scannedProfilePostsCache, post, optionsSig);
      if (settled.unchanged) {
        continue;
      }

      let hideReason = '';
      let postMutated = false;
      const isSponsoredPost = false;

      if (nf_isPostAlreadyHidden && nf_isPostAlreadyHidden(post)) {
        hideReason = 'hidden';
      } else {
        if (hideReason === '' && VARS.Options?.PP_ANIMATED_GIFS_POSTS) {
          hideReason = nf_hasAnimatedGifContent(post, KeyWords);
        }
        if (hideReason === '' && (VARS.Options?.PP_BLOCKED_ENABLED || VARS.Options?.GLOBAL_BLOCKED_ENABLED)) {
          hideReason = pp_isBlockedText(post, VARS, actualDoc);
        }
      }

      if (hideReason.length > 0) {
        if (hideReason !== 'hidden' && nf_hidePost) {
          nf_hidePost(post, hideReason, isSponsoredPost);
        }
      } else {
        if (VARS.Options?.PP_ANIMATED_GIFS_PAUSE) {
          swatTheMosquitos(post, windowObj);
          postMutated = true;
        }
        if (VARS.hideAnInfoBox) {
          scrubInfoBoxes(post, VARS, KeyWords, masterKeyWords, hideBlock);
          postMutated = true;
        }
        recordSettledPost(scannedProfilePostsCache, post, optionsSig, 0, postMutated ? null : settled.snapshot);
      }
    }

    stampContainerClean(mainColumn);
    VARS.noChangeCounter = 0;
  }

  if (elDialog) {
    if (VARS.Options?.PP_ANIMATED_GIFS_PAUSE) {
      swatTheMosquitos(elDialog, windowObj);
    }
    stampContainerClean(elDialog);
    VARS.noChangeCounter = 0;
  }
}
