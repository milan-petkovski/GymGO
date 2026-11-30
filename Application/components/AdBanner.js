import React, { useState } from 'react';
import { View, Text, NativeModules, TurboModuleRegistry } from 'react-native';

const PRODUCTION_AD_UNIT_ID = 'ca-app-pub-1498623250201325/1418992672';

function hasNativeAdMob() {
  try {
    if (TurboModuleRegistry && typeof TurboModuleRegistry.get === 'function') {
      if (TurboModuleRegistry.get('RNGoogleMobileAdsModule')) return true;
    }
    return Boolean(NativeModules?.RNGoogleMobileAdsModule);
  } catch {
    return false;
  }
}

export default function AdBanner({ isPremium = false, extraClass = '' }) {
  const [adFailed, setAdFailed] = useState(false);

  if (isPremium) {
    return null;
  }

  if (hasNativeAdMob() && !adFailed) {
    try {
      const { BannerAd, BannerAdSize, TestIds } = require('react-native-google-mobile-ads');
      const unitId = __DEV__ ? TestIds.BANNER : PRODUCTION_AD_UNIT_ID;

      return (
        <View className={`items-center justify-center my-3 overflow-hidden rounded-2xl ${extraClass}`}>
          <BannerAd
            unitId={unitId}
            size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
            requestOptions={{ requestNonPersonalizedAdsOnly: true }}
            onAdFailedToLoad={() => setAdFailed(true)}
          />
        </View>
      );
    } catch {
      // Fallback below when running inside Expo Go without native binary
    }
  }

  return (
    <View className={`h-16 bg-gray-50 items-center justify-center border border-dashed border-gray-200 rounded-2xl my-3 ${extraClass}`}>
      <Text className="text-gray-300 text-[9px] font-black tracking-[3px] uppercase">Sponsored Placement</Text>
    </View>
  );
}
