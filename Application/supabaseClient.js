import 'react-native-url-polyfill/auto';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';

const SECURE_STORE_CHUNK_SIZE = 1800;

async function clearSecureStoreChunks(key) {
  const chunkCountRaw = await SecureStore.getItemAsync(`${key}__chunks`);
  if (chunkCountRaw) {
    const count = parseInt(chunkCountRaw, 10);
    if (!Number.isNaN(count) && count > 0) {
      const deletions = [];
      for (let i = 0; i < count; i += 1) {
        deletions.push(SecureStore.deleteItemAsync(`${key}__chunk_${i}`));
      }
      await Promise.all(deletions);
    }
    await SecureStore.deleteItemAsync(`${key}__chunks`);
  }
}

const ExpoSecureStoreAdapter = {
  getItem: async (key) => {
    if (Platform.OS === 'web') {
      return AsyncStorage.getItem(key);
    }
    try {
      const chunkCountRaw = await SecureStore.getItemAsync(`${key}__chunks`);
      if (chunkCountRaw) {
        const count = parseInt(chunkCountRaw, 10);
        if (!Number.isNaN(count) && count > 0) {
          const chunkPromises = [];
          for (let i = 0; i < count; i += 1) {
            chunkPromises.push(SecureStore.getItemAsync(`${key}__chunk_${i}`));
          }
          const chunks = await Promise.all(chunkPromises);
          if (chunks.some((chunk) => chunk === null || chunk === undefined)) {
            return null;
          }
          return chunks.join('');
        }
      }
      return await SecureStore.getItemAsync(key);
    } catch (err) {
      return AsyncStorage.getItem(key);
    }
  },

  setItem: async (key, value) => {
    const strValue = typeof value === 'string' ? value : JSON.stringify(value);
    if (Platform.OS === 'web') {
      await AsyncStorage.setItem(key, strValue);
      return;
    }
    try {
      const prevCountRaw = await SecureStore.getItemAsync(`${key}__chunks`);
      const prevCount = prevCountRaw ? parseInt(prevCountRaw, 10) : 0;

      if (strValue.length <= SECURE_STORE_CHUNK_SIZE) {
        await SecureStore.setItemAsync(key, strValue);
        if (prevCount > 0) {
          await clearSecureStoreChunks(key);
        }
        return;
      }

      const chunks = [];
      for (let offset = 0; offset < strValue.length; offset += SECURE_STORE_CHUNK_SIZE) {
        chunks.push(strValue.slice(offset, offset + SECURE_STORE_CHUNK_SIZE));
      }

      await Promise.all(
        chunks.map((chunk, idx) => SecureStore.setItemAsync(`${key}__chunk_${idx}`, chunk))
      );
      await SecureStore.setItemAsync(`${key}__chunks`, String(chunks.length));
      await SecureStore.deleteItemAsync(key).catch(() => {});

      if (Number.isFinite(prevCount) && prevCount > chunks.length) {
        const staleDeletions = [];
        for (let i = chunks.length; i < prevCount; i += 1) {
          staleDeletions.push(SecureStore.deleteItemAsync(`${key}__chunk_${i}`).catch(() => {}));
        }
        await Promise.all(staleDeletions);
      }
    } catch (err) {
      await AsyncStorage.setItem(key, strValue);
    }
  },

  removeItem: async (key) => {
    if (Platform.OS === 'web') {
      await AsyncStorage.removeItem(key);
      return;
    }
    try {
      await clearSecureStoreChunks(key);
      await SecureStore.deleteItemAsync(key);
    } catch (err) {
      await AsyncStorage.removeItem(key);
    }
  },
};

const extraConfig =
  Constants?.expoConfig?.extra ||
  Constants?.manifest2?.extra?.expoClient?.extra ||
  {};

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || extraConfig.supabaseUrl;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || extraConfig.supabaseAnonKey;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Supabase credentials missing.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: ExpoSecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

/**
 * Fast local-first user resolver.
 * Reads the cached/auto-refreshed session in ~1ms instead of forcing a 200-400ms
 * /auth/v1/user network round-trip before every query, falling back to getUser() only if needed.
 */
export async function getAuthenticatedUser() {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session?.user) {
      return session.user;
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user || null;
  } catch {
    return null;
  }
}
