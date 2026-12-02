import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  Animated,
  Easing,
} from 'react-native';
import { X, Droplet } from 'lucide-react-native';

export default function HydrationModal({
  visible,
  onClose,
  onAddWater,
  waterIntake = 0,
  waterGoal = 2500,
}) {
  const [rendered, setRendered] = useState(visible);
  const progress = useRef(new Animated.Value(0)).current;
  const submittedRef = useRef(false);

  useEffect(() => {
    if (visible) {
      submittedRef.current = false;
      setRendered(true);
      progress.stopAnimation();
      progress.setValue(0);
      Animated.timing(progress, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else if (rendered) {
      progress.stopAnimation();
      Animated.timing(progress, {
        toValue: 0,
        duration: 180,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setRendered(false);
      });
    }
  }, [visible, rendered, progress]);

  if (!rendered) return null;

  const backdropStyle = {
    opacity: progress,
  };

  const cardStyle = {
    opacity: progress,
    transform: [
      {
        scale: progress.interpolate({
          inputRange: [0, 1],
          outputRange: [0.94, 1],
        }),
      },
      {
        translateY: progress.interpolate({
          inputRange: [0, 1],
          outputRange: [18, 0],
        }),
      },
    ],
  };

  return (
    <Modal
      visible={rendered}
      animationType="none"
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-center px-6">
        <Animated.View
          style={[
            {
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(0,0,0,0.55)',
            },
            backdropStyle,
          ]}
        >
          <TouchableOpacity activeOpacity={1} className="flex-1" onPress={onClose} />
        </Animated.View>

        <Animated.View style={cardStyle} className="bg-white rounded-[38px] p-7 shadow-2xl">
          <View className="flex-row items-center justify-between mb-7">
            <View>
              <Text className="text-gray-900 text-2xl font-black tracking-tight">Hydration</Text>
              <Text className="text-gray-400 text-[10px] font-black uppercase tracking-widest mt-1">
                Quick Water Intake
              </Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={onClose}
              className="bg-gray-100 p-2.5 rounded-full"
            >
              <X color="#111" size={20} />
            </TouchableOpacity>
          </View>

          <View className="flex-row space-x-3 mb-7">
            {[250, 500].map((amt) => (
              <TouchableOpacity
                activeOpacity={0.85}
                key={amt}
                onPress={() => {
                  if (submittedRef.current) return;
                  submittedRef.current = true;
                  onAddWater(amt);
                  onClose();
                }}
                className="flex-1 bg-blue-50/70 py-6 rounded-[28px] items-center border border-blue-100"
              >
                <Droplet color="#3B82F6" size={24} fill="#3B82F6" className="mb-2" />
                <Text className="text-blue-600 font-black text-xs uppercase tracking-wider">
                  +{amt}ml
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View className="items-center">
            <Text className="text-gray-400 font-bold text-[10px] uppercase tracking-widest">
              {Math.round(waterIntake)} / {Math.round(waterGoal)}ml Today
            </Text>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
