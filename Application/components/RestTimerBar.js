import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, Vibration, AppState } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Timer, RotateCcw, FastForward } from 'lucide-react-native';
import {
  scheduleRestTimerNotification,
  cancelRestTimerNotification,
} from '../services/restTimerNotifications';

export default function RestTimerBar({
  visible,
  durationSeconds = 90,
  label = 'Smart Rest Timer',
  timerKey = 0,
  onClose,
  onComplete,
}) {
  const [remaining, setRemaining] = useState(durationSeconds);
  const [totalDuration, setTotalDuration] = useState(durationSeconds);
  const endTimestampRef = useRef(null);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const intervalRef = useRef(null);

  useEffect(() => {
    if (!visible) {
      endTimestampRef.current = null;
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      cancelRestTimerNotification();
      return undefined;
    }

    const safeSecs = Math.max(10, Number(durationSeconds) || 90);
    setTotalDuration(safeSecs);
    setRemaining(safeSecs);
    completedRef.current = false;
    endTimestampRef.current = Date.now() + safeSecs * 1000;
    scheduleRestTimerNotification(safeSecs, label);

    const syncRemaining = () => {
      if (!endTimestampRef.current || completedRef.current) return;
      const diffMs = endTimestampRef.current - Date.now();
      const secsLeft = Math.max(0, Math.ceil(diffMs / 1000));
      setRemaining((prev) => (prev !== secsLeft ? secsLeft : prev));

      if (secsLeft <= 0) {
        completedRef.current = true;
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
        cancelRestTimerNotification();
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        try { Vibration.vibrate([0, 250, 120, 250]); } catch (_) {}
        if (onCompleteRef.current) onCompleteRef.current();
      }
    };

    intervalRef.current = setInterval(syncRemaining, 250);
    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        syncRemaining();
      }
    });

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      appStateSub.remove();
      cancelRestTimerNotification();
    };
  }, [visible, durationSeconds, timerKey, label]);

  if (!visible) return null;

  const adjustSeconds = (delta) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const currentLeft = endTimestampRef.current
      ? Math.max(0, Math.ceil((endTimestampRef.current - Date.now()) / 1000))
      : remaining;
    const nextLeft = Math.max(5, Math.min(600, currentLeft + delta));
    endTimestampRef.current = Date.now() + nextLeft * 1000;
    completedRef.current = false;
    setRemaining(nextLeft);
    if (nextLeft > totalDuration) setTotalDuration(nextLeft);
    scheduleRestTimerNotification(nextLeft, label);
  };

  const resetTimer = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    endTimestampRef.current = Date.now() + totalDuration * 1000;
    completedRef.current = false;
    setRemaining(totalDuration);
    scheduleRestTimerNotification(totalDuration, label);
  };

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const progressPct = totalDuration > 0 ? Math.min(100, Math.max(0, (remaining / totalDuration) * 100)) : 0;

  return (
    <View className="bg-[#1A1C1E] mx-6 mb-4 rounded-[28px] p-4 shadow-2xl border border-white/10">
      <View className="flex-row items-center justify-between mb-3">
        <View className="flex-row items-center flex-1 mr-2">
          <View className="bg-[#FF5722]/20 p-2 rounded-xl mr-3">
            <Timer color="#FF5722" size={18} />
          </View>
          <View className="flex-1">
            <Text className="text-white/50 font-black text-[9px] uppercase tracking-widest" numberOfLines={1}>
              {label}
            </Text>
            <Text className="text-white font-black text-2xl tracking-tight">
              {remaining === 0 ? 'Ready for Next Set!' : formatted}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center space-x-1.5">
          <TouchableOpacity activeOpacity={0.85}
            onPress={() => adjustSeconds(-15)}
            className="bg-white/10 px-2.5 py-2 rounded-xl"
          >
            <Text className="text-white font-black text-[10px]">-15s</Text>
          </TouchableOpacity>
          <TouchableOpacity activeOpacity={0.85} 
            onPress={() => adjustSeconds(15)}
            className="bg-white/10 px-2.5 py-2 rounded-xl"
          >
            <Text className="text-white font-black text-[10px]">+15s</Text>
          </TouchableOpacity>
          <TouchableOpacity activeOpacity={0.85} onPress={resetTimer} className="bg-white/10 p-2 rounded-xl">
            <RotateCcw color="white" size={14} />
          </TouchableOpacity>
          <TouchableOpacity activeOpacity={0.85}  onPress={onClose} className="bg-[#FF5722] px-3 py-2 rounded-xl flex-row items-center">
            <FastForward color="white" size={13} fill="white" />
            <Text className="text-white font-black text-[10px] uppercase ml-1">Skip</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
        <View
          style={{ width: `${progressPct}%` }}
          className={`h-full rounded-full ${remaining === 0 ? 'bg-green-500' : 'bg-[#FF5722]'}`}
        />
      </View>
    </View>
  );
}
