import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { getAuthenticatedUser } from '../supabaseClient';
import {
  secureGetItem,
  secureSetItem,
  secureRemoveItem,
  scopeUserKey,
  STORAGE_KEYS,
} from './secureStorage';
import {
  calculateMuscleRecovery,
  calculateStreak,
  generateSmartRoutine,
  MUSCLE_GROUPS,
} from './smartEngine';
import { BUILTIN_WORKOUT_TEMPLATES } from '../data/workoutCatalog';

const SMART_CHANNEL_ID = 'gymgo-smart-coach-private';

async function resolveSmartKeys(userId = null) {
  const uid = userId || (await getAuthenticatedUser().then((u) => u?.id || null));
  return {
    prefsKey: scopeUserKey(STORAGE_KEYS.SMART_PREFS_PREFIX, uid),
    idsKey: scopeUserKey(STORAGE_KEYS.SMART_IDS_PREFIX, uid),
    syncKey: scopeUserKey(STORAGE_KEYS.SMART_SYNC_PREFIX, uid),
  };
}

export const DEFAULT_SMART_NOTIFICATION_PREFS = {
  enabled: true,
  workoutReminders: true,
  hydrationAndFuel: true,
  recoveryAlerts: true,
  reminderHour: null, // null = auto-learn from workout history
  reminderMinute: 30,
};

let NotificationsMod = null;
let handlerConfigured = false;
let channelReady = false;

function isExpoGoOnAndroid() {
  return (
    Platform.OS === 'android' &&
    (Constants?.appOwnership === 'expo' || Constants?.executionEnvironment === 'storeClient')
  );
}

function getNotificationsModule() {
  if (Platform.OS === 'web' || isExpoGoOnAndroid()) {
    return null;
  }
  if (NotificationsMod) {
    return NotificationsMod;
  }
  try {
    // eslint-disable-next-line global-require
    const mod = require('expo-notifications');
    if (mod && typeof mod.scheduleNotificationAsync === 'function') {
      NotificationsMod = mod;
      if (!handlerConfigured && typeof mod.setNotificationHandler === 'function') {
        mod.setNotificationHandler({
          handleNotification: async (notification) => {
            const isRestTimer = notification?.request?.content?.data?.category === 'rest_timer';
            return {
              shouldShowBanner: !isRestTimer,
              shouldShowList: !isRestTimer,
              shouldPlaySound: !isRestTimer,
              shouldSetBadge: false,
            };
          },
        });
        handlerConfigured = true;
      }
      return NotificationsMod;
    }
    return null;
  } catch {
    return null;
  }
}

