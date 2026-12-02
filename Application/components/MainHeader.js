import React from 'react';
import { View, Image, TouchableOpacity } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Music, Plus, Crown, Headset, LogOut } from 'lucide-react-native';

export default function MainHeader({
  onPressMusic,
  onPressAddWorkout,
  isPremium = false,
  onPressPremium,
  rightAction = 'premium',
  onPressLogout,
}) {
  return (
    <View className="px-6 py-4 flex-row items-center justify-between bg-[#FBFBFB] z-[100]">
      <Image
        source={require('../assets/4.png')}
        style={{ width: 130, height: 35, resizeMode: 'contain' }}
      />
      <View className="flex-row items-center" style={{ gap: 8 }}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
            onPressMusic?.();
          }}
          className="p-2.5 rounded-xl border bg-white border-gray-100"
        >
          <Music color="#111" size={20} />
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            onPressAddWorkout?.();
          }}
          className="p-2.5 rounded-xl border bg-white border-gray-100"
        >
          <Plus color="#111" size={20} />
        </TouchableOpacity>

        {rightAction === 'logout' ? (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              onPressLogout?.();
            }}
            className="p-2.5 rounded-xl border bg-red-50 border-red-100"
          >
            <LogOut color="#EF4444" size={20} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              onPressPremium?.();
            }}
            className={`p-2.5 rounded-xl border ${
              isPremium ? 'bg-blue-50 border-blue-100' : 'bg-orange-50 border-orange-100'
            }`}
          >
            {isPremium ? <Headset color="#3B82F6" size={20} /> : <Crown color="#FF5722" size={20} />}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}
