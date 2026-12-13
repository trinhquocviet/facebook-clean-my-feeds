import { describe, it, expect, beforeEach, afterAll, spyOn } from 'bun:test';
import {
  mopUpTheNewsFeed,
  mopUpTheGroupsFeed,
  mopUpTheSearchFeed,
  mopUpTheProfilePage,
  mp_hideBox,
  mp_stopTrackingDirtIntoMyHouse,
  createFeedCleaners
} from '@/modules/feed-cleaners/index.js';
import { postAtt } from '@/constants/index.js';
import { createSharedDom } from '../shared/happy-dom.js';

describe('modules/feed-cleaners', () => {
  const dom = createSharedDom();
  let VARS;
  let KeyWords;

  beforeEach(() => {
    dom.reset();
    VARS = {
      Options: {
        NF_SPONSORED: true,
        NF_SUGGESTIONS: true,
        GF_SPONSORED: true,
        VF_SPONSORED: true,
        MP_SPONSORED: true,
        NF_BLOCKED_ENABLED: false,
        GLOBAL_BLOCKED_ENABLED: false,
        VERBOSITY_DEBUG: false,
        REELS_CONTROLS: true,
        REELS_DISABLE_LOOPING: true
      },
      hideWithNoCaptionAtt: 'data-hidden',
      showAtt: 'data-show',
      hideAnInfoBox: false,
      echoCount: 0,
      noChangeCounter: 0,
      gfType: 'groups',
      vfType: 'videos',
      mpType: 'marketplace',
      isRF: true,
      isRF_InTimeoutMode: false,
      isChromium: false
    };

    KeyWords = {
      SPONSORED: 'Sponsored',
      NF_SUGGESTIONS: 'Suggestions'
    };
  });

  afterAll(() => {
    dom.cleanup();
  });

  describe('mopUpTheNewsFeed', () => {
    it('returns early when isTheHouseDirty returns [null, null]', () => {
      const qsaSpy = spyOn(dom.document, 'querySelectorAll');
      try {
        mopUpTheNewsFeed({
          VARS,
          KeyWords,
          postObscurer: {},
          isTheHouseDirty: () => [null, null],
          doc: dom.document
        });
        expect(qsaSpy).not.toHaveBeenCalled();
      } finally {
        qsaSpy.mockRestore();
      }
    });

    it('processes dirty news feed, runs classification and hides detected posts', () => {
      dom.setHTML(`
        <div role="main">
          <div role="feed">
            <h3 dir="auto">News Feed</h3>
            <div>
              <div data-pagelet="FeedUnit_1">
                <div><div><div><div id="pymk-post"><a href="/friends/" role="link">Friends</a></div></div></div></div>
              </div>
            </div>
          </div>
        </div>
      `);
      const mainColumn = dom.document.querySelector('div[role="main"]');
      const post = dom.document.getElementById('pymk-post');
      let hiddenPost = null;
      let hiddenReason = null;

      mopUpTheNewsFeed({
        VARS: { ...VARS, Options: { ...VARS.Options, NF_PEOPLE_YOU_MAY_KNOW: true } },
        KeyWords: { ...KeyWords, NF_PEOPLE_YOU_MAY_KNOW: 'People You May Know' },
        isTheHouseDirty: () => [mainColumn, null],
        postObscurer: {
          nf_isPostAlreadyHidden: () => false,
          nf_hidePost: (p, r) => {
            hiddenPost = p;
            hiddenReason = r;
          },
          hideFeature: () => {},
          hideBlock: () => {}
        },
        doc: dom.document
      });

      expect(hiddenPost).toBe(post);
      expect(hiddenReason).toBe('People You May Know');
    });
  });

  describe('mopUpTheGroupsFeed', () => {
    it('returns early when gf_isTheHouseDirty returns [null, null]', () => {
      let cleanConsoleCalled = false;
      mopUpTheGroupsFeed({
        VARS,
        KeyWords,
        gf_isTheHouseDirty: () => [null, null],
        gf_cleanTheConsoleTable: () => {
          cleanConsoleCalled = true;
        }
      });
      expect(cleanConsoleCalled).toBe(false);
    });
  });

  describe('mopUpTheMarketplaceFeed & helpers', () => {
    it('mp_hideBox stamps rejection attribute', () => {
      const box = dom.document.createElement('div');
      mp_hideBox(box, 'Blocked Text', VARS);
      expect(box.getAttribute('data-hidden')).toBe('');
      expect(box.getAttribute(postAtt)).toBe('Blocked Text');
    });

    it('mp_stopTrackingDirtIntoMyHouse strips ?ref from links', () => {
      dom.setHTML('<a id="mp-link" href="https://facebook.com/item/123/?ref=product_shelf">Item</a>');
      const link = dom.document.getElementById('mp-link');
      mp_stopTrackingDirtIntoMyHouse(dom.document);
      expect(link.href).toBe('https://facebook.com/item/123');
    });
  });

  describe('mopUpTheSearchFeed', () => {
    it('returns early if search feed is not dirty', () => {
      const qsaSpy = spyOn(dom.document, 'querySelectorAll');
      try {
        mopUpTheSearchFeed(
          {
            VARS,
            KeyWords,
            sf_isTheHouseDirty: () => null
          },
          dom.document
        );
        expect(qsaSpy).not.toHaveBeenCalled();
      } finally {
        qsaSpy.mockRestore();
      }
    });
  });

  describe('mopUpTheProfilePage', () => {
    it('returns early if no profile filter options are enabled', () => {
      VARS.Options.PP_BLOCKED_ENABLED = false;
      VARS.Options.GLOBAL_BLOCKED_ENABLED = false;
      VARS.Options.PP_ANIMATED_GIFS_POSTS = false;
      VARS.Options.PP_ANIMATED_GIFS_PAUSE = false;

      let houseDirtyCalled = false;
      mopUpTheProfilePage({
        VARS,
        pp_isTheHouseDirty: () => {
          houseDirtyCalled = true;
          return [null, null];
        }
      });
      expect(houseDirtyCalled).toBe(false);
    });
  });

  describe('createFeedCleaners', () => {
    it('instantiates all cleaner methods and helpers bound to state', () => {
      const cleaners = createFeedCleaners({
        VARS,
        getKeyWords: () => KeyWords,
        masterKeyWords: {},
        postObscurer: {
          nf_isPostAlreadyHidden: () => false,
          hideFeature: () => {},
          gf_hidePost: () => {},
          vf_hidePost: () => {},
          nf_hidePost: () => {},
          hideBlock: () => {}
        },
        dirtyChecker: {
          isTheHouseDirty: () => [null, null],
          gf_isTheHouseDirty: () => [null, null],
          vf_isTheHouseDirty: () => [null, null],
          mp_isTheHouseDirty: () => null,
          sf_isTheHouseDirty: () => null,
          pp_isTheHouseDirty: () => [null, null]
        }
      });

      expect(typeof cleaners.mopUpTheNewsFeed).toBe('function');
      expect(typeof cleaners.mopUpTheGroupsFeed).toBe('function');
      expect(typeof cleaners.mopUpTheWatchVideosFeed).toBe('function');
      expect(typeof cleaners.mopUpTheMarketplaceFeed).toBe('function');
      expect(typeof cleaners.mopUpTheSearchFeed).toBe('function');
      expect(typeof cleaners.mopUpTheReelFeed).toBe('function');
      expect(typeof cleaners.mopUpTheProfilePage).toBe('function');
      expect(typeof cleaners.mp_hideBox).toBe('function');
      expect(typeof cleaners.mp_stopTrackingDirtIntoMyHouse).toBe('function');
      expect(typeof cleaners.mp_hideSponsoredItems).toBe('function');

      expect(() => cleaners.mopUpTheNewsFeed()).not.toThrow();
    });
  });
});
