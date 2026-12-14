const { AndroidConfig, withAndroidManifest, withMainActivity } = require('expo/config-plugins');

const REQUIRED_PERMISSIONS = [
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.health.READ_STEPS',
  'android.permission.health.READ_ACTIVE_CALORIES_BURNED',
  'android.permission.health.READ_DISTANCE',
];

const REMOVED_PERMISSIONS = [
  'android.permission.READ_MEDIA_IMAGES',
  'android.permission.READ_MEDIA_VIDEO',
  'android.permission.CAMERA',
  'android.permission.RECORD_AUDIO',
  'android.permission.MODIFY_AUDIO_SETTINGS',
  'android.permission.USE_BIOMETRIC',
  'android.permission.USE_FINGERPRINT',
];

module.exports = function withHealthConnectManifest(config) {
  config = withAndroidManifest(config, (modConfig) => {
    const manifest = modConfig.modResults.manifest;
    AndroidConfig.Manifest.ensureToolsAvailable(modConfig.modResults);

    // 1. Ensure permissions & strip unneeded broad media permissions
    manifest['uses-permission'] = manifest['uses-permission'] || [];
    for (const perm of REQUIRED_PERMISSIONS) {
      const exists = manifest['uses-permission'].some(
        (item) => item?.$?.['android:name'] === perm
      );
      if (!exists) {
        manifest['uses-permission'].push({ $: { 'android:name': perm } });
      }
    }
    for (const perm of REMOVED_PERMISSIONS) {
      const existing = manifest['uses-permission'].find(
        (item) => item?.$?.['android:name'] === perm
      );
      if (existing) {
        existing.$['tools:node'] = 'remove';
      } else {
        manifest['uses-permission'].push({
          $: { 'android:name': perm, 'tools:node': 'remove' },
        });
      }
    }

    // 2. Ensure Health Connect package query visibility
    manifest.queries = manifest.queries || [{ package: [] }];
    const queriesBlock = manifest.queries[0];
    queriesBlock.package = queriesBlock.package || [];
    for (const pkgName of [
      'com.google.android.apps.healthdata',
      'com.google.android.healthconnect.controller',
    ]) {
      const hasHealthQuery = queriesBlock.package.some(
        (pkg) => pkg?.$?.['android:name'] === pkgName
      );
      if (!hasHealthQuery) {
        queriesBlock.package.push({
          $: { 'android:name': pkgName },
        });
      }
    }

    // 3. Enforce strict Android application flags & MainActivity rationale intent-filter
    const mainApp = AndroidConfig.Manifest.getMainApplicationOrThrow(modConfig.modResults);
    mainApp.$ = mainApp.$ || {};
    mainApp.$['android:allowBackup'] = 'false';
    mainApp.$['android:fullBackupContent'] = 'false';
    mainApp.$['android:usesCleartextTraffic'] = 'false';
    const mainActivity = (mainApp.activity || []).find(
      (act) => act?.$?.['android:name'] === '.MainActivity'
    );
    if (mainActivity) {
      mainActivity['intent-filter'] = mainActivity['intent-filter'] || [];
      const hasRationale = mainActivity['intent-filter'].some((filter) =>
        (filter.action || []).some(
          (a) => a?.$?.['android:name'] === 'androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE'
        )
      );
      if (!hasRationale) {
        mainActivity['intent-filter'].push({
          action: [
            {
              $: {
                'android:name': 'androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE',
              },
            },
          ],
        });
      }
    }

    // 4. Ensure ViewPermissionUsageActivity alias (Android 14+)
    mainApp['activity-alias'] = mainApp['activity-alias'] || [];
    const hasAlias = mainApp['activity-alias'].some(
      (alias) => alias?.$?.['android:name'] === 'ViewPermissionUsageActivity'
    );
    if (!hasAlias) {
      mainApp['activity-alias'].push({
        $: {
          'android:name': 'ViewPermissionUsageActivity',
          'android:exported': 'true',
          'android:targetActivity': '.MainActivity',
          'android:permission': 'android.permission.START_VIEW_PERMISSION_USAGE',
        },
        'intent-filter': [
          {
            action: [{ $: { 'android:name': 'android.intent.action.VIEW_PERMISSION_USAGE' } }],
            category: [{ $: { 'android:name': 'android.intent.category.HEALTH_PERMISSIONS' } }],
          },
        ],
      });
    }

    return modConfig;
  });

  config = withMainActivity(config, (modConfig) => {
    let contents = modConfig.modResults.contents || '';
    const delegateImport = 'import dev.matinzd.healthconnect.permissions.HealthConnectPermissionDelegate';
    if (!contents.includes(delegateImport)) {
      contents = contents.replace(
        'import android.os.Bundle',
        `import android.os.Bundle\n${delegateImport}`
      );
    }
    const delegateCall = 'HealthConnectPermissionDelegate.setPermissionDelegate(this)';
    if (!contents.includes(delegateCall)) {
      contents = contents.replace(
        /super\.onCreate\((?:null|savedInstanceState)\)/,
        (match) => `${match}\n    ${delegateCall}`
      );
    }
    if (!contents.includes('enableHighRefreshRate')) {
      contents = contents.replace(
        delegateCall,
        `${delegateCall}\n    enableHighRefreshRate()`
      );
      contents = contents.replace(
        'override fun getMainComponentName()',
        `private fun enableHighRefreshRate() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      try {
        val currentDisplay = display ?: return
        val currentMode = currentDisplay.mode ?: return
        val bestMode = currentDisplay.supportedModes
          .filter {
            it.physicalWidth == currentMode.physicalWidth &&
              it.physicalHeight == currentMode.physicalHeight
          }
          .maxByOrNull { it.refreshRate }
        if (bestMode != null && bestMode.modeId != currentMode.modeId) {
          val params = window.attributes
          params.preferredDisplayModeId = bestMode.modeId
          window.attributes = params
        }
      } catch (_: Throwable) {
      }
    }
  }

  override fun getMainComponentName()`
      );
    }
    modConfig.modResults.contents = contents;
    return modConfig;
  });

  return config;
};
