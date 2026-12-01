import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Linking,
  NativeModules,
  TurboModuleRegistry,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Globe, Layers, Compass, Radio, ArrowUpRight } from 'lucide-react-native';

const PRODUCTION_AD_UNIT_ID = 'ca-app-pub-1498623250201325/1418992672';

// Set to false once you want AdMob banners to take priority (house ads remain as fallback)
const USE_HOUSE_ADS_PRIMARY = true;

const HOUSE_ADS = [
  {
    id: 'mwp',
    brand: 'Milan Web Portal',
    tagline: 'Custom websites, apps & growth systems',
    cta: 'Visit',
    url: 'https://milanwebportal.com',
    cardBg: '#0A0A0A',
    borderColor: 'rgba(211, 173, 127, 0.35)',
    accent: '#D3AD7F',
    iconBg: 'rgba(211, 173, 127, 0.16)',
    ctaTextColor: '#0A0A0A',
    Icon: Globe,
  },
  {
    id: 'all-in-one',
    brand: 'All In One',
    tagline: 'Smart Chrome extension for everyday productivity',
    cta: 'Explore',
    url: 'https://allinone.milanwebportal.com',
    cardBg: '#0F1424',
    borderColor: 'rgba(99, 102, 241, 0.38)',
    accent: '#6366F1',
    iconBg: 'rgba(99, 102, 241, 0.18)',
    ctaTextColor: '#FFFFFF',
    Icon: Layers,
  },
  {
    id: 'geo-ride',
    brand: 'GEO Ride',
    tagline: 'Interactive 3D driving simulator experience',
    cta: 'Play',
    url: 'https://playgeoride.com',
    cardBg: '#081116',
    borderColor: 'rgba(6, 182, 212, 0.38)',
    accent: '#06B6D4',
    iconBg: 'rgba(6, 182, 212, 0.16)',
    ctaTextColor: '#081116',
    Icon: Compass,
  },
  {
    id: 'kickall',
    brand: 'KickALL',
    tagline: 'Creator ecosystem & live tools for streamers',
    cta: 'Open',
    url: 'https://kickall.app',
    cardBg: '#0B0E0F',
    borderColor: 'rgba(83, 252, 24, 0.34)',
    accent: '#53FC18',
    iconBg: 'rgba(83, 252, 24, 0.14)',
    ctaTextColor: '#0B0E0F',
    Icon: Radio,
  },
];

let nextAdCursor = 0;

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
  const adIndexRef = useRef(null);

  if (adIndexRef.current === null) {
    adIndexRef.current = nextAdCursor % HOUSE_ADS.length;
    nextAdCursor += 1;
  }

  if (isPremium) {
    return null;
  }

  if (!USE_HOUSE_ADS_PRIMARY && hasNativeAdMob() && !adFailed) {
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
      // Fallback to house ads below
    }
  }

  const promo = HOUSE_ADS[adIndexRef.current] || HOUSE_ADS[0];
  const IconComp = promo.Icon;

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    Linking.openURL(promo.url).catch(() => {});
  };

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={handlePress}
      style={{
        backgroundColor: promo.cardBg,
        borderColor: promo.borderColor,
        borderWidth: 1,
      }}
      className={`rounded-2xl px-4 py-3.5 my-3 flex-row items-center shadow-sm ${extraClass}`}
    >
      <View
        style={{ backgroundColor: promo.iconBg }}
        className="w-10 h-10 rounded-xl items-center justify-center mr-3.5 shrink-0"
      >
        <IconComp color={promo.accent} size={19} />
      </View>

      <View className="flex-1 pr-2">
        <View className="flex-row items-center mb-0.5">
          <View
            style={{ backgroundColor: 'rgba(255, 255, 255, 0.1)' }}
            className="px-1.5 py-0.5 rounded mr-2"
          >
            <Text
              style={{ color: '#D1D5DB' }}
              className="text-[8px] font-black uppercase tracking-widest"
            >
              AD
            </Text>
          </View>
          <Text
            style={{ color: '#FFFFFF' }}
            className="font-black text-sm tracking-tight flex-1"
            numberOfLines={1}
          >
            {promo.brand}
          </Text>
        </View>
        <Text
          style={{ color: '#A1A1AA' }}
          className="font-medium text-[11px]"
          numberOfLines={1}
        >
          {promo.tagline}
        </Text>
      </View>

      <View
        style={{ backgroundColor: promo.accent }}
        className="px-3 py-2 rounded-xl flex-row items-center shrink-0"
      >
        <Text
          style={{ color: promo.ctaTextColor }}
          className="font-black text-[10px] uppercase tracking-wider mr-1"
        >
          {promo.cta}
        </Text>
        <ArrowUpRight color={promo.ctaTextColor} size={12} strokeWidth={2.5} />
      </View>
    </TouchableOpacity>
  );
}
