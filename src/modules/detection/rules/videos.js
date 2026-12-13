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

export function vf_hideDuplicateVideos(
  post,
  vf_hidePost,
  KeyWords,
  log = '',
  seenVideoIds = null
) {
  if (!(seenVideoIds instanceof Set)) {
    return;
  }
  const videoInfo = extractVideoId(post);
  if (!videoInfo) {
    return;
  }

  if (seenVideoIds.has(videoInfo.id)) {
    if (log) {
      console.info(`${log}vf_hideDuplicateVideos(); duplicate: `, videoInfo.id, videoInfo.pattern, post);
    }
    vf_hidePost(post, KeyWords.VF_DUPLICATE_VIDEOS, '');
  } else {
    seenVideoIds.add(videoInfo.id);
  }
}
