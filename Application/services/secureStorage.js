import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

const SECURE_STORE_CHUNK_SIZE = 1800;
const volatileFallbackMemory = new Map();

async function withKeystoreRetry(operation, maxAttempts = 3, baseDelayMs = 80) {
  let lastError;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      return await operation();
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts - 1) {
        await new Promise((resolve) => setTimeout(resolve, baseDelayMs * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

export const STORAGE_KEYS = {
  SETUP_COMPLETE_PREFIX: 'gymgo_setup_complete_',
  ACTIVE_WORKOUT_PREFIX: 'gymgo_active_workout_draft_v2_',
  LEGACY_ACTIVE_WORKOUT: 'gymgo_active_workout_draft_v1',
  RECENT_FOODS_PREFIX: 'gymgo_recent_foods_v2_',
  LEGACY_RECENT_FOODS: '@gymgo_recent_foods_v1',
  SMART_PREFS_PREFIX: 'gymgo_smart_notifications_prefs_',
  LEGACY_SMART_PREFS: 'gymgo_smart_notifications_prefs',
  SMART_IDS_PREFIX: 'gymgo_smart_notification_ids_',
  LEGACY_SMART_IDS: 'gymgo_smart_notification_ids',
  SMART_SYNC_PREFIX: 'gymgo_smart_notifications_last_sync_',
  LEGACY_SMART_SYNC: 'gymgo_smart_notifications_last_sync',
  MUSIC_LINKS_PREFIX: 'gymgo_music_links_',
  LEGACY_MUSIC_LINKS: 'gymgo_music_links',
};

function normalizeSecureKey(rawKey) {
  const cleaned = String(rawKey || '')
    .trim()
    .replace(/[^A-Za-z0-9._-]/g, '_');
  return cleaned || 'gymgo_default_key';
}

export function scopeUserKey(prefix, userId) {
  const safeUid = userId
    ? String(userId).trim().replace(/[^A-Za-z0-9_-]/g, '_')
    : 'anonymous';
  return normalizeSecureKey(`${prefix}${safeUid}`);
}

async function clearSecureStoreChunks(safeKey) {
  const chunkCountRaw = await withKeystoreRetry(() =>
    SecureStore.getItemAsync(`${safeKey}__chunks`)
  );
  if (chunkCountRaw) {
    const count = parseInt(chunkCountRaw, 10);
    if (!Number.isNaN(count) && count > 0) {
      const deletions = [];
      for (let i = 0; i < count; i += 1) {
        deletions.push(
          withKeystoreRetry(() => SecureStore.deleteItemAsync(`${safeKey}__chunk_${i}`)).catch(
            () => {}
          )
        );
      }
      await Promise.all(deletions);
    }
    await withKeystoreRetry(() => SecureStore.deleteItemAsync(`${safeKey}__chunks`)).catch(
      () => {}
    );
  }
}

export async function secureGetItem(rawKey) {
  const safeKey = normalizeSecureKey(rawKey);
  if (Platform.OS === 'web') {
    return AsyncStorage.getItem(safeKey);
  }

  try {
    const chunkCountRaw = await withKeystoreRetry(() =>
      SecureStore.getItemAsync(`${safeKey}__chunks`)
    );
    if (chunkCountRaw) {
      const count = parseInt(chunkCountRaw, 10);
      if (!Number.isNaN(count) && count > 0 && count <= 64) {
        const chunkPromises = [];
        for (let i = 0; i < count; i += 1) {
          chunkPromises.push(
            withKeystoreRetry(() => SecureStore.getItemAsync(`${safeKey}__chunk_${i}`))
          );
        }
        const chunks = await Promise.all(chunkPromises);
        if (chunks.some((chunk) => chunk === null || chunk === undefined)) {
          return volatileFallbackMemory.get(safeKey) ?? null;
        }
        return chunks.join('');
      }
    }
    const direct = await withKeystoreRetry(() => SecureStore.getItemAsync(safeKey));
    if (direct !== null && direct !== undefined) {
      return direct;
    }
    return volatileFallbackMemory.get(safeKey) ?? null;
  } catch {
    // Never fall back to unencrypted disk (AsyncStorage) on Android/iOS
    return volatileFallbackMemory.get(safeKey) ?? null;
  }
}

export async function secureSetItem(rawKey, value) {
  const safeKey = normalizeSecureKey(rawKey);
  const strValue = typeof value === 'string' ? value : JSON.stringify(value);

  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(safeKey, strValue);
    return;
  }

  volatileFallbackMemory.set(safeKey, strValue);

  try {
    const prevCountRaw = await withKeystoreRetry(() =>
      SecureStore.getItemAsync(`${safeKey}__chunks`)
    );
    const prevCount = prevCountRaw ? parseInt(prevCountRaw, 10) : 0;

    if (strValue.length <= SECURE_STORE_CHUNK_SIZE) {
      await withKeystoreRetry(() => SecureStore.setItemAsync(safeKey, strValue));
      if (prevCount > 0) {
        await clearSecureStoreChunks(safeKey);
      }
      return;
    }

    const chunks = [];
    for (let offset = 0; offset < strValue.length; offset += SECURE_STORE_CHUNK_SIZE) {
      chunks.push(strValue.slice(offset, offset + SECURE_STORE_CHUNK_SIZE));
    }

    await Promise.all(
      chunks.map((chunk, idx) =>
        withKeystoreRetry(() => SecureStore.setItemAsync(`${safeKey}__chunk_${idx}`, chunk))
      )
    );
    await withKeystoreRetry(() =>
      SecureStore.setItemAsync(`${safeKey}__chunks`, String(chunks.length))
    );
    await withKeystoreRetry(() => SecureStore.deleteItemAsync(safeKey)).catch(() => {});

    if (Number.isFinite(prevCount) && prevCount > chunks.length) {
      const staleDeletions = [];
      for (let i = chunks.length; i < prevCount; i += 1) {
        staleDeletions.push(
          withKeystoreRetry(() => SecureStore.deleteItemAsync(`${safeKey}__chunk_${i}`)).catch(
            () => {}
          )
        );
      }
      await Promise.all(staleDeletions);
    }
  } catch {
    // Keep strictly in volatile RAM after Keystore retries; never persist plaintext
  }
}

export async function secureRemoveItem(rawKey) {
  const safeKey = normalizeSecureKey(rawKey);
  volatileFallbackMemory.delete(safeKey);

  if (Platform.OS === 'web') {
    await AsyncStorage.removeItem(safeKey).catch(() => {});
    return;
  }

  try {
    await clearSecureStoreChunks(safeKey);
    await withKeystoreRetry(() => SecureStore.deleteItemAsync(safeKey)).catch(() => {});
  } catch {
    // Non-fatal
  }
}

export const ExpoSecureStoreAdapter = {
  getItem: secureGetItem,
  setItem: secureSetItem,
  removeItem: secureRemoveItem,
};

/**
 * Purges all user-scoped encrypted keys AND legacy unencrypted AsyncStorage leftovers
 * on logout or account deletion.
 */
export async function purgeAllUserLocalData(userId) {
  const keysToPurge = [
    STORAGE_KEYS.LEGACY_ACTIVE_WORKOUT,
    STORAGE_KEYS.LEGACY_RECENT_FOODS,
    STORAGE_KEYS.LEGACY_SMART_PREFS,
    STORAGE_KEYS.LEGACY_SMART_IDS,
    STORAGE_KEYS.LEGACY_SMART_SYNC,
    STORAGE_KEYS.LEGACY_MUSIC_LINKS,
    scopeUserKey(STORAGE_KEYS.ACTIVE_WORKOUT_PREFIX, null),
    scopeUserKey(STORAGE_KEYS.RECENT_FOODS_PREFIX, null),
    scopeUserKey(STORAGE_KEYS.SMART_PREFS_PREFIX, null),
    scopeUserKey(STORAGE_KEYS.SMART_IDS_PREFIX, null),
    scopeUserKey(STORAGE_KEYS.SMART_SYNC_PREFIX, null),
    scopeUserKey(STORAGE_KEYS.MUSIC_LINKS_PREFIX, null),
  ];

  if (userId) {
    keysToPurge.push(
      scopeUserKey(STORAGE_KEYS.SETUP_COMPLETE_PREFIX, userId),
      scopeUserKey(STORAGE_KEYS.ACTIVE_WORKOUT_PREFIX, userId),
      scopeUserKey(STORAGE_KEYS.RECENT_FOODS_PREFIX, userId),
      scopeUserKey(STORAGE_KEYS.SMART_PREFS_PREFIX, userId),
      scopeUserKey(STORAGE_KEYS.SMART_IDS_PREFIX, userId),
      scopeUserKey(STORAGE_KEYS.SMART_SYNC_PREFIX, userId),
      scopeUserKey(STORAGE_KEYS.MUSIC_LINKS_PREFIX, userId)
    );
  }

  await Promise.allSettled(keysToPurge.map((k) => secureRemoveItem(k)));

  try {
    const legacyAsyncKeys = [
      STORAGE_KEYS.LEGACY_ACTIVE_WORKOUT,
      STORAGE_KEYS.LEGACY_RECENT_FOODS,
      STORAGE_KEYS.LEGACY_SMART_PREFS,
      STORAGE_KEYS.LEGACY_SMART_IDS,
      STORAGE_KEYS.LEGACY_SMART_SYNC,
      STORAGE_KEYS.LEGACY_MUSIC_LINKS,
      ...(userId ? [`gymgo_setup_complete_${userId}`] : []),
    ];
    await AsyncStorage.multiRemove(legacyAsyncKeys);
  } catch {
    // Non-fatal
  }

  // Purge user-scoped offline UI cache & offline sync queue
  try {
    const allKeys = await AsyncStorage.getAllKeys();
    const safeUid = userId ? String(userId).trim().replace(/[^A-Za-z0-9._-]/g, '_') : '';
    const offlineKeys = allKeys.filter((k) => {
      if (safeUid) {
        return (
          k.startsWith(`@gymgo_cache_v1_${safeUid}_`) ||
          k === `@gymgo_offline_queue_v1_${safeUid}`
        );
      }
      return k.startsWith('@gymgo_cache_v1_') || k.startsWith('@gymgo_offline_queue_v1_');
    });
    if (offlineKeys.length > 0) {
      await AsyncStorage.multiRemove(offlineKeys);
    }
  } catch {
    // Non-fatal
  }
}
