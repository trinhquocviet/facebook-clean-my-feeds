import { describe, it, expect, beforeEach, afterAll } from 'bun:test';
import {
  nf_isSuggested,
  nf_isPeopleYouMayKnow,
  nf_isPaidPartnership,
  nf_isShortReelVideo,
  nf_postExceedsLikeCount,
  nf_isUnjoinedGroupPost
} from '@/modules/detection/rules/news-feed.js';
import {
  gf_isShortReelVideo
} from '@/modules/detection/rules/groups.js';
import {
  vf_isVideoLive,
  vf_isInstagram
} from '@/modules/detection/rules/videos.js';
import { createSharedDom } from '../shared/happy-dom.js';

describe('modules/detection/rules', () => {
  const dom = createSharedDom();

  const KeyWords = {
    NF_SUGGESTIONS: 'Suggested for you',
    NF_PEOPLE_YOU_MAY_KNOW: 'People you may know',
    NF_PAID_PARTNERSHIP: 'Paid partnership',
    NF_SHORT_REEL_VIDEO: 'Short Reel',
    NF_LIKES_MAXIMUM: 'Exceeds Likes',
    GF_SUGGESTIONS: 'Group Suggestions',
    GF_SHORT_REEL_VIDEO: 'Group Short Reel',
    VF_LIVE: 'Live Video',
    VF_INSTAGRAM: 'Instagram'
  };

  beforeEach(() => {
    dom.reset();
  });

  afterAll(() => {
    dom.cleanup();
  });

  function buildSuggestedPostHTML(text) {
    return `
      <div class="post">
        <div aria-posinset="1">
          <div><div><div><div><div>
            <div></div>
            <div>
              <div><div>
                <div></div>
                <div>
                  <div>
                    <div></div>
                    <div>
                      <div>
                        <div></div>
                        <div><span><div><span>${text}</span></div></span></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div></div>
            </div>
          </div></div></div></div></div>
        </div>
      </div>
    `;
  }

  describe('news-feed rules', () => {
    it('nf_isPeopleYouMayKnow returns reason when PYMK link is present', () => {
      const root = dom.setHTML('<div class="post"><a href="/friends/" role="link">Friends</a></div>');
      expect(nf_isPeopleYouMayKnow(root.querySelector('.post'), KeyWords)).toBe(KeyWords.NF_PEOPLE_YOU_MAY_KNOW);
    });

    it('nf_isPaidPartnership returns reason when link matches business help', () => {
      const root = dom.setHTML(`
        <div class="post">
          <span dir="auto"><span id="pp"><a href="/business/help/123">Paid partnership</a></span></span>
        </div>
      `);
      expect(nf_isPaidPartnership(root.querySelector('.post'), KeyWords)).toBe(KeyWords.NF_PAID_PARTNERSHIP);
    });

    it('nf_isShortReelVideo returns reason when exactly 1 reel link exists', () => {
      const root1 = dom.setHTML('<div class="post"><a href="/reel/1">Reel</a></div>');
      expect(nf_isShortReelVideo(root1.querySelector('.post'), KeyWords)).toBe(KeyWords.NF_SHORT_REEL_VIDEO);

      const root2 = dom.setHTML('<div class="post"><a href="/reel/1">R1</a><a href="/reel/2">R2</a></div>');
      expect(nf_isShortReelVideo(root2.querySelector('.post'), KeyWords)).toBe('');
    });

    it('nf_postExceedsLikeCount detects counts exceeding maximum threshold', () => {
      const VARS = { Options: { NF_LIKES_MAXIMUM_COUNT: '500' } };
      const root = dom.setHTML(`
        <div class="post">
          <span role="toolbar"></span>
          <div>
            <div role="button">
              <span class="x" aria-hidden="true"><span><span class="cnt">1.2K</span></span></span>
            </div>
          </div>
        </div>
      `);
      expect(nf_postExceedsLikeCount(root.querySelector('.post'), KeyWords, VARS)).toBe(KeyWords.NF_LIKES_MAXIMUM);
    });

    it('nf_isUnjoinedGroupPost detects group link with join button in header', () => {
      const root = dom.setHTML(`
        <div class="post">
          <h4>
            <a href="/groups/12345/" role="link">Cool Group</a>
            <span dir="auto"><div role="button">Join</div></span>
          </h4>
        </div>
      `);
      expect(nf_isUnjoinedGroupPost(root.querySelector('.post'))).toBe(true);
    });

    describe('nf_isSuggested', () => {
      it('returns reason when suggestion query matches text not starting with number', () => {
        const root = dom.setHTML(buildSuggestedPostHTML('Suggested for you'));
        expect(nf_isSuggested(root.querySelector('.post'), KeyWords, {})).toBe(KeyWords.NF_SUGGESTIONS);
      });

      it('returns empty string when suggestion query text starts with number (comment count)', () => {
        const root = dom.setHTML(buildSuggestedPostHTML('5 people commented on this'));
        expect(nf_isSuggested(root.querySelector('.post'), KeyWords, {})).toBe('');
      });

      it('returns reason when nf_isGroupsYouMightLike matches', () => {
        const root = dom.setHTML('<div class="post"><a href="/groups/discover">Discover</a></div>');
        expect(nf_isSuggested(root.querySelector('.post'), KeyWords, {})).toBe(KeyWords.NF_SUGGESTIONS);
      });

      it('returns reason when isAdTrackingUrl detects ad parameter', () => {
        const VARS = { isNF: true };
        const longLink = 'https://www.facebook.com/ad/?__cft__[0]=' + 'z'.repeat(320);
        const root = dom.setHTML(`<div class="post"><a href="${longLink}">Ad</a></div>`);
        expect(nf_isSuggested(root.querySelector('.post'), KeyWords, VARS)).toBe(KeyWords.NF_SUGGESTIONS);
      });

      it('returns empty string for a clean post', () => {
        const root = dom.setHTML('<div class="post"><p>Normal friend post</p></div>');
        expect(nf_isSuggested(root.querySelector('.post'), KeyWords, {})).toBe('');
      });
    });
  });

  describe('groups rules', () => {
    it('gf_isShortReelVideo detects single reel link', () => {
      const root = dom.setHTML('<div class="post"><a href="/reel/123">Reel</a></div>');
      expect(gf_isShortReelVideo(root.querySelector('.post'), KeyWords)).toBe(KeyWords.GF_SHORT_REEL_VIDEO);
    });
  });

  describe('videos rules', () => {
    it('vf_isVideoLive detects live indicator', () => {
      const root = dom.setHTML(`
        <div class="post">
          <div role="presentation"></div>
          <div><div><span>LIVE</span></div></div>
        </div>
      `);
      expect(vf_isVideoLive(root.querySelector('.post'), KeyWords)).toBe(KeyWords.VF_LIVE);
    });

    it('vf_isInstagram detects instagram svg icon', () => {
      const root = dom.setHTML(`
        <div class="post">
          <div><div><div><div><div><a href="#"><div><svg></svg></div></a></div></div></div></div></div>
        </div>
      `);
      expect(vf_isInstagram(root.querySelector('.post'), KeyWords)).toBe(KeyWords.VF_INSTAGRAM);
    });
  });
});
