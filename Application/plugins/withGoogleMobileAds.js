const {
  AndroidConfig,
  withAndroidManifest,
  withInfoPlist,
  withPlugins,
} = require('expo/config-plugins');

function addReplacingMainApplicationMetaDataItem(manifest, itemName, itemValue) {
  AndroidConfig.Manifest.ensureToolsAvailable(manifest);
  const newItem = {
    $: {
      'android:name': itemName,
      'android:value': itemValue,
      'tools:replace': 'android:value',
    },
  };
  const mainApplication = AndroidConfig.Manifest.getMainApplicationOrThrow(manifest);
  mainApplication['meta-data'] = mainApplication['meta-data'] || [];
  const existingItem = mainApplication['meta-data'].find(
    (item) => item.$['android:name'] === itemName
  );
  if (existingItem) {
    existingItem.$['android:value'] = itemValue;
    existingItem.$['tools:replace'] = 'android:value';
  } else {
    mainApplication['meta-data'].push(newItem);
  }
  return manifest;
}

const withAndroidAppId = (config, androidAppId) => {
  if (androidAppId === undefined) return config;
  return withAndroidManifest(config, (modConfig) => {
    addReplacingMainApplicationMetaDataItem(
      modConfig.modResults,
      'com.google.android.gms.ads.APPLICATION_ID',
      androidAppId
    );
    return modConfig;
  });
};

const withAndroidAppMeasurementInitDelayed = (config, delayAppMeasurementInit) => {
  if (delayAppMeasurementInit === undefined) return config;
  return withAndroidManifest(config, (modConfig) => {
    addReplacingMainApplicationMetaDataItem(
      modConfig.modResults,
      'com.google.android.gms.ads.DELAY_APP_MEASUREMENT_INIT',
      delayAppMeasurementInit.toString()
    );
    return modConfig;
  });
};

const withAndroidInitializationOptimized = (config, optimizeInitialization = true) => {
  return withAndroidManifest(config, (modConfig) => {
    addReplacingMainApplicationMetaDataItem(
      modConfig.modResults,
      'com.google.android.gms.ads.flag.OPTIMIZE_INITIALIZATION',
      optimizeInitialization.toString()
    );
    return modConfig;
  });
};

const withAndroidAdLoadingOptimized = (config, optimizeAdLoading = true) => {
  return withAndroidManifest(config, (modConfig) => {
    addReplacingMainApplicationMetaDataItem(
      modConfig.modResults,
      'com.google.android.gms.ads.flag.OPTIMIZE_AD_LOADING',
      optimizeAdLoading.toString()
    );
    return modConfig;
  });
};

const withIosAppId = (config, iosAppId) => {
  if (iosAppId === undefined) return config;
  return withInfoPlist(config, (modConfig) => {
    modConfig.modResults.GADApplicationIdentifier = iosAppId;
    return modConfig;
  });
};

const withIosAppMeasurementInitDelayed = (config, delayAppMeasurementInit = false) => {
  return withInfoPlist(config, (modConfig) => {
    modConfig.modResults.GADDelayAppMeasurementInit = delayAppMeasurementInit;
    return modConfig;
  });
};

const withIosSkAdNetworkItems = (config, skAdNetworkItems) => {
  if (skAdNetworkItems === undefined) return config;
  return withInfoPlist(config, (modConfig) => {
    modConfig.modResults.SKAdNetworkItems = modConfig.modResults.SKAdNetworkItems || [];
    const existingIdentifiers = modConfig.modResults.SKAdNetworkItems.map(
      (item) => item.SKAdNetworkIdentifier
    );
    const missingIdentifiers = skAdNetworkItems.filter(
      (skAdNetworkItem) => !existingIdentifiers.includes(skAdNetworkItem)
    );
    modConfig.modResults.SKAdNetworkItems.push(
      ...missingIdentifiers.map((identifier) => ({
        SKAdNetworkIdentifier: identifier,
      }))
    );
    return modConfig;
  });
};

const withIosUserTrackingUsageDescription = (config, userTrackingUsageDescription) => {
  if (userTrackingUsageDescription === undefined) return config;
  return withInfoPlist(config, (modConfig) => {
    modConfig.modResults.NSUserTrackingUsageDescription = userTrackingUsageDescription;
    return modConfig;
  });
};

module.exports = function withGoogleMobileAds(
  config,
  {
    androidAppId,
    delayAppMeasurementInit,
    optimizeInitialization,
    optimizeAdLoading,
    iosAppId,
    skAdNetworkItems,
    userTrackingUsageDescription,
  } = {}
) {
  return withPlugins(config, [
    [withAndroidAppId, androidAppId],
    [withAndroidAppMeasurementInitDelayed, delayAppMeasurementInit],
    [withAndroidInitializationOptimized, optimizeInitialization],
    [withAndroidAdLoadingOptimized, optimizeAdLoading],
    [withIosAppId, iosAppId],
    [withIosAppMeasurementInitDelayed, delayAppMeasurementInit],
    [withIosSkAdNetworkItems, skAdNetworkItems],
    [withIosUserTrackingUsageDescription, userTrackingUsageDescription],
  ]);
};
