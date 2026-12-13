import {
  doLightDusting,
  nf_getCollectionOfPosts,
  isSponsored,
  nf_isSuggested,
  nf_isPeopleYouMayKnow,
  nf_isPaidPartnership,
  nf_isSponsoredPaidBy,
  nf_isReelsAndShortVideos,
  nf_isShortReelVideo,
  nf_isEventsYouMayLike,
  nf_isFollow,
  nf_isParticipate,
  nf_isStoriesPost,
  nf_postExceedsLikeCount,
  nf_hasAnimatedGifContent,
  nf_isBlockedText,
  resetPostBlocksCache,
  swatTheMosquitos,
  scrubInfoBoxes,
  nf_hideNumberOfShares,
  nf_scrubTheTabbies,
  nf_scrubTheSurvey,
  nf_cleanTheConsoleTable
} from '@/modules/detection/index.js';
import { stampContainerClean } from '@/modules/dirty-checker/index.js';
import {
  buildCleanerOptionsSignature,
  isSettledPostUnchanged,
  recordSettledPost
} from './post-cache.js';

const scannedPostsCache = new WeakMap();

export function mopUpTheNewsFeed({
  VARS,
  KeyWords,
  postObscurer = {},
  isTheHouseDirty,
  masterKeyWords,
  doc = typeof document !== 'undefined' ? document : null,
  windowObj = typeof window !== 'undefined' ? window : null
}) {
  const [mainColumn, elDialog] = isTheHouseDirty ? isTheHouseDirty() : [null, null];
  if (mainColumn === null && elDialog === null) {
    return;
  }

  const {
    nf_isPostAlreadyHidden,
    nf_hidePost,
    hideFeature,
    hideBlock
  } = postObscurer;

  if (mainColumn) {
    resetPostBlocksCache();
    if (VARS.Options?.NF_TABLIST_STORIES_REELS_ROOMS) {
      nf_scrubTheTabbies(VARS, KeyWords, hideFeature, doc);
    }
    if (VARS.Options?.NF_SURVEY) {
      nf_scrubTheSurvey(KeyWords, hideFeature, doc);
    }

    if (VARS.Options?.NF_SPONSORED) {
      nf_cleanTheConsoleTable('Sponsored', KeyWords, nf_hidePost, doc);
    }
    if (VARS.Options?.NF_SUGGESTIONS) {
      nf_cleanTheConsoleTable('Suggestions', KeyWords, nf_hidePost, doc);
    }

    const posts = nf_getCollectionOfPosts(doc);
    const maxLoop = VARS?.scanCountMaxLoop ?? 10;
    const optionsSig = posts.length > 0 ? buildCleanerOptionsSignature(VARS) : '';

    for (let i = 0; i < posts.length; i++) {
      const post = posts[i];
      if (post.firstChild === null) {
        continue;
      }

      const settled = isSettledPostUnchanged(scannedPostsCache, post, optionsSig, maxLoop);
      if (settled.unchanged) {
        continue;
      }

      let hideReason = '';
      let isSponsoredPost = false;
      let postMutated = false;

      if (nf_isPostAlreadyHidden(post)) {
        hideReason = 'hidden';
      } else {
        if (doLightDusting(post, VARS) > 0) {
          postMutated = true;
        }

        if (hideReason === '' && VARS.Options?.NF_REELS_SHORT_VIDEOS) {
          hideReason = nf_isReelsAndShortVideos(post, KeyWords, VARS);
        }
        if (hideReason === '' && VARS.Options?.NF_SHORT_REEL_VIDEO) {
          hideReason = nf_isShortReelVideo(post, KeyWords);
        }
        if (hideReason === '' && VARS.Options?.NF_PAID_PARTNERSHIP) {
          hideReason = nf_isPaidPartnership(post, KeyWords);
        }
        if (hideReason === '' && VARS.Options?.NF_PEOPLE_YOU_MAY_KNOW) {
          hideReason = nf_isPeopleYouMayKnow(post, KeyWords);
        }
        if (hideReason === '' && VARS.Options?.NF_SUGGESTIONS) {
          hideReason = nf_isSuggested(post, KeyWords, VARS);
        }
        if (hideReason === '' && VARS.Options?.NF_FOLLOW) {
          hideReason = nf_isFollow(post, KeyWords);
        }
        if (hideReason === '' && VARS.Options?.NF_PARTICIPATE) {
          hideReason = nf_isParticipate(post, KeyWords);
        }
        if (hideReason === '' && VARS.Options?.NF_SPONSORED_PAID) {
          hideReason = nf_isSponsoredPaidBy(post, KeyWords);
        }
        if (hideReason === '' && VARS.Options?.NF_EVENTS_YOU_MAY_LIKE) {
          hideReason = nf_isEventsYouMayLike(post, KeyWords);
        }
        if (hideReason === '' && VARS.Options?.NF_STORIES) {
          hideReason = nf_isStoriesPost(post, KeyWords);
        }
        if (hideReason === '' && VARS.Options?.NF_ANIMATED_GIFS_POSTS) {
          hideReason = nf_hasAnimatedGifContent(post, KeyWords);
        }
        if (hideReason === '' && VARS.Options?.NF_SPONSORED && isSponsored(post, VARS, doc)) {
          isSponsoredPost = true;
          hideReason = KeyWords.SPONSORED;
        }
        if (hideReason === '' && (VARS.Options?.NF_BLOCKED_ENABLED || VARS.Options?.GLOBAL_BLOCKED_ENABLED)) {
          hideReason = nf_isBlockedText(post, VARS, doc);
        }
        if (hideReason === '' && VARS.Options?.NF_LIKES_MAXIMUM && VARS.Options.NF_LIKES_MAXIMUM !== '') {
          hideReason = nf_postExceedsLikeCount(post, KeyWords, VARS);
        }
      }

      if (hideReason.length > 0) {
        if (hideReason !== 'hidden') {
          nf_hidePost(post, hideReason, isSponsoredPost);
        }
      } else {
        if (VARS.Options?.NF_ANIMATED_GIFS_PAUSE) {
          swatTheMosquitos(post, windowObj);
          postMutated = true;
        }
        if (VARS.hideAnInfoBox) {
          scrubInfoBoxes(post, VARS, KeyWords, masterKeyWords, hideBlock);
          postMutated = true;
        }
        if (VARS.Options?.NF_SHARES) {
          nf_hideNumberOfShares(post, VARS);
          postMutated = true;
        }
        recordSettledPost(scannedPostsCache, post, optionsSig, maxLoop, postMutated ? null : settled.snapshot);
      }
    }

    stampContainerClean(mainColumn);
    VARS.noChangeCounter = 0;
  }

  if (elDialog) {
    if (VARS.Options?.NF_ANIMATED_GIFS_PAUSE) {
      swatTheMosquitos(elDialog, windowObj);
    }
    stampContainerClean(elDialog);
    VARS.noChangeCounter = 0;
  }
}
