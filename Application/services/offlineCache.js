import AsyncStorage from '@react-native-async-storage/async-storage';

const CACHE_PREFIX = '@gymgo_cache_v1_';

function safeSegment(value) {
  return String(value || 'anonymous')
    .trim()
    .replace(/[^A-Za-z0-9._-]/g, '_');
}

function buildCacheKey(userId, namespace) {
  return `${CACHE_PREFIX}${safeSegment(userId)}_${safeSegment(namespace)}`;
}

export async function readOfflineCache(userId, namespace, maxAgeMs = null) {
  if (!userId || !namespace) return null;
  try {
    const raw = await AsyncStorage.getItem(buildCacheKey(userId, namespace));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !('data' in parsed)) return null;
    if (
      typeof maxAgeMs === 'number' &&
      maxAgeMs > 0 &&
      parsed.cachedAt &&
      Date.now() - Number(parsed.cachedAt) > maxAgeMs
    ) {
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

export async function writeOfflineCache(userId, namespace, data) {
  if (!userId || !namespace) return false;
  try {
    const payload = {
      cachedAt: Date.now(),
      data,
    };
    await AsyncStorage.setItem(buildCacheKey(userId, namespace), JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export async function readEntitlementCache(userId) {
  const cached = await readOfflineCache(userId, 'entitlements');
  if (!cached || typeof cached !== 'object') {
    return { isPremium: false, purchasedProgramIds: [] };
  }
  return {
    isPremium: Boolean(cached.isPremium),
    purchasedProgramIds: Array.isArray(cached.purchasedProgramIds)
      ? cached.purchasedProgramIds
      : [],
  };
}

export async function writeEntitlementCache(userId, { isPremium, purchasedProgramIds }) {
  if (!userId) return false;
  const existing = await readEntitlementCache(userId);
  const next = {
    isPremium: typeof isPremium === 'boolean' ? isPremium : existing.isPremium,
    purchasedProgramIds: Array.isArray(purchasedProgramIds)
      ? Array.from(new Set(purchasedProgramIds.filter(Boolean)))
      : existing.purchasedProgramIds,
  };
  return writeOfflineCache(userId, 'entitlements', next);
}

export async function purgeOfflineCacheForUser(userId) {
  try {
    const allKeys = await AsyncStorage.getAllKeys();
    const targetPrefix = userId ? `${CACHE_PREFIX}${safeSegment(userId)}_` : CACHE_PREFIX;
    const matching = allKeys.filter((k) => k.startsWith(targetPrefix));
    if (matching.length > 0) {
      await AsyncStorage.multiRemove(matching);
    }
  } catch {
    // Non-fatal
  }
}
