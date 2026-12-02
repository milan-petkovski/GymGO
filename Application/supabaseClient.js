import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';
import { ExpoSecureStoreAdapter } from './services/secureStorage';
import { reportNetworkFailure, reportNetworkSuccess } from './services/networkService';

const DEFAULT_FETCH_TIMEOUT_MS = 12000;

function fetchWithTimeout(input, init = {}) {
  const timeoutMs = init?.timeoutMs || DEFAULT_FETCH_TIMEOUT_MS;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const externalSignal = init?.signal;

  let timedOut = false;
  let onExternalAbort = null;

  if (controller && externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      onExternalAbort = () => controller.abort();
      externalSignal.addEventListener('abort', onExternalAbort);
    }
  }

  const timer = controller
    ? setTimeout(() => {
        timedOut = true;
        try {
          controller.abort();
        } catch {
          // Ignore abort cleanup error
        }
      }, timeoutMs)
    : null;

  const nextInit = controller ? { ...init, signal: controller.signal } : init;

  return fetch(input, nextInit)
    .then((response) => {
      if (response && response.status < 500) {
        reportNetworkSuccess();
      } else if (response && (response.status === 502 || response.status === 503 || response.status === 504)) {
        reportNetworkFailure({ status: response.status });
      }
      return response;
    })
    .catch((err) => {
      if (timedOut) {
        const timeoutErr = new Error('Network request timed out');
        timeoutErr.name = 'AbortError';
        timeoutErr.isNetworkError = true;
        reportNetworkFailure(timeoutErr);
        throw timeoutErr;
      }
      reportNetworkFailure(err);
      throw err;
    })
    .finally(() => {
      if (timer) clearTimeout(timer);
      if (externalSignal && onExternalAbort) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    });
}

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
  global: {
    fetch: fetchWithTimeout,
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