async function ensureSmartNotificationReady(Notifications, askIfNeeded = false) {
  if (
    Platform.OS === 'android' &&
    !channelReady &&
    typeof Notifications.setNotificationChannelAsync === 'function'
  ) {
    try {
      await Notifications.setNotificationChannelAsync(SMART_CHANNEL_ID, {
        name: 'Smart Coach Reminders',
        importance: Notifications.AndroidImportance?.HIGH ?? 4,
        vibrationPattern: [0, 200, 100, 200],
        sound: 'default',
        enableVibrate: true,
        lightColor: '#FF5722',
        lockscreenVisibility: Notifications.AndroidNotificationVisibility?.PRIVATE ?? 0,
      });
      channelReady = true;
    } catch {
      // Non-fatal: continue to permission check even if channel creation fails
    }
  }

  try {
    if (typeof Notifications.getPermissionsAsync === 'function') {
      const existing = await Notifications.getPermissionsAsync();
      if (existing?.granted === true || existing?.status === 'granted') {
        return true;
      }
      if (askIfNeeded && typeof Notifications.requestPermissionsAsync === 'function') {
        const requested = await Notifications.requestPermissionsAsync();
        return requested?.granted === true || requested?.status === 'granted';
      }
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function loadSmartNotificationPrefs(userId = null) {
  try {
    const { prefsKey } = await resolveSmartKeys(userId);
    const raw = await secureGetItem(prefsKey);
    if (!raw) return { ...DEFAULT_SMART_NOTIFICATION_PREFS };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SMART_NOTIFICATION_PREFS,
      ...(parsed && typeof parsed === 'object' ? parsed : {}),
    };
  } catch {
    return { ...DEFAULT_SMART_NOTIFICATION_PREFS };
  }
}

export async function saveSmartNotificationPrefs(nextPrefs, userId = null) {
  const { prefsKey } = await resolveSmartKeys(userId);
  const merged = {
    ...DEFAULT_SMART_NOTIFICATION_PREFS,
    ...(nextPrefs && typeof nextPrefs === 'object' ? nextPrefs : {}),
  };
  await secureSetItem(prefsKey, JSON.stringify(merged));
  return merged;
}

export function inferPreferredWorkoutHour(sessions = []) {
  if (!Array.isArray(sessions) || sessions.length === 0) return 17;
  const hours = sessions
    .slice(0, 20)
    .map((s) => {
      const raw = s?.started_at || s?.completed_at || s?.created_at;
      if (!raw) return null;
      const d = new Date(raw);
      return Number.isNaN(d.getTime()) ? null : d.getHours();
    })
    .filter((h) => Number.isInteger(h) && h >= 5 && h <= 22);

  if (hours.length === 0) return 17;
  hours.sort((a, b) => a - b);
  const median = hours[Math.floor(hours.length / 2)];
  return Math.max(7, Math.min(21, median));
}

function formatMuscleLabel(key) {
  if (!key) return 'Muscles';
  return String(key).charAt(0).toUpperCase() + String(key).slice(1);
}

function hasTrainedToday(sessions = [], now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return (sessions || []).some((s) => {
    const raw = s?.completed_at || s?.started_at || s?.created_at;
    if (!raw) return false;
    const t = new Date(raw).getTime();
    return Number.isFinite(t) && t >= start;
  });
}

function buildLocalDateAt(baseDate, dayOffset, hour, minute = 0) {
  return new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate() + dayOffset,
    hour,
    minute,
    0,
    0
  );
}

function clampNotificationHour(date) {
  const d = new Date(date.getTime());
  const h = d.getHours();
  if (h < 8) {
    d.setHours(8, 30, 0, 0);
  } else if (h >= 21) {
    d.setDate(d.getDate() + 1);
    d.setHours(9, 0, 0, 0);
  }
  return d;
}

export async function cancelAllSmartNotifications(userId = null) {
  const Notifications = getNotificationsModule();
  try {
    const { idsKey } = await resolveSmartKeys(userId);
    const rawIds = await secureGetItem(idsKey);
    const ids = rawIds ? JSON.parse(rawIds) : [];
    if (Notifications && Array.isArray(ids)) {
      await Promise.allSettled(
        ids.map((id) =>
          typeof Notifications.cancelScheduledNotificationAsync === 'function'
            ? Notifications.cancelScheduledNotificationAsync(id)
            : Promise.resolve()
        )
      );
    }
    if (
      Notifications &&
      typeof Notifications.getAllScheduledNotificationsAsync === 'function' &&
      typeof Notifications.cancelScheduledNotificationAsync === 'function'
    ) {
      const scheduled = await Notifications.getAllScheduledNotificationsAsync().catch(() => []);
      const smartNotifs = (scheduled || []).filter(
        (n) => n?.content?.data?.source === 'gymgo_smart'
      );
      await Promise.allSettled(
        smartNotifs.map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier))
      );
    }
    await secureRemoveItem(idsKey);
  } catch {
    // Non-fatal
  }
}

