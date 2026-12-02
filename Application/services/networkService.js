import { AppState, Platform } from 'react-native';
import Constants from 'expo-constants';
import { create } from 'zustand';
import { isNetworkError } from './networkErrors';

export { isNetworkError };

const extraConfig =
  Constants?.expoConfig?.extra ||
  Constants?.manifest2?.extra?.expoClient?.extra ||
  {};

const HEALTHCHECK_URL = String(
  process.env.EXPO_PUBLIC_SUPABASE_URL || extraConfig.supabaseUrl || ''
)
  .trim()
  .replace(/\/+$/, '');

const HEALTHCHECK_KEY = String(
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || extraConfig.supabaseAnonKey || ''
).trim();

export const useNetworkStore = create((set) => ({
  isOnline: true,
  isChecking: false,
  isSyncing: false,
  pendingCount: 0,
  lastSyncedAt: null,
  lastSyncedCount: 0,
  lastSyncError: null,
  setOnline: (isOnline) => set((state) => (state.isOnline === isOnline ? state : { isOnline })),
  setChecking: (isChecking) => set({ isChecking }),
  setSyncState: (patch) => set((state) => ({ ...state, ...patch })),
  setPendingCount: (pendingCount) =>
    set((state) => (state.pendingCount === pendingCount ? state : { pendingCount })),
}));

const reconnectListeners = new Set();
const syncCompleteListeners = new Set();

export function onNetworkReconnect(listener) {
  if (typeof listener !== 'function') return () => {};
  reconnectListeners.add(listener);
  return () => reconnectListeners.delete(listener);
}

export function onOfflineSyncComplete(listener) {
  if (typeof listener !== 'function') return () => {};
  syncCompleteListeners.add(listener);
  return () => syncCompleteListeners.delete(listener);
}

export function emitOfflineSyncComplete(summary = {}) {
  syncCompleteListeners.forEach((fn) => {
    try {
      fn(summary);
    } catch {
      // Non-fatal listener guard
    }
  });
}

function notifyReconnect() {
  reconnectListeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // Non-fatal listener guard
    }
  });
}

export function reportNetworkSuccess() {
  const prev = useNetworkStore.getState().isOnline;
  if (!prev) {
    useNetworkStore.getState().setOnline(true);
    notifyReconnect();
  }
}

export function reportNetworkFailure(err) {
  if (err && !isNetworkError(err)) return;
  const prev = useNetworkStore.getState().isOnline;
  if (prev) {
    useNetworkStore.getState().setOnline(false);
  }
}

let inFlightCheck = null;

export async function checkConnectivityNow(timeoutMs = 4000) {
  if (inFlightCheck) return inFlightCheck;

  inFlightCheck = (async () => {
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.onLine === false) {
      useNetworkStore.getState().setOnline(false);
      return false;
    }

    if (!HEALTHCHECK_URL) {
      return useNetworkStore.getState().isOnline;
    }

    useNetworkStore.getState().setChecking(true);
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = setTimeout(() => {
      try {
        controller?.abort();
      } catch {
        // Ignore abort cleanup error
      }
    }, timeoutMs);

    try {
      const headers = HEALTHCHECK_KEY ? { apikey: HEALTHCHECK_KEY } : {};
      const response = await fetch(`${HEALTHCHECK_URL}/auth/v1/health`, {
        method: 'GET',
        headers,
        signal: controller?.signal,
        cache: 'no-store',
      });
      const reachable = Boolean(response && response.status < 500);
      if (reachable) {
        reportNetworkSuccess();
      } else {
        useNetworkStore.getState().setOnline(false);
      }
      return reachable;
    } catch {
      useNetworkStore.getState().setOnline(false);
      return false;
    } finally {
      clearTimeout(timer);
      useNetworkStore.getState().setChecking(false);
      inFlightCheck = null;
    }
  })();

  return inFlightCheck;
}

let monitorRefCount = 0;
let stopMonitorFn = null;

export function startNetworkMonitoring({ onAppActive, onAppBackground } = {}) {
  monitorRefCount += 1;
  if (stopMonitorFn) {
    return () => {
      monitorRefCount = Math.max(0, monitorRefCount - 1);
      if (monitorRefCount === 0 && stopMonitorFn) {
        stopMonitorFn();
        stopMonitorFn = null;
      }
    };
  }

  let offlinePollTimer = null;

  const schedulePollIfOffline = () => {
    if (offlinePollTimer) {
      clearInterval(offlinePollTimer);
      offlinePollTimer = null;
    }
    if (!useNetworkStore.getState().isOnline) {
      offlinePollTimer = setInterval(() => {
        if (AppState.currentState === 'active' || Platform.OS === 'web') {
          checkConnectivityNow(3500).catch(() => {});
        }
      }, 7000);
    }
  };

  const unsubscribeStore = useNetworkStore.subscribe((state, prevState) => {
    if (state.isOnline !== prevState.isOnline) {
      schedulePollIfOffline();
    }
  });

  const appStateSub = AppState.addEventListener('change', (nextState) => {
    if (nextState === 'active') {
      if (typeof onAppActive === 'function') onAppActive();
      checkConnectivityNow(4000).then((online) => {
        if (online) notifyReconnect();
      });
    } else if (nextState === 'background' || nextState === 'inactive') {
      if (typeof onAppBackground === 'function') onAppBackground();
    }
  });

  let webOnlineHandler = null;
  let webOfflineHandler = null;
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    webOnlineHandler = () => {
      checkConnectivityNow(3500).then((online) => {
        if (online) notifyReconnect();
      });
    };
    webOfflineHandler = () => {
      useNetworkStore.getState().setOnline(false);
    };
    window.addEventListener('online', webOnlineHandler);
    window.addEventListener('offline', webOfflineHandler);
  }

  checkConnectivityNow(4000).catch(() => {});
  schedulePollIfOffline();

  stopMonitorFn = () => {
    if (offlinePollTimer) clearInterval(offlinePollTimer);
    unsubscribeStore();
    appStateSub?.remove?.();
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (webOnlineHandler) window.removeEventListener('online', webOnlineHandler);
      if (webOfflineHandler) window.removeEventListener('offline', webOfflineHandler);
    }
  };

  return () => {
    monitorRefCount = Math.max(0, monitorRefCount - 1);
    if (monitorRefCount === 0 && stopMonitorFn) {
      stopMonitorFn();
      stopMonitorFn = null;
    }
  };
}
