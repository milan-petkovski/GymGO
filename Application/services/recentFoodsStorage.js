import { getAuthenticatedUser } from '../supabaseClient';
import {
  secureGetItem,
  secureSetItem,
  scopeUserKey,
  STORAGE_KEYS,
} from './secureStorage';

const MAX_RECENT_FOODS = 10;

async function resolveFoodsKey(userId = null) {
  const uid = userId || (await getAuthenticatedUser().then((u) => u?.id || null));
  if (!uid) return null;
  return scopeUserKey(STORAGE_KEYS.RECENT_FOODS_PREFIX, uid);
}

export async function loadRecentFoods(userId = null) {
  try {
    const key = await resolveFoodsKey(userId);
    if (!key) return [];
    const raw = await secureGetItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item &&
        typeof item.name === 'string' &&
        item.name.length <= 120 &&
        Number(item.calories) > 0 &&
        Number(item.calories) <= 15000
    );
  } catch {
    return [];
  }
}

export async function recordRecentFood(entry, userId = null) {
  if (!entry || !entry.name) return [];
  const calories = Math.round(Number(entry.calories) || 0);
  if (calories <= 0 || calories > 15000) return [];

  const normalizedName = String(entry.name).trim().slice(0, 120);
  if (!normalizedName) return [];

  const cleanEntry = {
    id: `${normalizedName.toLowerCase()}_${calories}`,
    name: normalizedName,
    foodId: entry.foodId || null,
    grams: Number(entry.grams) > 0 && Number(entry.grams) <= 5000 ? Number(entry.grams) : null,
    type: entry.type || 'Lunch',
    calories,
    protein: Math.min(1500, Math.max(0, Math.round((Number(entry.protein) || 0) * 10) / 10)),
    carbs: Math.min(1500, Math.max(0, Math.round((Number(entry.carbs) || 0) * 10) / 10)),
    fats: Math.min(1500, Math.max(0, Math.round((Number(entry.fats) || 0) * 10) / 10)),
    loggedAt: Date.now(),
  };

  try {
    const key = await resolveFoodsKey(userId);
    if (!key) return [cleanEntry];
    const existing = await loadRecentFoods(userId);
    const deduped = existing.filter(
      (item) => item.name.toLowerCase() !== cleanEntry.name.toLowerCase()
    );
    const next = [cleanEntry, ...deduped].slice(0, MAX_RECENT_FOODS);
    await secureSetItem(key, JSON.stringify(next));
    return next;
  } catch {
    return [cleanEntry];
  }
}
