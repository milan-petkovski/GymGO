import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase, getAuthenticatedUser } from '../supabaseClient';
import {
  isNetworkError,
  useNetworkStore,
  emitOfflineSyncComplete,
} from './networkService';

const QUEUE_PREFIX = '@gymgo_offline_queue_v1_';
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_PERMANENT_RETRIES = 3;

function isValidUuid(val) {
  return typeof val === 'string' && UUID_REGEX.test(val.trim());
}

function safeUserSegment(userId) {
  return String(userId || 'anonymous')
    .trim()
    .replace(/[^A-Za-z0-9._-]/g, '_');
}

function getQueueKey(userId) {
  return `${QUEUE_PREFIX}${safeUserSegment(userId)}`;
}

export function createOfflineId(prefix = 'offline') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function isOfflineId(id) {
  return typeof id === 'string' && id.startsWith('offline_');
}

export async function readOfflineQueue(userId) {
  if (!userId) return [];
  try {
    const raw = await AsyncStorage.getItem(getQueueKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeOfflineQueue(userId, items) {
  if (!userId) return;
  const safeItems = Array.isArray(items) ? items : [];
  try {
    await AsyncStorage.setItem(getQueueKey(userId), JSON.stringify(safeItems));
  } catch {
    // Non-fatal
  }
  useNetworkStore.getState().setPendingCount(safeItems.length);
}

export async function refreshPendingCount(userId = null) {
  const uid = userId || (await getAuthenticatedUser().then((u) => u?.id || null));
  if (!uid) {
    useNetworkStore.getState().setPendingCount(0);
    return 0;
  }
  const items = await readOfflineQueue(uid);
  useNetworkStore.getState().setPendingCount(items.length);
  return items.length;
}

export async function enqueueOfflineAction(userId, type, payload, options = {}) {
  const uid = userId || (await getAuthenticatedUser().then((u) => u?.id || null));
  if (!uid || !type) return null;

  const existing = await readOfflineQueue(uid);

  // Coalesce local delete against a queued local create so we never send orphan mutations
  if (type === 'DELETE_MEAL' && isOfflineId(payload?.id)) {
    const next = existing.filter(
      (item) => !(item.type === 'LOG_MEAL' && item.payload?.localId === payload.id)
    );
    await writeOfflineQueue(uid, next);
    return { coalesced: true };
  }

  if (type === 'DELETE_SESSION' && isOfflineId(payload?.id)) {
    const next = existing.filter(
      (item) => !(item.type === 'SAVE_WORKOUT' && item.payload?.localId === payload.id)
    );
    await writeOfflineQueue(uid, next);
    return { coalesced: true };
  }

  if (type === 'DELETE_ROUTINE' && isOfflineId(payload?.id)) {
    const next = existing.filter(
      (item) => !(item.type === 'SAVE_ROUTINE' && item.payload?.localId === payload.id)
    );
    await writeOfflineQueue(uid, next);
    return { coalesced: true };
  }

  // Coalesce repeated profile updates into the latest snapshot
  let baseQueue = existing;
  if (type === 'UPDATE_PROFILE') {
    baseQueue = existing.filter((item) => item.type !== 'UPDATE_PROFILE');
  }

  const entry = {
    id: options.id || createOfflineId('mut'),
    type,
    payload: payload || {},
    createdAt: Date.now(),
    attempts: 0,
    partialState: options.partialState || null,
  };

  await writeOfflineQueue(uid, [...baseQueue, entry]);
  return entry;
}

export async function purgeOfflineQueueForUser(userId) {
  try {
    const allKeys = await AsyncStorage.getAllKeys();
    const targetPrefix = userId ? getQueueKey(userId) : QUEUE_PREFIX;
    const matching = allKeys.filter((k) =>
      userId ? k === targetPrefix : k.startsWith(QUEUE_PREFIX)
    );
    if (matching.length > 0) {
      await AsyncStorage.multiRemove(matching);
    }
  } catch {
    // Non-fatal
  }
  useNetworkStore.getState().setPendingCount(0);
}

// ============================================================================
// OVERLAY HELPERS FOR OFFLINE-FIRST UI
// ============================================================================

export async function getPendingOverlay(userId, todayStartMs = null) {
  const items = await readOfflineQueue(userId);
  const startMs =
    typeof todayStartMs === 'number'
      ? todayStartMs
      : new Date(new Date().setHours(0, 0, 0, 0)).getTime();

  const pendingMealsToday = [];
  const deletedMealIds = new Set();
  let pendingWaterTodayMl = 0;
  const pendingWorkouts = [];
  const deletedSessionIds = new Set();
  const pendingRoutines = [];
  const deletedRoutineIds = new Set();
  let latestWeightEntry = null;
  let pendingProfilePatch = null;

  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    const p = item?.payload || {};

    if (item.type === 'LOG_MEAL') {
      const ts = p.logged_at ? new Date(p.logged_at).getTime() : item.createdAt;
      if (ts >= startMs) {
        pendingMealsToday.push({
          id: p.localId || item.id,
          name: p.name,
          type: p.type || 'Lunch',
          calories: Number(p.calories) || 0,
          protein: Number(p.protein) || 0,
          carbs: Number(p.carbs) || 0,
          fats: Number(p.fats) || 0,
          logged_at: p.logged_at || new Date(item.createdAt).toISOString(),
          isPendingSync: true,
        });
      }
    } else if (item.type === 'DELETE_MEAL' && p.id) {
      deletedMealIds.add(p.id);
    } else if (item.type === 'LOG_WATER') {
      const ts = p.logged_at ? new Date(p.logged_at).getTime() : item.createdAt;
      if (ts >= startMs) {
        pendingWaterTodayMl += Number(p.amount_ml) || 0;
      }
    } else if (item.type === 'SAVE_WORKOUT') {
      const sessionExercises = Array.isArray(p.sessionExercises) ? p.sessionExercises : [];
      pendingWorkouts.push({
        id: p.localId || item.id,
        workout_id: isValidUuid(p.resolvedTemplateId) ? p.resolvedTemplateId : null,
        started_at: p.started_at,
        completed_at: p.completed_at,
        duration_seconds: Number(p.duration_seconds) || 0,
        calories_burned: Number(p.calories_burned) || 0,
        feeling: p.feeling || 'good',
        notes: p.notes || '',
        status: 'completed',
        isPendingSync: true,
        workouts: p.workoutName ? { name: p.workoutName } : null,
        workout_session_exercises: sessionExercises.map((ex, idx) => ({
          id: `${p.localId || item.id}_ex_${idx}`,
          exercise_id: ex.id,
          exercises: {
            name: ex.name,
            muscle_groups: Array.isArray(ex.muscle_groups) ? ex.muscle_groups : [],
          },
          exercise_sets: (ex.sets || []).map((s) => ({
            weight_kg: parseFloat(s.weight) || 0,
            reps_completed: parseInt(s.reps, 10) || 0,
            is_warmup: false,
          })),
        })),
      });
    } else if (item.type === 'DELETE_SESSION' && p.id) {
      deletedSessionIds.add(p.id);
    } else if (item.type === 'SAVE_ROUTINE') {
      pendingRoutines.push({
        id: p.localId || item.id,
        name: p.name,
        description: p.description || `${(p.sessionExercises || []).length} exercises • Custom Routine`,
        difficulty: 'intermediate',
        estimated_duration_minutes: Math.max(20, (p.sessionExercises || []).length * 10),
        category: 'Strength',
        is_public: false,
        is_template: true,
        created_by: userId,
        target_muscle_groups: p.target_muscle_groups || [],
        isPendingSync: true,
        workout_exercises: (p.sessionExercises || []).map((ex, idx) => ({
          id: `${p.localId || item.id}_we_${idx}`,
          order_index: idx + 1,
          sets: Math.max(1, (ex.sets || []).length),
          reps: String(ex.sets?.[0]?.reps || ex.targetRepRange || '10'),
          weight_kg: parseFloat(ex.sets?.[0]?.weight) || null,
          exercises: {
            id: ex.id,
            name: ex.name,
            muscle_groups: ex.muscle_groups || [],
            category: ex.category || 'strength',
            equipment_type: ex.equipment_type || 'free_weight',
          },
        })),
      });
    } else if (item.type === 'DELETE_ROUTINE' && p.id) {
      deletedRoutineIds.add(p.id);
    } else if (item.type === 'LOG_WEIGHT') {
      latestWeightEntry = {
        weight_kg: Number(p.weight_kg),
        measured_at: p.measured_at,
        notes: p.notes || '',
        isPendingSync: true,
      };
    } else if (item.type === 'UPDATE_PROFILE') {
      pendingProfilePatch = { ...(pendingProfilePatch || {}), ...p };
    }
  }

  return {
    pendingCount: items.length,
    pendingMealsToday: pendingMealsToday.reverse(),
    deletedMealIds,
    pendingWaterTodayMl,
    pendingWorkouts: pendingWorkouts.reverse(),
    deletedSessionIds,
    pendingRoutines: pendingRoutines.reverse(),
    deletedRoutineIds,
    latestWeightEntry,
    pendingProfilePatch,
  };
}

// ============================================================================
// SERVER SYNC EXECUTION
// ============================================================================

async function ensureServerExerciseId(ex, userId) {
  if (isValidUuid(ex?.id)) {
    return ex.id;
  }
  const cleanName = String(ex?.name || '').trim();
  const { data: existing, error: findErr } = await supabase
    .from('exercises')
    .select('id')
    .ilike('name', cleanName)
    .limit(1)
    .maybeSingle();

  if (findErr) throw findErr;
  if (existing?.id) return existing.id;

  const { data: created, error: createErr } = await supabase
    .from('exercises')
    .insert({
      name: cleanName || 'Custom Exercise',
      category: ex?.category || 'strength',
      equipment_type: ex?.equipment_type || 'free_weight',
      muscle_groups: Array.isArray(ex?.muscle_groups) ? ex.muscle_groups : [],
      secondary_muscles: Array.isArray(ex?.secondary_muscles) ? ex.secondary_muscles : [],
      is_active: true,
      created_by: userId,
    })
    .select('id')
    .single();

  if (createErr) throw createErr;
  return created.id;
}

async function executeQueuedItem(item, userId) {
  const p = item.payload || {};

  switch (item.type) {
    case 'LOG_MEAL': {
      const { error } = await supabase.from('nutrition_logs').insert({
        user_id: userId,
        name: String(p.name || 'Quick Meal').trim(),
        type: p.type || 'Lunch',
        calories: Math.max(0, Math.round(Number(p.calories) || 0)),
        protein: Math.max(0, Number(p.protein) || 0),
        carbs: Math.max(0, Number(p.carbs) || 0),
        fats: Math.max(0, Number(p.fats) || 0),
        ...(p.logged_at ? { logged_at: p.logged_at } : {}),
      });
      if (error) throw error;
      return;
    }

    case 'DELETE_MEAL': {
      if (!isValidUuid(p.id)) return;
      const { error } = await supabase
        .from('nutrition_logs')
        .delete()
        .eq('id', p.id)
        .eq('user_id', userId);
      if (error) throw error;
      return;
    }

    case 'LOG_WATER': {
      const { error } = await supabase.from('hydration_logs').insert({
        user_id: userId,
        amount_ml: Math.max(1, Math.round(Number(p.amount_ml) || 0)),
        ...(p.logged_at ? { logged_at: p.logged_at } : {}),
      });
      if (error) throw error;
      return;
    }

    case 'LOG_WEIGHT': {
      const weightKg = Number(p.weight_kg);
      if (!Number.isFinite(weightKg) || weightKg <= 0) return;

      const { error: measErr } = await supabase.from('body_measurements').insert({
        user_id: userId,
        weight_kg: weightKg,
        measured_at: p.measured_at,
        notes: p.notes || null,
      });
      if (measErr) throw measErr;

      const { error: profErr } = await supabase
        .from('profiles')
        .update({ weight_kg: weightKg, updated_at: new Date().toISOString() })
        .eq('id', userId);
      if (profErr) throw profErr;
      return;
    }

    case 'UPDATE_PROFILE': {
      const { error } = await supabase
        .from('profiles')
        .update({
          ...p,
          updated_at: new Date().toISOString(),
        })
        .eq('id', userId);
      if (error) throw error;
      return;
    }

    case 'DELETE_SESSION': {
      if (!isValidUuid(p.id)) return;
      const sessExIds = Array.isArray(p.sessionExerciseIds) ? p.sessionExerciseIds.filter(isValidUuid) : [];
      if (sessExIds.length > 0) {
        await supabase.from('exercise_sets').delete().in('session_exercise_id', sessExIds);
        await supabase.from('workout_session_exercises').delete().eq('session_id', p.id);
      }
      const { error } = await supabase
        .from('workout_sessions')
        .delete()
        .eq('id', p.id)
        .eq('user_id', userId);
      if (error) throw error;
      return;
    }

    case 'DELETE_ROUTINE': {
      if (!isValidUuid(p.id)) return;
      await supabase.from('workout_exercises').delete().eq('workout_id', p.id);
      const { error } = await supabase
        .from('workouts')
        .delete()
        .eq('id', p.id)
        .eq('created_by', userId);
      if (error) throw error;
      return;
    }

    case 'SAVE_ROUTINE': {
      const sessionExercises = Array.isArray(p.sessionExercises) ? p.sessionExercises : [];
      if (sessionExercises.length === 0) return;

      const resolvedExerciseIds = await Promise.all(
        sessionExercises.map((ex) => ensureServerExerciseId(ex, userId))
      );

      let workoutId = item.partialState?.createdWorkoutId || null;
      if (!workoutId) {
        const { data: createdWorkout, error: wErr } = await supabase
          .from('workouts')
          .insert({
            name: p.name,
            description: p.description || `${sessionExercises.length} exercises • Custom Routine`,
            difficulty: 'intermediate',
            estimated_duration_minutes: Math.max(20, sessionExercises.length * 10),
            category: 'Strength',
            is_public: false,
            is_template: true,
            created_by: userId,
            target_muscle_groups: Array.isArray(p.target_muscle_groups)
              ? p.target_muscle_groups
              : [],
          })
          .select('id')
          .single();

        if (wErr) throw wErr;
        workoutId = createdWorkout.id;
        item.partialState = { ...(item.partialState || {}), createdWorkoutId: workoutId };
      }

      const templateExercisesPayload = sessionExercises.map((ex, idx) => {
        const parsedW = parseFloat(ex.sets?.[0]?.weight);
        return {
          workout_id: workoutId,
          exercise_id: resolvedExerciseIds[idx],
          order_index: idx + 1,
          sets: Math.max(1, (ex.sets || []).length),
          reps: String(ex.sets?.[0]?.reps || ex.targetRepRange || '10'),
          weight_kg: Number.isFinite(parsedW) && parsedW > 0 ? parsedW : null,
          rest_seconds: Number(ex.templateRestSeconds) > 0 ? Number(ex.templateRestSeconds) : 90,
        };
      });

      await supabase.from('workout_exercises').delete().eq('workout_id', workoutId);
      const { error: teErr } = await supabase
        .from('workout_exercises')
        .insert(templateExercisesPayload);
      if (teErr) throw teErr;
      return;
    }

    case 'SAVE_WORKOUT': {
      const sessionExercises = Array.isArray(p.sessionExercises) ? p.sessionExercises : [];
      if (sessionExercises.length === 0) return;

      const resolvedExerciseIds = await Promise.all(
        sessionExercises.map((ex) => ensureServerExerciseId(ex, userId))
      );

      let sessionId = item.partialState?.createdSessionId || null;
      if (!sessionId) {
        const { data: session, error: sErr } = await supabase
          .from('workout_sessions')
          .insert({
            user_id: userId,
            workout_id: isValidUuid(p.resolvedTemplateId) ? p.resolvedTemplateId : null,
            started_at: p.started_at,
            completed_at: p.completed_at,
            duration_seconds: Math.min(86400, Math.max(0, Number(p.duration_seconds) || 0)),
            status: 'completed',
            notes: String(p.notes || '').trim().slice(0, 1000),
            feeling: p.feeling || 'good',
            calories_burned: Math.min(25000, Math.max(0, Number(p.calories_burned) || 0)),
          })
          .select('id')
          .single();

        if (sErr) throw sErr;
        sessionId = session.id;
        item.partialState = { ...(item.partialState || {}), createdSessionId: sessionId };
      } else {
        // Clean any partial child rows before re-inserting so retry is 100% idempotent
        const { data: prevEx } = await supabase
          .from('workout_session_exercises')
          .select('id')
          .eq('session_id', sessionId);
        const prevExIds = (prevEx || []).map((r) => r.id).filter(Boolean);
        if (prevExIds.length > 0) {
          await supabase.from('exercise_sets').delete().in('session_exercise_id', prevExIds);
          await supabase.from('workout_session_exercises').delete().eq('session_id', sessionId);
        }
      }

      const sessionExercisesPayload = sessionExercises.map((_, i) => ({
        session_id: sessionId,
        exercise_id: resolvedExerciseIds[i],
        order_index: i,
      }));

      const { data: insertedSessionExRows, error: seErr } = await supabase
        .from('workout_session_exercises')
        .insert(sessionExercisesPayload)
        .select('id, order_index');

      if (seErr) throw seErr;

      const sessionExIdByOrder = new Map(
        (insertedSessionExRows || []).map((row) => [row.order_index, row.id])
      );

      const allSetsToInsert = [];
      sessionExercises.forEach((ex, i) => {
        const sExId = sessionExIdByOrder.get(i);
        if (!sExId) return;
        (ex.sets || []).forEach((set, sIdx) => {
          const repsVal = parseInt(set.reps, 10);
          if (!repsVal || repsVal <= 0) return;
          allSetsToInsert.push({
            session_exercise_id: sExId,
            set_number: sIdx + 1,
            reps_completed: repsVal,
            weight_kg: parseFloat(set.weight) || 0,
          });
        });
      });

      if (allSetsToInsert.length > 0) {
        const { error: setsErr } = await supabase.from('exercise_sets').insert(allSetsToInsert);
        if (setsErr) throw setsErr;
      }
      return;
    }

    default:
      return;
  }
}

let isFlushing = false;

export async function flushOfflineQueue(userId = null) {
  if (isFlushing) return { synced: 0, remaining: useNetworkStore.getState().pendingCount };
  const uid = userId || (await getAuthenticatedUser().then((u) => u?.id || null));
  if (!uid) return { synced: 0, remaining: 0 };

  const queue = await readOfflineQueue(uid);
  if (queue.length === 0) {
    useNetworkStore.getState().setPendingCount(0);
    return { synced: 0, remaining: 0 };
  }

  isFlushing = true;
  useNetworkStore.getState().setSyncState({ isSyncing: true, lastSyncError: null });

  let synced = 0;
  const processedIds = new Set();
  const updatedById = new Map();
  let hitNetworkStop = false;

  try {
    for (let i = 0; i < queue.length; i += 1) {
      const item = queue[i];
      if (hitNetworkStop) {
        continue;
      }

      try {
        await executeQueuedItem(item, uid);
        synced += 1;
        processedIds.add(item.id);
      } catch (err) {
        if (isNetworkError(err)) {
          hitNetworkStop = true;
          updatedById.set(item.id, item);
        } else {
          const nextAttempts = (Number(item.attempts) || 0) + 1;
          if (nextAttempts < MAX_PERMANENT_RETRIES) {
            updatedById.set(item.id, { ...item, attempts: nextAttempts });
          } else {
            processedIds.add(item.id);
          }
          // After MAX_PERMANENT_RETRIES of non-network errors, drop poison item so it doesn't block the queue
        }
      }
    }

    // Re-read latest queue so mutations enqueued while flushing are never overwritten
    const latestQueue = await readOfflineQueue(uid);
    const remaining = latestQueue
      .filter((item) => !processedIds.has(item.id))
      .map((item) => (updatedById.has(item.id) ? updatedById.get(item.id) : item));

    await writeOfflineQueue(uid, remaining);

    if (synced > 0) {
      useNetworkStore.getState().setSyncState({
        lastSyncedAt: Date.now(),
        lastSyncedCount: synced,
      });
      emitOfflineSyncComplete({ synced, remaining: remaining.length });
    }

    return { synced, remaining: remaining.length };
  } finally {
    isFlushing = false;
    useNetworkStore.getState().setSyncState({ isSyncing: false });
  }
}
