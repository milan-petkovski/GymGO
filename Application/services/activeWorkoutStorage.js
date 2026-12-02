import { getAuthenticatedUser } from '../supabaseClient';
import {
  secureGetItem,
  secureSetItem,
  secureRemoveItem,
  scopeUserKey,
  STORAGE_KEYS,
} from './secureStorage';

const MAX_DRAFT_AGE_MS = 24 * 60 * 60 * 1000;

async function resolveDraftKey(userId = null) {
  const uid = userId || (await getAuthenticatedUser().then((u) => u?.id || null));
  if (!uid) return null;
  return scopeUserKey(STORAGE_KEYS.ACTIVE_WORKOUT_PREFIX, uid);
}

export async function saveActiveWorkoutDraft(draft, userId = null) {
  try {
    if (!draft || !Array.isArray(draft.sessionExercises) || draft.sessionExercises.length === 0) {
      return false;
    }
    const key = await resolveDraftKey(userId);
    if (!key) return false;

    const payload = {
      ...draft,
      savedAt: Date.now(),
    };
    await secureSetItem(key, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export async function loadActiveWorkoutDraft(userId = null) {
  try {
    const key = await resolveDraftKey(userId);
    if (!key) return null;

    const raw = await secureGetItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      !Array.isArray(parsed.sessionExercises) ||
      parsed.sessionExercises.length === 0
    ) {
      await secureRemoveItem(key);
      return null;
    }
    if (parsed.savedAt && Date.now() - Number(parsed.savedAt) > MAX_DRAFT_AGE_MS) {
      await secureRemoveItem(key);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function clearActiveWorkoutDraft(userId = null) {
  try {
    const key = await resolveDraftKey(userId);
    if (key) {
      await secureRemoveItem(key);
    }
    return true;
  } catch {
    return false;
  }
}
