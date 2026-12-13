import {
  mopUpTheNewsFeed,
  mopUpTheGroupsFeed,
  mopUpTheWatchVideosFeed,
  mopUpTheMarketplaceFeed,
  mopUpTheSearchFeed,
  mopUpTheReelFeed,
  mopUpTheProfilePage,
  mp_hideBox,
  mp_stopTrackingDirtIntoMyHouse,
  mp_hideSponsoredItems
} from './index.js';

export function createFeedCleaners({
  VARS,
  getKeyWords,
  postObscurer,
  dirtyChecker,
  log = '',
  doc = typeof document !== 'undefined' ? document : null,
  windowObj = typeof window !== 'undefined' ? window : null
}) {
  const getContext = (dirtyFn) => ({
    VARS,
    KeyWords: getKeyWords ? getKeyWords() : {},
    postObscurer,
    isTheHouseDirty: dirtyFn,
    log,
    doc,
    windowObj
  });

  const cleaners = {
    mopUpTheNewsFeed: () => mopUpTheNewsFeed(getContext(dirtyChecker?.isTheHouseDirty)),
    mopUpTheGroupsFeed: () => mopUpTheGroupsFeed(getContext(dirtyChecker?.gf_isTheHouseDirty)),
    mopUpTheWatchVideosFeed: () => mopUpTheWatchVideosFeed(getContext(dirtyChecker?.vf_isTheHouseDirty)),
    mopUpTheMarketplaceFeed: () => mopUpTheMarketplaceFeed(getContext(dirtyChecker?.mp_isTheHouseDirty)),
    mopUpTheSearchFeed: () => mopUpTheSearchFeed(getContext(dirtyChecker?.sf_isTheHouseDirty)),
    mopUpTheReelFeed: (caller) => mopUpTheReelFeed(caller, VARS, doc),
    mopUpTheProfilePage: () => mopUpTheProfilePage(getContext(dirtyChecker?.pp_isTheHouseDirty)),
    mp_hideBox: (box, reason) => mp_hideBox(box, reason, VARS),
    mp_stopTrackingDirtIntoMyHouse: () => mp_stopTrackingDirtIntoMyHouse(doc),
    mp_hideSponsoredItems: () => mp_hideSponsoredItems(VARS, getKeyWords ? getKeyWords() : {}, doc)
  };

  const activeCleanerRoutes = [
    ['isNF', () => cleaners.mopUpTheNewsFeed()],
    ['isGF', () => cleaners.mopUpTheGroupsFeed()],
    ['isVF', () => cleaners.mopUpTheWatchVideosFeed()],
    ['isMF', () => cleaners.mopUpTheMarketplaceFeed()],
    ['isSF', () => cleaners.mopUpTheSearchFeed()],
    ['isRF', () => cleaners.mopUpTheReelFeed('sleeping')],
    ['isPP', () => cleaners.mopUpTheProfilePage()]
  ];

  cleaners.runActiveCleaner = () => {
    for (const [flag, run] of activeCleanerRoutes) {
      if (VARS?.[flag]) {
        run();
        return;
      }
    }
  };

  return cleaners;
}