async function scheduleDateNotification(Notifications, { title, body, triggerDate, category }) {
  const triggerMs = triggerDate.getTime();
  if (triggerMs <= Date.now() + 60 * 1000) {
    return null;
  }
  const triggerType = Notifications.SchedulableTriggerInputTypes?.DATE || 'date';
  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: true,
      color: '#FF5722',
      data: { source: 'gymgo_smart', category },
    },
    trigger:
      Platform.OS === 'android'
        ? { type: triggerType, date: triggerDate, channelId: SMART_CHANNEL_ID }
        : { type: triggerType, date: triggerDate },
  });
  return id;
}

export async function syncSmartNotifications(context = {}) {
  const Notifications = getNotificationsModule();
  if (!Notifications) return { scheduled: 0, supported: false };

  const scopedUserId = context.userId || null;
  const prefs = await loadSmartNotificationPrefs(scopedUserId);
  if (!prefs.enabled) {
    await cancelAllSmartNotifications(scopedUserId);
    return { scheduled: 0, enabled: false };
  }

  const hasPermission = await ensureSmartNotificationReady(
    Notifications,
    Boolean(context.requestPermission)
  );
  if (!hasPermission) {
    return { scheduled: 0, permissionGranted: false };
  }

  const { syncKey, idsKey } = await resolveSmartKeys(context.userId || null);

  // Avoid excessive rescheduling unless forced or > 10s elapsed
  if (!context.force) {
    try {
      const lastSync = Number(await secureGetItem(syncKey)) || 0;
      if (Date.now() - lastSync < 10000) {
        return { skipped: true };
      }
    } catch {}
  }

  await cancelAllSmartNotifications(context.userId || null);

  const now = new Date();
  const sessions = Array.isArray(context.sessions) ? context.sessions : [];
  const streak = calculateStreak(sessions);
  const recoveryNow = calculateMuscleRecovery(sessions, now.getTime());
  const preferredHour =
    Number.isInteger(prefs.reminderHour) && prefs.reminderHour >= 6 && prefs.reminderHour <= 22
      ? prefs.reminderHour
      : inferPreferredWorkoutHour(sessions);
  const preferredMinute = Number.isInteger(prefs.reminderMinute) ? prefs.reminderMinute : 30;
  const trainedToday = hasTrainedToday(sessions, now);

  const scheduledIds = [];

  try {
    // 1. Smart Workout Readiness & Streak Saver
    if (prefs.workoutReminders) {
      const readyMusclesNow = MUSCLE_GROUPS.filter((m) => (recoveryNow[m] ?? 100) >= 85)
        .slice(0, 3)
        .map(formatMuscleLabel);
      const routineNow = generateSmartRoutine({
        goalType: context.goal || 'muscle_gain',
        templates: BUILTIN_WORKOUT_TEMPLATES,
        recentSessions: sessions,
        referenceTimeMs: now.getTime(),
      });
      const focusNow =
        routineNow.recommendedTemplate?.name || routineNow.splitName || 'Strength Session';

      if (!trainedToday) {
        let todayTarget = buildLocalDateAt(now, 0, preferredHour, preferredMinute);
        if (todayTarget.getTime() <= now.getTime() + 10 * 60 * 1000 && now.getHours() < 20) {
          todayTarget = buildLocalDateAt(now, 0, Math.min(20, now.getHours() + 2), 0);
        }

        if (todayTarget.getTime() > now.getTime() + 5 * 60 * 1000) {
          const isStreakRisk = streak >= 2;
          const title = isStreakRisk
            ? `Protect Your ${streak}-Day Streak`
            : `Smart Ready: ${focusNow}`;
          const readyStr =
            readyMusclesNow.length > 0
              ? `${readyMusclesNow.join(', ')} at peak readiness`
              : 'Recovery window optimal';
          const body = isStreakRisk
            ? `${readyStr}. Log a focused ${focusNow} session today to keep your streak alive.`
            : `${readyStr}. Suggested focus: ${focusNow}.`;

          const id = await scheduleDateNotification(Notifications, {
            title,
            body,
            triggerDate: todayTarget,
            category: 'smart_workout',
          });
          if (id) scheduledIds.push(id);
        }
      }

      // Always schedule tomorrow's readiness reminder
      const tomorrowTarget = buildLocalDateAt(now, 1, preferredHour, preferredMinute);
      const tomorrowRecovery = calculateMuscleRecovery(sessions, tomorrowTarget.getTime());
      const tomorrowRoutine = generateSmartRoutine({
        goalType: context.goal || 'muscle_gain',
        templates: BUILTIN_WORKOUT_TEMPLATES,
        recentSessions: sessions,
        referenceTimeMs: tomorrowTarget.getTime(),
      });
      const focusTomorrow =
        tomorrowRoutine.recommendedTemplate?.name || tomorrowRoutine.splitName || 'Strength Session';
      const readyTomorrow = MUSCLE_GROUPS.filter((m) => (tomorrowRecovery[m] ?? 100) >= 85)
        .slice(0, 3)
        .map(formatMuscleLabel);

      const tomorrowId = await scheduleDateNotification(Notifications, {
        title: `Tomorrow's Split: ${focusTomorrow}`,
        body:
          readyTomorrow.length > 0
            ? `${readyTomorrow.join(', ')} will be primed for overload.`
            : `Your next training window opens at ${String(preferredHour).padStart(2, '0')}:${String(preferredMinute).padStart(2, '0')}.`,
        triggerDate: tomorrowTarget,
        category: 'smart_workout_next',
      });
      if (tomorrowId) scheduledIds.push(tomorrowId);
    }

    // 2. Smart Hydration & Nutrition Nudges (only if daily targets aren't met yet)
    if (prefs.hydrationAndFuel) {
      const waterGoal = Number(context.waterGoal) || 2500;
      const waterIntake = Number(context.waterIntake) || 0;
      if (waterGoal > 0 && waterIntake < waterGoal * 0.7) {
        const remainingWater = Math.max(250, Math.round(waterGoal - waterIntake));
        const hydrationSlot =
          now.getHours() < 15
            ? buildLocalDateAt(now, 0, 15, 30)
            : buildLocalDateAt(now, 0, 19, 0);

        const hydId = await scheduleDateNotification(Notifications, {
          title: `Hydration Check (${Math.round(waterIntake)}/${Math.round(waterGoal)} ml)`,
          body: `Drink ~${remainingWater} ml more today to support recovery and strength output.`,
          triggerDate: hydrationSlot,
          category: 'smart_hydration',
        });
        if (hydId) scheduledIds.push(hydId);
      }

      const calorieGoal = Number(context.calorieGoal) || 0;
      const todayIntake = Number(context.todayIntake) || 0;
      if (calorieGoal > 0 && todayIntake < calorieGoal * 0.7) {
        const remainingKcal = Math.max(150, Math.round(calorieGoal - todayIntake));
        const fuelSlot = buildLocalDateAt(now, 0, 19, 30);
        const fuelId = await scheduleDateNotification(Notifications, {
          title: `Fuel Check: ${remainingKcal} kcal Left`,
          body: `${Math.round(todayIntake)}/${Math.round(calorieGoal)} kcal logged toward your ${context.goalLabel || 'daily'} target.`,
          triggerDate: fuelSlot,
          category: 'smart_nutrition',
        });
        if (fuelId) scheduledIds.push(fuelId);
      }
    }

    // 3. Muscle Recovery Milestone Alert
    if (prefs.recoveryAlerts && sessions.length > 0) {
      const fatigued = MUSCLE_GROUPS.filter((m) => (recoveryNow[m] ?? 100) < 75).sort(
        (a, b) => (recoveryNow[a] ?? 100) - (recoveryNow[b] ?? 100)
      );
      if (fatigued.length > 0) {
        const targetMuscle = fatigued[0];
        let milestoneDate = null;
        for (let hrs = 6; hrs <= 72; hrs += 6) {
          const probeTs = now.getTime() + hrs * 3600 * 1000;
          const futureRecovery = calculateMuscleRecovery(sessions, probeTs);
          if ((futureRecovery[targetMuscle] ?? 0) >= 85) {
            milestoneDate = clampNotificationHour(new Date(probeTs));
            break;
          }
        }
        if (milestoneDate && milestoneDate.getTime() > now.getTime() + 60 * 60 * 1000) {
          const recId = await scheduleDateNotification(Notifications, {
            title: `${formatMuscleLabel(targetMuscle)} Fully Recovered`,
            body: `Your ${targetMuscle} hit 85%+ readiness and is primed for progressive overload.`,
            triggerDate: milestoneDate,
            category: 'smart_recovery',
          });
          if (recId) scheduledIds.push(recId);
        }
      }
    }

    await secureSetItem(idsKey, JSON.stringify(scheduledIds));
    await secureSetItem(syncKey, String(Date.now()));
    return { scheduled: scheduledIds.length, preferredHour };
  } catch {
    return { scheduled: scheduledIds.length };
  }
}

