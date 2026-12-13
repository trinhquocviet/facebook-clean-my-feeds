import {
  doLightDusting,
  isSponsored,
  gf_isSuggested,
  gf_isShortReelVideo,
  gf_isBlockedText,
  resetPostBlocksCache,
  nf_hasAnimatedGifContent,
  swatTheMosquitos,
  scrubInfoBoxes,
  nf_hideNumberOfShares,
  gf_cleanTheConsoleTable,
  gf_setPostLinkToOpenInNewTab
} from '@/modules/detection/index.js';
import { stampContainerClean } from '@/modules/dirty-checker/index.js';
import { postPropDS } from '@/constants/index.js';
import {
  buildCleanerOptionsSignature,
  isSettledPostUnchanged,
  recordSettledPost
} from './post-cache.js';

const scannedGroupsPostsCache = new WeakMap();

function processGroupPost(post, ctx) {
  const {
    VARS,
    KeyWords,
    masterKeyWords,
    log,
    doc,
    windowObj,
    nf_isPostAlreadyHidden,
    gf_hidePost,
    hideBlock,
    optionsSig,
    maxLoop,
    isMultiGroupStream
  } = ctx;

  if (post.firstChild === null) {
    return;
  }

  const settled = isSettledPostUnchanged(scannedGroupsPostsCache, post, optionsSig, maxLoop);
  if (settled.unchanged) {
    VARS.echoCount = 0;
    return;
  }

  let postMutated = false;
  if (isMultiGroupStream && VARS.gfType === 'groups' && post[postPropDS] === undefined) {
    gf_setPostLinkToOpenInNewTab(post, log, doc);
    postMutated = true;
  }

  let hideReason = '';

  if (nf_isPostAlreadyHidden(post)) {
    hideReason = 'hidden';
  } else {
    if (doLightDusting(post, VARS) > 0) {
      postMutated = true;
    }

    if (isMultiGroupStream) {
      if (hideReason === '' && VARS.Options?.GF_SPONSORED && isSponsored(post, VARS, doc)) {
        hideReason = KeyWords.SPONSORED;
      }
      if (hideReason === '' && VARS.Options?.GF_SUGGESTIONS) {
        hideReason = gf_isSuggested(post, KeyWords);
      }
    }

    if (hideReason === '' && VARS.Options?.GF_SHORT_REEL_VIDEO) {
      hideReason = gf_isShortReelVideo(post, KeyWords);
    }
    if (hideReason === '' && (VARS.Options?.GF_BLOCKED_ENABLED || VARS.Options?.GLOBAL_BLOCKED_ENABLED)) {
      hideReason = gf_isBlockedText(post, VARS, doc);
    }
    if (hideReason === '' && VARS.Options?.GF_ANIMATED_GIFS_POSTS) {
      hideReason = nf_hasAnimatedGifContent(post, KeyWords);
    }
  }

  if (hideReason.length > 0) {
    VARS.echoCount++;
    if (hideReason !== 'hidden') {
      gf_hidePost(post, hideReason);
    }
  } else {
    VARS.echoCount = 0;
    if (VARS.Options?.GF_ANIMATED_GIFS_PAUSE) {
      swatTheMosquitos(post, windowObj);
      postMutated = true;
    }
    if (VARS.hideAnInfoBox) {
      scrubInfoBoxes(post, VARS, KeyWords, masterKeyWords, hideBlock);
      postMutated = true;
    }
    if (VARS.Options?.GF_SHARES) {
      nf_hideNumberOfShares(post, VARS);
      postMutated = true;
    }
    recordSettledPost(scannedGroupsPostsCache, post, optionsSig, maxLoop, postMutated ? null : settled.snapshot);
  }
}

export function mopUpTheGroupsFeed({
  VARS,
  KeyWords,
  postObscurer = {},
  isTheHouseDirty,
  gf_isTheHouseDirty,
  masterKeyWords,
  log = '',
  doc = typeof document !== 'undefined' ? document : null,
  windowObj = typeof window !== 'undefined' ? window : null
}) {
  const dirtyFn = isTheHouseDirty || gf_isTheHouseDirty;
  const [mainColumn, elDialog] = dirtyFn ? dirtyFn() : [null, null];
  if (mainColumn === null && elDialog === null) {
    return;
  }

  const {
    nf_isPostAlreadyHidden,
    gf_hidePost,
    hideFeature,
    hideBlock
  } = postObscurer;

  if (mainColumn) {
    resetPostBlocksCache();
    const isMultiGroupStream =
      VARS.gfType === 'groups' || VARS.gfType === 'groups-recent' || VARS.gfType === 'search';

    if (isMultiGroupStream && VARS.Options?.GF_SUGGESTIONS) {
      gf_cleanTheConsoleTable('Suggestions', KeyWords, hideFeature, doc);
    }

    const query = isMultiGroupStream && VARS.gfType === 'groups-recent'
      ? 'h2[dir="auto"] + div > div'
      : 'div[role="feed"] > div';
    const posts = doc.querySelectorAll(query);

    if (posts.length > 0) {
      const count = posts.length;
      const start = isMultiGroupStream && count >= 25 ? count - 25 : 0;
      const ctx = {
        VARS,
        KeyWords,
        masterKeyWords,
        log,
        doc,
        windowObj,
        nf_isPostAlreadyHidden,
        gf_hidePost,
        hideBlock,
        optionsSig: buildCleanerOptionsSignature(VARS),
        maxLoop: VARS?.scanCountMaxLoop ?? 10,
        isMultiGroupStream
      };

      for (let i = start; i < count; i++) {
        processGroupPost(posts[i], ctx);
      }
    }

    stampContainerClean(mainColumn);
    VARS.noChangeCounter = 0;
  }

  if (elDialog) {
    if (VARS.Options?.GF_ANIMATED_GIFS_PAUSE) {
      swatTheMosquitos(elDialog, windowObj);
    }
    stampContainerClean(elDialog);
    VARS.noChangeCounter = 0;
  }
}
