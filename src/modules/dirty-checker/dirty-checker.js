import { hasSizeChanged } from '@/utils/index.js';
import { mainColumnAtt } from '@/constants/index.js';

const CLEAN_MARKER = 'clean';

const OBSERVED_ATTRIBUTES = [
  'href',
  'aria-labelledby',
  'aria-hidden'
];

let observedContainers = new WeakMap();
const activeObserverEntries = new Set();

function pruneDetachedObservers() {
  for (const entry of activeObserverEntries) {
    const el = entry.ref ? entry.ref.deref() : entry.el;
    if (!el || (entry.wasConnected && el.isConnected === false)) {
      entry.observer.disconnect();
      activeObserverEntries.delete(entry);
    }
  }
}

function getMutationObserverCtor(element) {
  const viewCtor = element?.ownerDocument?.defaultView?.MutationObserver;
  if (typeof viewCtor === 'function') {
    return viewCtor;
  }
  return typeof MutationObserver === 'function' ? MutationObserver : null;
}

function ensureObserved(element) {
  let state = observedContainers.get(element);
  if (state) {
    return state;
  }

  pruneDetachedObservers();

  state = { mutated: true, observer: null };
  const ObserverCtor = getMutationObserverCtor(element);
  if (ObserverCtor) {
    try {
      const observer = new ObserverCtor(() => {
        state.mutated = true;
      });
      observer.observe(element, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: OBSERVED_ATTRIBUTES
      });
      state.observer = observer;
      const entry = {
        observer,
        wasConnected: Boolean(element.isConnected),
        ref: typeof WeakRef === 'function' ? new WeakRef(element) : null,
        el: typeof WeakRef === 'function' ? null : element
      };
      activeObserverEntries.add(entry);
    } catch {
      state.observer = null;
    }
  }

  observedContainers.set(element, state);
  return state;
}

function isContainerDirty(element) {
  if (!element) {
    return false;
  }

  const isNew = !observedContainers.has(element);
  const state = ensureObserved(element);
  const prevMarker = element.getAttribute(mainColumnAtt);

  if (prevMarker === null) {
    state.mutated = false;
    return true;
  }

  if (state.observer !== null) {
    if (isNew) {
      state.mutated = false;
      if (prevMarker === CLEAN_MARKER) {
        return false;
      }
      return hasSizeChanged(prevMarker, element.innerHTML.length);
    }
    const hasPendingRecords =
      typeof state.observer.takeRecords === 'function' &&
      state.observer.takeRecords().length > 0;
    if (!state.mutated && !hasPendingRecords) {
      return false;
    }
    state.mutated = false;
    return true;
  }

  state.mutated = false;
  return hasSizeChanged(prevMarker, element.innerHTML.length);
}

export function stampContainerClean(element) {
  if (!element) {
    return;
  }
  const state = observedContainers.get(element);
  if (typeof element.setAttribute === 'function') {
    const marker = state?.observer ? CLEAN_MARKER : (element.innerHTML?.length ?? 0).toString();
    element.setAttribute(mainColumnAtt, marker);
  }
  if (state) {
    if (state.observer && typeof state.observer.takeRecords === 'function') {
      state.observer.takeRecords();
    }
    state.mutated = false;
  }
}

export function resetDirtyCheckerCache() {
  for (const entry of activeObserverEntries) {
    entry.observer.disconnect();
  }
  activeObserverEntries.clear();
  observedContainers = new WeakMap();
}

export function isTheHouseDirty(VARS, doc = document) {
  const arrReturn = [null, null];

  const mainColumn = doc.querySelector('div[role="navigation"] ~ div[role="main"]');
  if (isContainerDirty(mainColumn)) {
    arrReturn[0] = mainColumn;
  }

  const elDialog = doc.querySelector('div[role="dialog"]');
  if (isContainerDirty(elDialog)) {
    arrReturn[1] = elDialog;
  }

  VARS.noChangeCounter++;
  return arrReturn;
}

export function gf_isTheHouseDirty(VARS, doc = document) {
  const arrReturn = [null, null];

  const mainColumn = doc.querySelector('div[role="navigation"] ~ div[role="main"]');
  if (mainColumn) {
    if (isContainerDirty(mainColumn)) {
      arrReturn[0] = mainColumn;
    }
  } else {
    const mainColumnGP = doc.querySelector('div[role="main"] div[role="feed"]');
    if (isContainerDirty(mainColumnGP)) {
      arrReturn[0] = mainColumnGP;
    }
  }

  const elDialog = doc.querySelector('div[role="dialog"]');
  if (isContainerDirty(elDialog)) {
    arrReturn[1] = elDialog;
  }

  VARS.noChangeCounter++;
  return arrReturn;
}

export function mp_isTheHouseDirty(VARS, doc = document) {
  if (VARS.mpType === 'item') {
    const mainColumnDM = doc.querySelector('div[hidden] ~ div[class*="__"] div[role="dialog"]');
    if (isContainerDirty(mainColumnDM)) {
      return mainColumnDM;
    }

    const mainColumnPM = doc.querySelector('div[role="navigation"] ~ div[role="main"]');
    if (isContainerDirty(mainColumnPM)) {
      return mainColumnPM;
    }
  } else {
    const mainColumn = doc.querySelector(`[${mainColumnAtt}]`);
    if (mainColumn) {
      if (isContainerDirty(mainColumn)) {
        return mainColumn;
      }
    } else {
      const mainColumnEl = doc.querySelector('div[role="navigation"] ~ div[role="main"]');
      if (mainColumnEl) {
        ensureObserved(mainColumnEl).mutated = false;
        return mainColumnEl;
      }
    }
  }

  VARS.noChangeCounter++;
  return null;
}

export function sf_isTheHouseDirty(VARS, doc = document) {
  const mainColumn = doc.querySelector('div[role="region"] ~ div[role="main"]');
  if (isContainerDirty(mainColumn)) {
    return mainColumn;
  }

  VARS.noChangeCounter++;
  return null;
}

export function vf_isTheHouseDirty(VARS, doc = document) {
  const arrReturn = [null, null];

  const mainColumns = doc.querySelectorAll(
    'div[role="navigation"] ~ div[role="main"] div[role="main"] > div > div > div > div > div'
  );
  const mainColumn = mainColumns.length > 0 ? mainColumns[mainColumns.length - 1] : null;
  if (isContainerDirty(mainColumn)) {
    arrReturn[0] = mainColumn;
  }

  const elDialog = doc.querySelector('div[role="dialog"] div[role="main"]');
  if (isContainerDirty(elDialog)) {
    arrReturn[1] = elDialog;
  }

  VARS.noChangeCounter++;
  return arrReturn;
}

export function pp_isTheHouseDirty(VARS, doc = document) {
  const arrReturn = [null, null];

  const mainColumn = doc.querySelector('div[role="main"]');
  if (isContainerDirty(mainColumn)) {
    arrReturn[0] = mainColumn;
  }

  const elDialog = doc.querySelector('div[role="dialog"]');
  if (isContainerDirty(elDialog)) {
    arrReturn[1] = elDialog;
  }

  VARS.noChangeCounter++;
  return arrReturn;
}
