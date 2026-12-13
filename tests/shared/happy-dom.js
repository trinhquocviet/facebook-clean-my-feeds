import { Window } from 'happy-dom';

const DEFAULT_URL = 'https://www.facebook.com/';

export function createSharedDom(defaultUrl = DEFAULT_URL) {
  const window = new Window({ url: defaultUrl });
  const document = window.document;

  const setHTML = (html = '') => {
    document.body.innerHTML = html;
    return document.body;
  };

  const reset = (html = '', url = defaultUrl) => {
    document.head.innerHTML = '';
    document.body.innerHTML = html;
    document.documentElement.getAttributeNames().forEach((attr) => {
      document.documentElement.removeAttribute(attr);
    });
    window.localStorage?.clear?.();
    if (url && window.location.href !== url) {
      window.happyDOM?.setURL?.(url);
    }
    return document;
  };

  const cleanup = () => window.happyDOM?.close?.();

  return { window, document, setHTML, reset, cleanup };
}

export function installGlobalDom(dom) {
  const hadWindow = Object.prototype.hasOwnProperty.call(globalThis, 'window');
  const hadDocument = Object.prototype.hasOwnProperty.call(globalThis, 'document');
  const prevWindow = globalThis.window;
  const prevDocument = globalThis.document;

  globalThis.window = dom.window;
  globalThis.document = dom.document;

  return () => {
    if (hadWindow) globalThis.window = prevWindow;
    else delete globalThis.window;

    if (hadDocument) globalThis.document = prevDocument;
    else delete globalThis.document;
  };
}
