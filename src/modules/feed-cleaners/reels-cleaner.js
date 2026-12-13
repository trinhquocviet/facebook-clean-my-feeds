import { rvAtt } from '@/constants/index.js';

const REELS_VIDEO_QUERY = `[data-video-id] video:not([${rvAtt}])`;
let reelsTimerId = null;

function clearReelsTimer() {
  if (reelsTimerId !== null) {
    clearTimeout(reelsTimerId);
    reelsTimerId = null;
  }
}

export function mopUpTheReelFeed(caller, VARS, doc = document) {
  if (!VARS.isRF) {
    VARS.isRF_InTimeoutMode = false;
    clearReelsTimer();
    return;
  }

  if (caller !== 'self' && VARS.isRF_InTimeoutMode === true) {
    return;
  }

  if (!doc?.hidden) {
    const videos = doc.querySelectorAll(REELS_VIDEO_QUERY);

    for (let i = 0; i < videos.length; i++) {
      const video = videos[i];
      const elVideoId = video.closest ? video.closest('[data-video-id]') : null;
      if (elVideoId) {
        const videoContainer = elVideoId.parentElement;
        if (videoContainer) {
          if (VARS.Options?.REELS_CONTROLS === true) {
            const descriptionOverlay = videoContainer.nextElementSibling;
            if (descriptionOverlay && descriptionOverlay.firstElementChild) {
              const elDescriptionContainer = descriptionOverlay.firstElementChild;
              elDescriptionContainer.setAttribute(
                'style',
                `margin-bottom:${VARS.isChromium ? '4.5' : '2.25'}rem;`
              );
              video.setAttribute('controls', 'true');
              const sibling = video.nextElementSibling;
              if (sibling) {
                sibling.setAttribute('style', 'display:none;');
              }
            }
          }
          if (VARS.Options?.REELS_DISABLE_LOOPING === true) {
            video.addEventListener('ended', function (ev) {
              ev.target.pause();
            });
          }
          video.setAttribute(rvAtt, '1');
        }
      }
    }
  }

  clearReelsTimer();
  VARS.isRF_InTimeoutMode = true;
  reelsTimerId = setTimeout(function () {
    reelsTimerId = null;
    mopUpTheReelFeed('self', VARS, doc);
  }, 1000);
}
