// Native session storage: the Supabase session lives in the device keychain/keystore.
import * as SecureStore from 'expo-secure-store';

export const authSessionStorage = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
};

export const isServerRender = false;
