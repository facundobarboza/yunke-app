// Web session storage: the browser's localStorage. During static rendering
// (`web.output: "static"`) this module runs in Node, where there is no window,
// so it falls back to an empty, non-persistent store.
export const isServerRender = typeof window === 'undefined';

export const authSessionStorage = {
  getItem: (key: string) => (isServerRender ? null : window.localStorage.getItem(key)),
  setItem: (key: string, value: string) => {
    if (!isServerRender) window.localStorage.setItem(key, value);
  },
  removeItem: (key: string) => {
    if (!isServerRender) window.localStorage.removeItem(key);
  },
};
