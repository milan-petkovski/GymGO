import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';
import { ExpoSecureStoreAdapter } from './services/secureStorage';

const extraConfig =
  Constants?.expoConfig?.extra ||
  Constants?.manifest2?.extra?.expoClient?.extra ||
  {};

const supabaseUrl = String(
  process.env.EXPO_PUBLIC_SUPABASE_URL || extraConfig.supabaseUrl || ''
).trim();
const supabaseAnonKey = String(
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || extraConfig.supabaseAnonKey || ''
).trim();

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Supabase credentials missing.');
}

if (!supabaseUrl.startsWith('https://')) {
  throw new Error('Supabase URL must use HTTPS.');
}

if (supabaseAnonKey.startsWith('sb_secret_')) {
  throw new Error('Refusing to initialize client with a secret Supabase key.');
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
 * Reads the cached/auto-refreshed session from SecureStore instead of forcing a
 * network round-trip before every query, falling back to getUser() only if needed.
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