export async function sendTestSmartNotification() {
  const Notifications = getNotificationsModule();
  if (!Notifications) return { ok: false, reason: 'unsupported' };

  const granted = await ensureSmartNotificationReady(Notifications, true);
  if (!granted) return { ok: false, reason: 'permission' };

  const content = {
    title: 'GymGO Smart Coach Active',
    body: 'Smart workout, hydration, and muscle recovery alerts are configured for your schedule.',
    sound: true,
    color: '#FF5722',
    data: { source: 'gymgo_smart', category: 'smart_test' },
  };

  try {
    const triggerType = Notifications.SchedulableTriggerInputTypes?.TIME_INTERVAL || 'timeInterval';
    await Notifications.scheduleNotificationAsync({
      content,
      trigger:
        Platform.OS === 'android'
          ? { type: triggerType, seconds: 2, channelId: SMART_CHANNEL_ID, repeats: false }
          : { type: triggerType, seconds: 2, repeats: false },
    });
    return { ok: true, immediate: false };
  } catch {
    try {
      await Notifications.scheduleNotificationAsync({
        content,
        trigger: Platform.OS === 'android' ? { channelId: SMART_CHANNEL_ID } : null,
      });
      return { ok: true, immediate: true };
    } catch {
      return { ok: false, reason: 'schedule_error' };
    }
  }
}

