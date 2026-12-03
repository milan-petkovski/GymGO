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
    cardBg: '#07140E',
    borderColor: 'rgba(0, 255, 136, 0.36)',
    accent: '#00FF88',
    iconBg: 'rgba(0, 255, 136, 0.15)',
    ctaTextColor: '#07140E',
    Icon: Layers,
  },
  {
    id: 'geo-ride',
    brand: 'GEO Ride',
    tagline: 'Interactive 3D driving simulator experience',
    cta: 'Play',
    url: 'https://playgeoride.com',
    cardBg: '#081116',
    borderColor: 'rgba(0, 242, 255, 0.38)',
    accent: '#00F2FF',
    iconBg: 'rgba(0, 242, 255, 0.16)',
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
      className={`rounded-2xl px-3 py-3 my-3 flex-row items-center shadow-sm ${extraClass}`}
    >
      <View
        style={{ backgroundColor: promo.iconBg }}
        className="w-9 h-9 rounded-xl items-center justify-center mr-2.5 shrink-0"
      >
        <IconComp color={promo.accent} size={18} />
      </View>

      <View className="flex-1 pr-2">
        <View className="flex-row items-center mb-0.5">
          <View
            style={{ backgroundColor: 'rgba(255, 255, 255, 0.1)' }}
            className="px-1.5 py-0.5 rounded mr-1.5 shrink-0"
          >
            <Text
              style={{ color: '#D1D5DB' }}
              className="text-[8px] font-black uppercase tracking-wider"
            >
              AD
            </Text>
          </View>
          <Text
            style={{ color: '#FFFFFF' }}
            className="font-black text-[13px] tracking-tight flex-1"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.85}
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
        className="px-2.5 py-1.5 rounded-xl flex-row items-center shrink-0"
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
