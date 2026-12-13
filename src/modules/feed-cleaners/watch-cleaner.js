import { hasAtLeastDescendants } from '@/utils/index.js';
import { postPropDS } from '@/constants/index.js';
import { stampContainerClean } from '@/modules/dirty-checker/index.js';
import {
  doLightDusting,
  isSponsored,
  vf_isVideoLive,
  vf_isInstagram,
  vf_hideDuplicateVideos,
  vf_isBlockedText,
  vf_hideSponsoredBlock,
  vf_scrubSponsoredBlock,
  vf_setPostLinkToOpenInNewTab,
  swatTheMosquitos,
  scrubInfoBoxes
} from '@/modules/detection/index.js';
import {
  buildCleanerOptionsSignature,
  isSettledPostUnchanged,
  recordSettledPost
} from './post-cache.js';

const scannedWatchPostsCache = new WeakMap();

export function mopUpTheWatchVideosFeed({
  VARS,
  KeyWords,
  postObscurer = {},
  isTheHouseDirty,
  vf_isTheHouseDirty,
  masterKeyWords,
  log = '',
  doc = typeof document !== 'undefined' ? document : null,
  windowObj = typeof window !== 'undefined' ? window : null
}) {
  const dirtyFn = isTheHouseDirty || vf_isTheHouseDirty;
  const [mainColumn, elDialog] = dirtyFn ? dirtyFn() : [null, null];
  if (mainColumn === null && elDialog === null) {
    return;
  }

  const {
    nf_isPostAlreadyHidden,
    vf_hidePost,
    hideBlock
  } = postObscurer;

  const container = elDialog ? elDialog : mainColumn;
  if (container) {
    let query;
    let queryBlocks;

    if (VARS.vfType === 'videos') {
      query = ':scope > div > div:not([class]) > div';
      queryBlocks = ':scope > div > div > div > div > div:nth-of-type(2) > div';
    } else if (VARS.vfType === 'search') {
      query = 'div[role="feed"] > div[role="article"]';
      queryBlocks = ':scope > div > div > div > div > div > div > div:nth-of-type(2)';
    } else if (VARS.vfType === 'item') {
      query = 'div[id="watch_feed"] > div > div:nth-of-type(2) > div > div > div > div:nth-of-type(2) > div > div > div > div';
      queryBlocks = ':scope > div > div > div > div > div:nth-of-type(2) > div';
    } else {
      return;
    }

    if (VARS.vfType !== 'search') {
      const posts = container.querySelectorAll(query);
      const seenVideoIds = VARS.Options?.VF_DUPLICATE_VIDEOS ? new Set() : null;
      const maxLoop = VARS?.scanCountMaxLoop ?? 10;
      const optionsSig = posts.length > 0 ? buildCleanerOptionsSignature(VARS) : '';

      for (let i = 0; i < posts.length; i++) {
        const post = posts[i];
        if (!hasAtLeastDescendants(post, 3)) {
          continue;
        }

        if (isSettledPostUnchanged(scannedWatchPostsCache, post, optionsSig, maxLoop)) {
          if (seenVideoIds) {
            vf_hideDuplicateVideos(post, query, vf_hidePost, KeyWords, log, doc, seenVideoIds);
          }
          continue;
        }

        let hideReason = '';

        if (VARS.vfType === 'videos' && post[postPropDS] === undefined) {
          vf_setPostLinkToOpenInNewTab(post, doc);
        }

        if (nf_isPostAlreadyHidden(post)) {
          hideReason = 'hidden';
        } else {
          doLightDusting(post, VARS);

          if (hideReason === '' && VARS.Options?.VF_SPONSORED && isSponsored(post, VARS, doc)) {
            hideReason = KeyWords.SPONSORED;
          }
          if (hideReason === '' && VARS.Options?.VF_LIVE) {
            hideReason = vf_isVideoLive(post, KeyWords);
          }
          if (hideReason === '' && VARS.Options?.VF_INSTAGRAM) {
            hideReason = vf_isInstagram(post, KeyWords);
          }
          if (hideReason === '' && seenVideoIds) {
            vf_hideDuplicateVideos(post, query, vf_hidePost, KeyWords, log, doc, seenVideoIds);
            if (nf_isPostAlreadyHidden(post)) {
              hideReason = 'hidden';
            }
          }
          if (hideReason === '' && (VARS.Options?.VF_BLOCKED_ENABLED || VARS.Options?.GLOBAL_BLOCKED_ENABLED)) {
            hideReason = vf_isBlockedText(post, queryBlocks, VARS, doc);
          }
        }

        if (hideReason.length > 0) {
          if (hideReason !== 'hidden') {
            vf_hidePost(post, hideReason);
          }
        } else {
          if (VARS.Options?.VF_ANIMATED_GIFS_PAUSE) {
            swatTheMosquitos(post, windowObj);
          }
          if (VARS.hideAnInfoBox) {
            scrubInfoBoxes(post, VARS, KeyWords, masterKeyWords, hideBlock);
          }
          vf_scrubSponsoredBlock(post, KeyWords, hideBlock);
          recordSettledPost(scannedWatchPostsCache, post, optionsSig, maxLoop);
        }

        vf_hideSponsoredBlock(post, query, queryBlocks, VARS, log);
      }
    } else {
      const posts = doc.querySelectorAll(query);
      for (let i = 0; i < posts.length; i++) {
        const post = posts[i];
        let hideReason = '';

        if (nf_isPostAlreadyHidden(post)) {
          hideReason = 'hidden';
        } else if (VARS.Options?.VF_BLOCKED_ENABLED || VARS.Options?.GLOBAL_BLOCKED_ENABLED) {
          hideReason = vf_isBlockedText(post, queryBlocks, VARS, doc);
        }

        if (hideReason.length > 0 && hideReason !== 'hidden') {
          vf_hidePost(post, hideReason);
        }
      }
    }

    stampContainerClean(container);
    VARS.noChangeCounter = 0;
  }

  if (elDialog && VARS.Options?.NF_ANIMATED_GIFS_PAUSE) {
    swatTheMosquitos(elDialog, windowObj);
  }
}
