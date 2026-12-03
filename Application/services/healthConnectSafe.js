import { Platform, NativeModules, TurboModuleRegistry } from 'react-native';
import Constants from 'expo-constants';

export const SdkAvailabilityStatus = {
  SDK_UNAVAILABLE: 1,
  SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED: 2,
  SDK_AVAILABLE: 3,
};

function getNativeHealthConnect() {
  if (Platform.OS !== 'android') {
    return null;
  }
  if (
    Constants?.appOwnership === 'expo' ||
    Constants?.executionEnvironment === 'storeClient'
  ) {
    return null;
  }
  try {
    const hasTurbo =
      TurboModuleRegistry &&
      typeof TurboModuleRegistry.get === 'function' &&
      Boolean(TurboModuleRegistry.get('HealthConnect'));
    const hasLegacy = Boolean(NativeModules?.HealthConnect);
    if (!hasTurbo && !hasLegacy) {
      return null;
    }
    // eslint-disable-next-line global-require
    return require('react-native-health-connect');
  } catch {
    return null;
  }
}

export async function getSdkStatus() {
  const hc = getNativeHealthConnect();
  if (!hc || typeof hc.getSdkStatus !== 'function') {
    return SdkAvailabilityStatus.SDK_UNAVAILABLE;
  }
  return hc.getSdkStatus();
}

export async function initialize() {
  const hc = getNativeHealthConnect();
  if (!hc || typeof hc.initialize !== 'function') {
    return false;
  }
  return hc.initialize();
}

export async function requestPermission(permissions) {
  const hc = getNativeHealthConnect();
  if (!hc || typeof hc.requestPermission !== 'function') {
    return [];
  }
  return hc.requestPermission(permissions);
}

export async function getGrantedPermissions() {
  const hc = getNativeHealthConnect();
  if (!hc || typeof hc.getGrantedPermissions !== 'function') {
    return [];
  }
  return hc.getGrantedPermissions();
}

export function openHealthConnectSettings() {
  const hc = getNativeHealthConnect();
  if (!hc || typeof hc.openHealthConnectSettings !== 'function') {
    return false;
  }
  hc.openHealthConnectSettings();
  return true;
}

export async function aggregateRecord(request) {
  const hc = getNativeHealthConnect();
  if (!hc || typeof hc.aggregateRecord !== 'function') {
    return {};
  }
  return hc.aggregateRecord(request);
}

export async function readRecords(recordType, options) {
  const hc = getNativeHealthConnect();
  if (!hc || typeof hc.readRecords !== 'function') {
    return { records: [] };
  }
  return hc.readRecords(recordType, options);
}

/**
 * Unified, deduplicated Health Connect daily metrics reader.
 * Always uses Android Health Connect aggregateRecord (never raw readRecords sum)
 * so overlapping step sources (Samsung Health, Google Fit, phone sensor) are never double-counted.
 */
export async function fetchTodayHealthConnectMetrics({ promptForPermission = false } = {}) {
  if (Platform.OS !== 'android') {
    return { unavailable: true, connected: false };
  }

  try {
    const sdkStatus = await getSdkStatus();
    if (sdkStatus !== SdkAvailabilityStatus.SDK_AVAILABLE) {
      return {
        unavailable: true,
        connected: false,
        needsUpdate:
          sdkStatus === SdkAvailabilityStatus.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED,
      };
    }

    const isInitialized = await initialize();
    if (!isInitialized) {
      return { unavailable: true, connected: false };
    }

    let grantedPermissions = [];
    if (promptForPermission) {
      grantedPermissions = await requestPermission([
        { accessType: 'read', recordType: 'Steps' },
        { accessType: 'read', recordType: 'ActiveCaloriesBurned' },
        { accessType: 'read', recordType: 'Distance' },
      ]);
      if (!Array.isArray(grantedPermissions) || grantedPermissions.length === 0) {
        return { permissionDenied: true, connected: false };
      }
    } else {
      grantedPermissions = await getGrantedPermissions();
      const hasStepsPerm =
        Array.isArray(grantedPermissions) &&
        grantedPermissions.some((p) => p?.recordType === 'Steps' && p?.accessType === 'read');
      if (!hasStepsPerm) {
        return { permissionDenied: true, connected: false };
      }
    }

    const now = new Date();
    const startTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const timeRangeFilter = {
      operator: 'between',
      startTime: startTime.toISOString(),
      endTime: now.toISOString(),
    };

    const [stepsRes, caloriesRes, distanceRes] = await Promise.allSettled([
      aggregateRecord({ recordType: 'Steps', timeRangeFilter }),
      aggregateRecord({ recordType: 'ActiveCaloriesBurned', timeRangeFilter }),
      aggregateRecord({ recordType: 'Distance', timeRangeFilter }),
    ]);

    const stepsResult = stepsRes.status === 'fulfilled' ? stepsRes.value : {};
    const caloriesResult = caloriesRes.status === 'fulfilled' ? caloriesRes.value : {};
    const distanceResult = distanceRes.status === 'fulfilled' ? distanceRes.value : {};

    const daily_steps = Math.max(0, Math.round(Number(stepsResult?.COUNT_TOTAL) || 0));
    const daily_calories = Math.max(
      0,
      Math.round(Number(caloriesResult?.ACTIVE_CALORIES_TOTAL?.inKilocalories) || 0)
    );
    const daily_distance = Math.max(
      0,
      Number((Number(distanceResult?.DISTANCE?.inKilometers) || 0).toFixed(2))
    );

    return {
      connected: true,
      daily_steps,
      daily_calories,
      daily_distance,
    };
  } catch {
    return null;
  }
}
