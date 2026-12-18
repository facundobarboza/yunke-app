import { authSessionStorage } from '../sessionStorage.web';

const realStorage = window.localStorage;

function useStorage(storage: Partial<Storage>) {
  Object.defineProperty(window, 'localStorage', { value: storage, configurable: true });
}

afterEach(() => {
  Object.defineProperty(window, 'localStorage', { value: realStorage, configurable: true });
});

describe('authSessionStorage (web)', () => {
  it('reads, writes and removes through localStorage', () => {
    const data = new Map<string, string>();
    useStorage({
      getItem: (k) => data.get(k) ?? null,
      setItem: (k, v) => void data.set(k, v),
      removeItem: (k) => void data.delete(k),
    });

    authSessionStorage.setItem('session', 'token');
    expect(authSessionStorage.getItem('session')).toBe('token');

    authSessionStorage.removeItem('session');
    expect(authSessionStorage.getItem('session')).toBeNull();
  });

  it('does not throw when the browser blocks storage', () => {
    const blocked = () => {
      throw new Error('SecurityError');
    };
    useStorage({ getItem: blocked, setItem: blocked, removeItem: blocked });

    expect(authSessionStorage.getItem('session')).toBeNull();
    expect(() => authSessionStorage.setItem('session', 'token')).not.toThrow();
    expect(() => authSessionStorage.removeItem('session')).not.toThrow();
  });
});
