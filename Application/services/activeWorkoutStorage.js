import AsyncStorage from '@react-native-async-storage/async-storage';

const ACTIVE_WORKOUT_KEY = 'gymgo_active_workout_draft_v1';
const MAX_DRAFT_AGE_MS = 24 * 60 * 60 * 1000;

export async function saveActiveWorkoutDraft(draft) {
  try {
    if (!draft || !Array.isArray(draft.sessionExercises) || draft.sessionExercises.length === 0) {
      return false;
    }
    const payload = {
      ...draft,
      savedAt: Date.now(),
    };
    await AsyncStorage.setItem(ACTIVE_WORKOUT_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export async function loadActiveWorkoutDraft() {
  try {
    const raw = await AsyncStorage.getItem(ACTIVE_WORKOUT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      !Array.isArray(parsed.sessionExercises) ||
      parsed.sessionExercises.length === 0
    ) {
      await AsyncStorage.removeItem(ACTIVE_WORKOUT_KEY);
      return null;
    }
    if (parsed.savedAt && Date.now() - Number(parsed.savedAt) > MAX_DRAFT_AGE_MS) {
      await AsyncStorage.removeItem(ACTIVE_WORKOUT_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function clearActiveWorkoutDraft() {
  try {
    await AsyncStorage.removeItem(ACTIVE_WORKOUT_KEY);
    return true;
  } catch {
    return false;
  }
}
