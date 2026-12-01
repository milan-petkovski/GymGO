import AsyncStorage from '@react-native-async-storage/async-storage';

const RECENT_FOODS_KEY = '@gymgo_recent_foods_v1';
const MAX_RECENT_FOODS = 10;

export async function loadRecentFoods() {
  try {
    const raw = await AsyncStorage.getItem(RECENT_FOODS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item && typeof item.name === 'string' && Number(item.calories) > 0);
  } catch {
    return [];
  }
}

export async function recordRecentFood(entry) {
  if (!entry || !entry.name) return [];
  const calories = Math.round(Number(entry.calories) || 0);
  if (calories <= 0) return [];

  const normalizedName = String(entry.name).trim();
  const cleanEntry = {
    id: `${normalizedName.toLowerCase()}_${calories}`,
    name: normalizedName,
    foodId: entry.foodId || null,
    grams: Number(entry.grams) || null,
    type: entry.type || 'Lunch',
    calories,
    protein: Math.round((Number(entry.protein) || 0) * 10) / 10,
    carbs: Math.round((Number(entry.carbs) || 0) * 10) / 10,
    fats: Math.round((Number(entry.fats) || 0) * 10) / 10,
    loggedAt: Date.now(),
  };

  try {
    const existing = await loadRecentFoods();
    const deduped = existing.filter(
      (item) => item.name.toLowerCase() !== cleanEntry.name.toLowerCase()
    );
    const next = [cleanEntry, ...deduped].slice(0, MAX_RECENT_FOODS);
    await AsyncStorage.setItem(RECENT_FOODS_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [cleanEntry];
  }
}
