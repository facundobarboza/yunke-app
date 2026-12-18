// Web session storage: the browser's localStorage. During static rendering
// (`web.output: "static"`) this module runs in Node, where there is no window,
// so it falls back to an empty, non-persistent store.
export const isServerRender = typeof window === 'undefined';

// localStorage can throw: storage disabled or blocked by the browser's privacy
// settings, or the quota exceeded. Then the session is not persisted: reads act
// as "no stored session" and writes are dropped, so the user stays signed in
// only until the page reloads instead of the app crashing.
function safely<T>(action: () => T, fallback: T): T {
  if (isServerRender) return fallback;
  try {
    return action();
  } catch {
    return fallback;
  }
}

export const authSessionStorage = {
  getItem: (key: string) => safely(() => window.localStorage.getItem(key), null),
  setItem: (key: string, value: string) => safely(() => window.localStorage.setItem(key, value), undefined),
  removeItem: (key: string) => safely(() => window.localStorage.removeItem(key), undefined),
};
