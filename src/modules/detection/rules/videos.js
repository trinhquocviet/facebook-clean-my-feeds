const LIVE_RULE = 'div[role="presentation"] ~ div > div:nth-of-type(1) > span';
const INSTAGRAM_RULE = 'div > div > div > div > div > a[href="#"] > div > svg';

export function vf_isVideoLive(post, KeyWords) {
  return post.querySelector(LIVE_RULE) !== null ? KeyWords.VF_LIVE : '';
}

export function vf_isInstagram(post, KeyWords) {
  return post.querySelector(INSTAGRAM_RULE) !== null ? KeyWords.VF_INSTAGRAM : '';
}

export function extractVideoId(post) {
  const elWatchVideo = post.querySelector('div > span > a[href*="/watch/?v="]');
  if (elWatchVideo && elWatchVideo.href) {
    try {
      const watchVideoVID = new URL(elWatchVideo.href).searchParams.get('v');
      if (watchVideoVID) {
        return { id: watchVideoVID, pattern: '1' };
      }
    } catch {
      return null;
    }
  } else {
    const elUserVideo = post.querySelector('div > span > a[href*="/videos/"]');
    if (elUserVideo && elUserVideo.href) {
      const parts = elUserVideo.href.split('/videos/');
      if (parts.length > 1) {
        const watchVideoVID = parts[1].split('/')[0];
        if (watchVideoVID) {
          return { id: watchVideoVID, pattern: '2' };
        }
      }
    }
  }
  return null;
}

export function findDuplicateVideos(
  urlQuery,
  postQuery,
  patternUsed,
  vf_hidePost,
  KeyWords,
  log = '',
  doc = document
) {
  const watchVideos = doc.querySelectorAll(urlQuery);
  if (watchVideos.length < 2) {
    return;
  }

  for (let i = 1; i < watchVideos.length; i++) {
    const videoPost = watchVideos[i].closest ? watchVideos[i].closest(postQuery) : null;
    if (videoPost) {
      if (log) {
        console.info(`${log}findDuplicateVideos(); duplicate: `, urlQuery, postQuery, patternUsed, videoPost);
      }
      vf_hidePost(videoPost, KeyWords.VF_DUPLICATE_VIDEOS, '');
    }
  }
}

export function vf_hideDuplicateVideos(
  post,
  postQuery,
  vf_hidePost,
  KeyWords,
  log = '',
  doc = document,
  seenVideoIds = null
) {
  const videoInfo = extractVideoId(post);
  if (!videoInfo) {
    return;
  }

  if (seenVideoIds instanceof Set) {
    if (seenVideoIds.has(videoInfo.id)) {
      if (log) {
        console.info(`${log}vf_hideDuplicateVideos(); duplicate: `, videoInfo.id, videoInfo.pattern, post);
      }
      vf_hidePost(post, KeyWords.VF_DUPLICATE_VIDEOS, '');
    } else {
      seenVideoIds.add(videoInfo.id);
    }
    return;
  }

  const urlQuery = videoInfo.pattern === '1'
    ? `div > span > a[href*="/watch/?v=${videoInfo.id}&"]`
    : `div > span > a[href*="/videos/${videoInfo.id}/"]`;

  findDuplicateVideos(urlQuery, postQuery, videoInfo.pattern, vf_hidePost, KeyWords, log, doc);
}
