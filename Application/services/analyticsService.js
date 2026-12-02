import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { useNetworkStore, onNetworkReconnect } from './networkService';

const DEFAULT_MEASUREMENT_ID = 'G-V7BCVH74J4';
const CLIENT_ID_KEY = '@gymgo_ga_client_id_v1';
const QUEUE_KEY = '@gymgo_ga_queue_v1';
const MAX_QUEUED_EVENTS = 50;
const MAX_BATCH_SIZE = 25;
const SESSION_TIMEOUT_MS = 30 * 60 * 1000;

function getExtraConfig() {
  return (
    Constants?.expoConfig?.extra ||
    Constants?.manifest2?.extra?.expoClient?.extra ||
    {}
  );
}

function getAnalyticsCredentials() {
  const extra = getExtraConfig();
  const measurementId = String(
    process.env.EXPO_PUBLIC_GA4_MEASUREMENT_ID ||
      extra.ga4MeasurementId ||
      DEFAULT_MEASUREMENT_ID
  ).trim();
  const apiSecret = String(
    process.env.EXPO_PUBLIC_GA4_API_SECRET || extra.ga4ApiSecret || ''
  ).trim();
  return { measurementId, apiSecret };
}

function getAppVersion() {
  return String(
    Constants?.expoConfig?.version ||
      Constants?.manifest2?.extra?.expoClient?.version ||
      '1.0.3'
  );
}

let cachedClientId = null;
let sessionId = String(Math.floor(Date.now() / 1000));
let lastActivityMs = Date.now();
let isFlushing = false;
let initialized = false;

async function getClientId() {
  if (cachedClientId) return cachedClientId;
  try {
    const stored = await AsyncStorage.getItem(CLIENT_ID_KEY);
    if (stored) {
      cachedClientId = stored;
      return cachedClientId;
    }
    const rand1 = Math.floor(Math.random() * 1e9);
    const rand2 = Math.floor(Date.now() / 1000);
    cachedClientId = `${rand1}.${rand2}`;
    await AsyncStorage.setItem(CLIENT_ID_KEY, cachedClientId);
    return cachedClientId;
  } catch {
    cachedClientId = `${Math.floor(Math.random() * 1e9)}.${Math.floor(Date.now() / 1000)}`;
    return cachedClientId;
  }
}

function getActiveSessionId() {
  const now = Date.now();
  if (now - lastActivityMs > SESSION_TIMEOUT_MS) {
    sessionId = String(Math.floor(now / 1000));
  }
  lastActivityMs = now;
  return sessionId;
}

function sanitizeEventName(name) {
  return String(name || 'custom_event')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/^[^a-z]+/, 'e_')
    .slice(0, 40);
}

function sanitizeParams(rawParams = {}) {
  const clean = {};
  if (!rawParams || typeof rawParams !== 'object') return clean;

  Object.keys(rawParams).forEach((rawKey) => {
    const key = String(rawKey || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_')
      .slice(0, 40);
    if (!key) return;
    // Strip any accidental PII keys
    if (
      key.includes('email') ||
      key.includes('password') ||
      key.includes('phone') ||
      key.includes('token') ||
      key.includes('address')
    ) {
      return;
    }
    const val = rawParams[rawKey];
    if (val === null || val === undefined) return;
    if (typeof val === 'number') {
      if (Number.isFinite(val)) clean[key] = val;
    } else if (typeof val === 'boolean') {
      clean[key] = val ? 1 : 0;
    } else {
      clean[key] = String(val).slice(0, 100);
    }
  });

  return clean;
}

async function readEventQueue() {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeEventQueue(events) {
  try {
    const trimmed = (Array.isArray(events) ? events : []).slice(-MAX_QUEUED_EVENTS);
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(trimmed));
  } catch {
    // Non-fatal
  }
}

async function postEventsToGA4(events) {
  const { measurementId, apiSecret } = getAnalyticsCredentials();
  if (!measurementId || !apiSecret || !Array.isArray(events) || events.length === 0) {
    return false;
  }

  const clientId = await getClientId();
  const endpoint = `https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(
    measurementId
  )}&api_secret=${encodeURIComponent(apiSecret)}`;

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = setTimeout(() => {
    try {
      controller?.abort();
    } catch {
      // Ignore abort cleanup error
    }
  }, 6000);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller?.signal,
      body: JSON.stringify({
        client_id: clientId,
        events: events.slice(0, MAX_BATCH_SIZE),
      }),
    });
    return Boolean(res && res.ok);
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export async function flushAnalyticsQueue() {
  if (isFlushing || !useNetworkStore.getState().isOnline) return;
  const { apiSecret } = getAnalyticsCredentials();
  if (!apiSecret) return;

  isFlushing = true;
  try {
    let queue = await readEventQueue();
    while (queue.length > 0 && useNetworkStore.getState().isOnline) {
      const batch = queue.slice(0, MAX_BATCH_SIZE);
      const ok = await postEventsToGA4(batch);
      if (!ok) break;
      queue = queue.slice(batch.length);
      await writeEventQueue(queue);
    }
  } finally {
    isFlushing = false;
  }
}

export async function trackAppEvent(eventName, params = {}) {
  const safeName = sanitizeEventName(eventName);
  const safeParams = {
    session_id: getActiveSessionId(),
    engagement_time_msec: 100,
    platform: Platform.OS,
    app_version: getAppVersion(),
    ...sanitizeParams(params),
  };

  // On web, prefer gtag directly when loaded
  if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.gtag === 'function') {
    window.gtag('event', safeName, safeParams);
    return;
  }

  const { apiSecret } = getAnalyticsCredentials();
  if (!apiSecret) {
    return;
  }

  const eventPayload = {
    name: safeName,
    params: safeParams,
  };

  if (!useNetworkStore.getState().isOnline) {
    const queue = await readEventQueue();
    queue.push(eventPayload);
    await writeEventQueue(queue);
    return;
  }

  const sent = await postEventsToGA4([eventPayload]);
  if (!sent) {
    const queue = await readEventQueue();
    queue.push(eventPayload);
    await writeEventQueue(queue);
  }
}

export function trackScreenView(screenName) {
  if (!screenName) return;
  trackAppEvent('screen_view', {
    screen_name: String(screenName).slice(0, 60),
    screen_class: String(screenName).slice(0, 60),
  }).catch(() => {});
}

export function trackAppException(error, fatal = false) {
  const desc = error
    ? `${error.name || 'Error'}: ${error.message || String(error)}`.slice(0, 100)
    : 'Unknown error';
  trackAppEvent('app_exception', {
    description: desc,
    fatal: Boolean(fatal),
  }).catch(() => {});
}

export function initAnalytics() {
  if (initialized) return () => {};
  initialized = true;

  trackAppEvent('app_open', {
    is_online: useNetworkStore.getState().isOnline,
  }).catch(() => {});

  flushAnalyticsQueue().catch(() => {});

  const unsub = onNetworkReconnect(() => {
    flushAnalyticsQueue().catch(() => {});
  });

  return () => {
    unsub();
    initialized = false;
  };
}
