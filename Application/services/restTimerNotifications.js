import { Platform } from 'react-native';
import Constants from 'expo-constants';

const REST_CHANNEL_ID = 'gymgo-rest-timer';

let NotificationsMod = null;
let handlerConfigured = false;
let channelReady = false;
let permissionChecked = false;
let scheduledId = null;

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

async function ensureRestNotificationReady(Notifications) {
  try {
    if (Platform.OS === 'android' && !channelReady && typeof Notifications.setNotificationChannelAsync === 'function') {
      await Notifications.setNotificationChannelAsync(REST_CHANNEL_ID, {
        name: 'Rest Timer Alerts',
        importance: Notifications.AndroidImportance?.HIGH ?? 4,
        vibrationPattern: [0, 250, 120, 250],
        sound: 'default',
        enableVibrate: true,
        lockscreenVisibility: Notifications.AndroidNotificationVisibility?.PUBLIC ?? 1,
      });
      channelReady = true;
    }

    if (typeof Notifications.getPermissionsAsync === 'function') {
      const existing = await Notifications.getPermissionsAsync();
      if (
        existing?.status !== 'granted' &&
        !permissionChecked &&
        typeof Notifications.requestPermissionsAsync === 'function'
      ) {
        permissionChecked = true;
        await Notifications.requestPermissionsAsync();
      }
    }
  } catch {
    // Safe fallback if OS denies notification permissions
  }
}

export async function scheduleRestTimerNotification(seconds, label = 'Smart Rest Timer') {
  const Notifications = getNotificationsModule();
  if (!Notifications) return null;

  const safeSeconds = Math.max(1, Math.round(Number(seconds) || 0));
  if (safeSeconds <= 0) return null;

  try {
    await cancelRestTimerNotification();
    await ensureRestNotificationReady(Notifications);

    const triggerType = Notifications.SchedulableTriggerInputTypes?.TIME_INTERVAL || 'timeInterval';
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Rest Complete: Next Set Ready!',
        body: label ? `${label} finished. Time to lift.` : 'Recovery interval finished. Start your next set.',
        sound: true,
        color: '#FF5722',
        vibrate: [0, 250, 120, 250],
        data: { category: 'rest_timer' },
      },
      trigger:
        Platform.OS === 'android'
          ? { type: triggerType, seconds: safeSeconds, channelId: REST_CHANNEL_ID, repeats: false }
          : { type: triggerType, seconds: safeSeconds, repeats: false },
    });

    scheduledId = id;
    return id;
  } catch {
    return null;
  }
}

export async function cancelRestTimerNotification() {
  const Notifications = getNotificationsModule();
  if (!Notifications) return;

  try {
    if (scheduledId && typeof Notifications.cancelScheduledNotificationAsync === 'function') {
      const idToCancel = scheduledId;
      scheduledId = null;
      await Notifications.cancelScheduledNotificationAsync(idToCancel);
      if (typeof Notifications.dismissNotificationAsync === 'function') {
        await Notifications.dismissNotificationAsync(idToCancel).catch(() => {});
      }
    }
    if (
      typeof Notifications.getAllScheduledNotificationsAsync === 'function' &&
      typeof Notifications.cancelScheduledNotificationAsync === 'function'
    ) {
      const scheduled = await Notifications.getAllScheduledNotificationsAsync().catch(() => []);
      const restNotifs = (scheduled || []).filter(
        (n) => n?.content?.data?.category === 'rest_timer'
      );
      await Promise.allSettled(
        restNotifs.map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier))
      );
    }
  } catch {
    scheduledId = null;
  }
}