export function resolveSmartNotificationTab(category) {
  switch (category) {
    case 'smart_workout':
    case 'smart_workout_next':
      return 'Workouts';
    case 'smart_recovery':
      return 'Profile';
    case 'smart_hydration':
    case 'smart_nutrition':
    case 'smart_test':
      return 'Home';
    default:
      return null;
  }
}

export function registerSmartNotificationResponseListener(onNavigateTab) {
  const Notifications = getNotificationsModule();
  if (!Notifications || typeof onNavigateTab !== 'function') {
    return () => {};
  }

  const handleResponse = (response) => {
    try {
      const data = response?.notification?.request?.content?.data;
      if (!data || data.source !== 'gymgo_smart') return;
      const tab = resolveSmartNotificationTab(data.category);
      if (tab) {
        onNavigateTab(tab);
      }
    } catch {
      // Non-fatal
    }
  };

  if (typeof Notifications.getLastNotificationResponseAsync === 'function') {
    Notifications.getLastNotificationResponseAsync()
      .then((last) => {
        if (last) handleResponse(last);
      })
      .catch(() => {});
  }

  let sub = null;
  if (typeof Notifications.addNotificationResponseReceivedListener === 'function') {
    sub = Notifications.addNotificationResponseReceivedListener(handleResponse);
  }

  return () => {
    try {
      sub?.remove?.();
    } catch {}
  };
}
