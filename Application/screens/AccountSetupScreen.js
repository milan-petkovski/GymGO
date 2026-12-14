import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Animated,
  ScrollView,
  FlatList,
  Modal,
  Easing,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ChevronRight,
  ChevronLeft,
  Ruler,
  Scale,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Crown,
  Zap,
  TrendingUp,
  Heart,
  Activity,
  User,
  UserRound,
  ArrowRight,
  Target,
  Dumbbell,
  Flame,
  Trophy,
  Footprints,
  X,
} from 'lucide-react-native';
import { supabase, getAuthenticatedUser } from '../supabaseClient';
import { fetchTodayHealthConnectMetrics } from '../services/healthConnectSafe';
import { estimateStepCalories } from '../services/smartEngine';
import * as Haptics from 'expo-haptics';
import { useOnboardingStore } from '../store/useOnboardingStore';
import { isNetworkError, useNetworkStore, checkConnectivityNow } from '../services/networkService';
import { trackAppEvent } from '../services/analyticsService';

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const BIRTH_YEARS = (() => {
  const maxYear = new Date().getFullYear() - 12;
  const minYear = 1930;
  const list = [];
  for (let y = maxYear; y >= minYear; y -= 1) {
    list.push(y);
  }
  return list;
})();

const PICKER_ITEM_HEIGHT = 44;

function BirthDatePickerModal({ visible, value, onClose, onConfirm }) {
  const insets = useSafeAreaInsets();
  const dayListRef = useRef(null);
  const monthListRef = useRef(null);
  const yearListRef = useRef(null);

  const initialDate =
    value instanceof Date && !Number.isNaN(value.getTime())
      ? value
      : new Date(1995, 0, 15);

  const [selectedYear, setSelectedYear] = useState(initialDate.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(initialDate.getMonth());
  const [selectedDay, setSelectedDay] = useState(initialDate.getDate());

  useEffect(() => {
    if (!visible) return undefined;
    const base =
      value instanceof Date && !Number.isNaN(value.getTime())
        ? value
        : new Date(1995, 0, 15);
    const y = base.getFullYear();
    const m = base.getMonth();
    const d = base.getDate();
    setSelectedYear(y);
    setSelectedMonth(m);
    setSelectedDay(d);

    const timer = setTimeout(() => {
      const dayIdx = Math.max(0, d - 1);
      const monthIdx = Math.max(0, m);
      const yearIdx = Math.max(0, BIRTH_YEARS.indexOf(y));
      dayListRef.current?.scrollToOffset({
        offset: Math.max(0, (dayIdx - 1.5) * PICKER_ITEM_HEIGHT),
        animated: false,
      });
      monthListRef.current?.scrollToOffset({
        offset: Math.max(0, (monthIdx - 1.5) * PICKER_ITEM_HEIGHT),
        animated: false,
      });
      yearListRef.current?.scrollToOffset({
        offset: Math.max(0, (yearIdx - 1.5) * PICKER_ITEM_HEIGHT),
        animated: false,
      });
    }, 60);

    return () => clearTimeout(timer);
  }, [visible, value]);

  const daysInMonth = useMemo(
    () => new Date(selectedYear, selectedMonth + 1, 0).getDate(),
    [selectedYear, selectedMonth]
  );

  useEffect(() => {
    if (selectedDay > daysInMonth) {
      setSelectedDay(daysInMonth);
    }
  }, [daysInMonth, selectedDay]);

  const daysList = useMemo(
    () => Array.from({ length: daysInMonth }, (_, i) => i + 1),
    [daysInMonth]
  );

  const getItemLayout = (_, index) => ({
    length: PICKER_ITEM_HEIGHT,
    offset: PICKER_ITEM_HEIGHT * index,
    index,
  });

  const handleSave = () => {
    const safeDay = Math.min(selectedDay, daysInMonth);
    const chosen = new Date(selectedYear, selectedMonth, safeDay);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onConfirm(chosen);
  };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={{ backgroundColor: 'rgba(0, 0, 0, 0.55)' }} className="flex-1 justify-end">
        <View
          style={{ paddingBottom: Math.max(insets.bottom, 16) + 12 }}
          className="bg-white rounded-t-[36px] px-5 pt-6"
        >
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-1 pr-3">
              <Text className="text-xl font-black text-gray-900">Select Birth Date</Text>
              <Text className="text-gray-500 text-xs font-semibold mt-0.5">
                Scroll each column to pick your Day, Month, and Year
              </Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={onClose}
              className="bg-gray-100 p-2.5 rounded-full"
            >
              <X color="#64748B" size={18} />
            </TouchableOpacity>
          </View>

          <View className="bg-orange-50 border border-orange-100 rounded-2xl py-2.5 px-4 mb-4 items-center">
            <Text className="text-[#FF5722] font-black text-base tracking-wide">
              {String(Math.min(selectedDay, daysInMonth)).padStart(2, '0')} {MONTH_NAMES[selectedMonth]} {selectedYear}
            </Text>
          </View>

          <View className="flex-row" style={{ gap: 8, height: 220 }}>
            <View className="flex-1 bg-gray-50 rounded-2xl border border-gray-100 overflow-hidden">
              <View className="bg-gray-100 py-2 items-center">
                <Text className="text-gray-600 font-black text-[10px] uppercase tracking-widest">
                  Day
                </Text>
              </View>
              <FlatList
                ref={dayListRef}
                data={daysList}
                keyExtractor={(item) => `d-${item}`}
                getItemLayout={getItemLayout}
                showsVerticalScrollIndicator={false}
                initialNumToRender={31}
                renderItem={({ item }) => {
                  const active = item === selectedDay;
                  return (
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setSelectedDay(item);
                      }}
                      style={{ height: PICKER_ITEM_HEIGHT }}
                      className={`items-center justify-center ${active ? 'bg-[#FF5722]' : ''}`}
                    >
                      <Text
                        className={`font-black text-sm ${
                          active ? 'text-white' : 'text-gray-700'
                        }`}
                      >
                        {String(item).padStart(2, '0')}
                      </Text>
                    </TouchableOpacity>
                  );
                }}
              />
            </View>

            <View className="flex-1 bg-gray-50 rounded-2xl border border-gray-100 overflow-hidden">
              <View className="bg-gray-100 py-2 items-center">
                <Text className="text-gray-600 font-black text-[10px] uppercase tracking-widest">
                  Month
                </Text>
              </View>
              <FlatList
                ref={monthListRef}
                data={MONTH_NAMES}
                keyExtractor={(item, idx) => `m-${idx}-${item}`}
                getItemLayout={getItemLayout}
                showsVerticalScrollIndicator={false}
                initialNumToRender={12}
                renderItem={({ item, index }) => {
                  const active = index === selectedMonth;
                  return (
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setSelectedMonth(index);
                      }}
                      style={{ height: PICKER_ITEM_HEIGHT }}
                      className={`items-center justify-center ${active ? 'bg-[#FF5722]' : ''}`}
                    >
                      <Text
                        className={`font-black text-sm ${
                          active ? 'text-white' : 'text-gray-700'
                        }`}
                      >
                        {item}
                      </Text>
                    </TouchableOpacity>
                  );
                }}
              />
            </View>

            <View className="flex-[1.2] bg-gray-50 rounded-2xl border border-gray-100 overflow-hidden">
              <View className="bg-orange-100 py-2 items-center">
                <Text className="text-[#FF5722] font-black text-[10px] uppercase tracking-widest">
                  Year
                </Text>
              </View>
              <FlatList
                ref={yearListRef}
                data={BIRTH_YEARS}
                keyExtractor={(item) => `y-${item}`}
                getItemLayout={getItemLayout}
                showsVerticalScrollIndicator={false}
                initialNumToRender={30}
                renderItem={({ item }) => {
                  const active = item === selectedYear;
                  return (
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setSelectedYear(item);
                      }}
                      style={{ height: PICKER_ITEM_HEIGHT }}
                      className={`items-center justify-center ${active ? 'bg-[#FF5722]' : ''}`}
                    >
                      <Text
                        className={`font-black text-sm ${
                          active ? 'text-white' : 'text-gray-700'
                        }`}
                      >
                        {item}
                      </Text>
                    </TouchableOpacity>
                  );
                }}
              />
            </View>
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleSave}
            className="bg-[#FF5722] py-4 rounded-[24px] items-center justify-center mt-5 shadow-lg shadow-orange-500/30"
          >
            <Text className="text-white font-black text-base uppercase tracking-wider">
              Confirm Birth Date
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const GOALS = [
  { id: 'muscle_gain', label: 'Muscle Gain', Icon: Dumbbell },
  { id: 'weight_loss', label: 'Weight Loss', Icon: Flame },
  { id: 'endurance', label: 'Endurance', Icon: Activity },
  { id: 'strength', label: 'Max Strength', Icon: Trophy },
];

const ACTIVITY_LEVELS = [
  { id: 'sedentary', label: 'Sedentary', description: 'Desk job, minimal daily movement', Icon: User },
  { id: 'light', label: 'Lightly Active', description: 'Training 1 to 2 days per week', Icon: Footprints },
  { id: 'moderate', label: 'Moderately Active', description: 'Training 3 to 4 days per week', Icon: Activity },
  { id: 'active', label: 'Very Active', description: 'Intense training 5 to 6 days per week', Icon: Dumbbell },
  { id: 'very_active', label: 'Athlete Tier', description: 'Daily high-volume training', Icon: Zap },
];

function PremiumFeature({ icon, title, subtitle }) {
  return (
    <View className="flex-row items-center bg-gray-50 px-4 py-3.5 rounded-[22px] border border-gray-100 mb-2.5">
      <View className="bg-orange-500/10 p-2.5 rounded-2xl shrink-0">{icon}</View>
      <View className="ml-3.5 flex-1">
        <Text className="text-gray-900 font-black text-sm leading-tight">{title}</Text>
        {subtitle ? (
          <Text className="text-gray-500 font-medium text-xs mt-0.5 leading-4">{subtitle}</Text>
        ) : null}
      </View>
    </View>
  );
}

export default function AccountSetupScreen({ onComplete }) {
  const store = useOnboardingStore();
  const [step, setStep] = useState(1);
  const [unit, setUnit] = useState('metric');
  const [loading, setLoading] = useState(false);
  const [healthConnectAvailable, setHealthConnectAvailable] = useState(Platform.OS === 'android');
  const [processingProgress] = useState(new Animated.Value(0));
  const insets = useSafeAreaInsets();

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;
  const progressAnim = useRef(new Animated.Value(0.25)).current;
  const logoScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    fadeAnim.setValue(0);
    slideAnim.setValue(20);

    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 380, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
      Animated.timing(progressAnim, {
        toValue: step <= 4 ? step / 4 : 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();

    let pulseLoop;
    if (step === 5) {
      processingProgress.setValue(0);
      pulseLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(logoScale, {
            toValue: 1.08,
            duration: 750,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(logoScale, {
            toValue: 1,
            duration: 750,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );
      pulseLoop.start();

      const progAnim = Animated.timing(processingProgress, {
        toValue: 1,
        duration: 2400,
        easing: Easing.linear,
        useNativeDriver: true,
      });
      progAnim.start(({ finished }) => {
        if (finished) setStep(6);
      });

      return () => {
        pulseLoop.stop();
        progAnim.stop();
      };
    }

    return undefined;
  }, [step]);

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [alert, setAlert] = useState({ visible: false, message: '', type: 'error' });
  const alertAnim = useRef(new Animated.Value(-150)).current;
  const alertTimeoutRef = useRef(null);

  useEffect(() => {
    return () => {
      if (alertTimeoutRef.current) clearTimeout(alertTimeoutRef.current);
    };
  }, []);

  const formatLocalDateISO = (dateObj) => {
    if (!(dateObj instanceof Date) || Number.isNaN(dateObj.getTime())) return null;
    const yyyy = dateObj.getFullYear();
    const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
    const dd = String(dateObj.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  const showAlert = (message, type = 'error') => {
    if (alertTimeoutRef.current) clearTimeout(alertTimeoutRef.current);
    setAlert({ visible: true, message, type });
    Animated.spring(alertAnim, {
      toValue: insets.top > 0 ? insets.top : 20,
      useNativeDriver: true,
    }).start();
    alertTimeoutRef.current = setTimeout(() => {
      Animated.timing(alertAnim, {
        toValue: -150,
        duration: 400,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setAlert((prev) => ({ ...prev, visible: false }));
      });
    }, 4500);
  };

  const isStepComplete = () => {
    if (step === 1) return Boolean(store.dateOfBirth && store.gender);
    if (step === 2) {
      const h = parseFloat(String(store.height || '').replace(',', '.'));
      const w = parseFloat(String(store.weight || '').replace(',', '.'));
      if (!Number.isFinite(h) || !Number.isFinite(w)) return false;
      const hCm = unit === 'metric' ? h : h * 2.54;
      const wKg = unit === 'metric' ? w : w * 0.453592;
      return hCm >= 100 && hCm <= 250 && wKg >= 25 && wKg <= 350;
    }
    if (step === 3) return Boolean(store.activityLevel);
    if (step === 4) return Boolean(store.goal);
    return true;
  };

  const handleBack = () => step > 1 && setStep(step - 1);

  const handleNext = () => {
    if (!isStepComplete()) return;
    if (step < 4) {
      setStep(step + 1);
    } else if (step === 4) {
      setStep(5);
    } else if (step === 6) {
      setStep(7);
    }
  };

  const handleGoogleFitConnect = async () => {
    try {
      setLoading(true);
      let metrics;
      try {
        metrics = await fetchTodayHealthConnectMetrics({ promptForPermission: true });
      } catch {
        setHealthConnectAvailable(false);
        return;
      }
      if (!metrics || metrics.unavailable) {
        setHealthConnectAvailable(false);
        return;
      }
      if (metrics.permissionDenied) {
        showAlert('Health Connect permissions were not granted.', 'error');
        return;
      }

      const rawWeight = parseFloat(String(store.weight || '').replace(',', '.')) || 75;
      const weightKg = unit === 'metric' ? rawWeight : rawWeight * 0.453592;
      const dailySteps = metrics.daily_steps || 0;
      const dailyCalories =
        metrics.daily_calories > 0
          ? metrics.daily_calories
          : estimateStepCalories(dailySteps, weightKg);
      const dailyDistance = metrics.daily_distance || 0;

      const user = await getAuthenticatedUser();

      if (user) {
        await Promise.all([
          supabase.from('user_integrations').upsert(
            {
              user_id: user.id,
              provider: 'health_connect',
              connected_at: new Date().toISOString(),
              is_active: true,
              last_sync_at: new Date().toISOString(),
              metadata: {
                daily_steps: dailySteps,
                daily_calories: dailyCalories,
                daily_distance: dailyDistance,
              },
            },
            { onConflict: 'user_id,provider' }
          ),
          supabase
            .from('profiles')
            .update({
              google_fit_connected: true,
              daily_steps: dailySteps,
              daily_calories: dailyCalories,
              daily_distance: dailyDistance,
            })
            .eq('id', user.id),
        ]);
      }

      showAlert('Health Connect synced successfully!', 'success');
      await handleSubmit();
    } catch (err) {
      showAlert(
        isNetworkError(err)
          ? 'No internet connection. Try syncing Health Connect again once online.'
          : err?.message || 'Could not save Health Connect sync. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!useNetworkStore.getState().isOnline) {
      const online = await checkConnectivityNow(3000);
      if (!online) {
        showAlert('No internet connection. Your setup answers are kept. Try again once online.');
        return;
      }
    }
    setLoading(true);
    try {
      const user = await getAuthenticatedUser();
      if (!user) throw new Error('Authentication required');

      const dob = store.dateOfBirth ? new Date(store.dateOfBirth) : null;
      const dateString = dob ? formatLocalDateISO(dob) : null;
      const todayString = formatLocalDateISO(new Date());

      const metaFirst = user.user_metadata?.first_name || '';
      const metaLast = user.user_metadata?.last_name || '';
      const cleanFirstName = (store.firstName || metaFirst || 'Athlete').trim().substring(0, 50);
      const cleanLastName = (store.lastName || metaLast || 'Member').trim().substring(0, 50);

      const rawHeight = parseFloat(String(store.height || '').replace(',', '.')) || 175;
      const rawWeight = parseFloat(String(store.weight || '').replace(',', '.')) || 75;

      const height_cm = Math.max(
        100,
        Math.min(250, unit === 'metric' ? Math.round(rawHeight) : Math.round(rawHeight * 2.54))
      );
      const weight_kg = Math.max(
        25,
        Math.min(
          350,
          unit === 'metric'
            ? Number(rawWeight.toFixed(1))
            : Number((rawWeight * 0.453592).toFixed(1))
        )
      );

      const profilePayload = {
        first_name: cleanFirstName,
        last_name: cleanLastName,
        gender: store.gender,
        height_cm,
        weight_kg,
        date_of_birth: dateString,
        activity_level: store.activityLevel,
        is_verified: true,
        updated_at: new Date().toISOString(),
      };

      const { data: updatedRows, error: updateErr } = await supabase
        .from('profiles')
        .update(profilePayload)
        .eq('id', user.id)
        .select('id');

      if (updateErr) throw updateErr;

      // Fallback insert only if auth trigger had not yet materialized the profile row
      if (!Array.isArray(updatedRows) || updatedRows.length === 0) {
        const { error: insertErr } = await supabase.from('profiles').insert({
          id: user.id,
          email: user.email,
          ...profilePayload,
        });
        if (insertErr) throw insertErr;
      }

      await Promise.all([
        supabase
          .from('fitness_goals')
          .update({ is_active: false })
          .eq('user_id', user.id)
          .eq('is_active', true)
          .then(() =>
            supabase.from('fitness_goals').insert({
              user_id: user.id,
              type: store.goal || 'muscle_gain',
              title: 'Primary Training Goal',
              start_date: todayString,
              is_active: true,
            })
          ),
        supabase.from('body_measurements').insert({
          user_id: user.id,
          weight_kg,
          measured_at: todayString,
          notes: 'Initial baseline measurement',
        }),
      ]);

      trackAppEvent('onboarding_complete', {
        goal: store.goal || 'muscle_gain',
        activity_level: store.activityLevel || 'moderate',
      }).catch(() => {});
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onComplete();
    } catch (error) {
      showAlert(
        isNetworkError(error)
          ? 'No internet connection. Your setup answers are kept. Try again once online.'
          : error.message || 'Setup failed. Check your connection.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <Animated.View
        style={{ transform: [{ translateY: alertAnim }] }}
        className={`absolute top-0 left-6 right-6 p-4 rounded-2xl flex-row items-center z-50 shadow-lg ${
          alert.type === 'success' ? 'bg-emerald-500' : 'bg-rose-500'
        }`}
      >
        {alert.type === 'success' ? (
          <CheckCircle2 color="white" size={24} />
        ) : (
          <AlertCircle color="white" size={24} />
        )}
        <Text className="text-white font-bold ml-3 flex-1">{alert.message}</Text>
      </Animated.View>

      <View className="flex-1">
        {step <= 4 && (
          <View className="h-1.5 w-full bg-gray-100 mt-2 overflow-hidden">
            <Animated.View
              style={{
                width: '100%',
                height: '100%',
                backgroundColor: '#FF5722',
                transformOrigin: 'left',
                transform: [{ scaleX: progressAnim }],
              }}
            />
          </View>
        )}

        {step <= 4 && (
          <View className="flex-row items-center px-6 mt-4 mb-3">
            {step > 1 ? (
              <TouchableOpacity activeOpacity={0.85}
                onPress={handleBack}
                className="bg-gray-50 p-2.5 rounded-xl border border-gray-100"
              >
                <ChevronLeft color="#111" size={20} />
              </TouchableOpacity>
            ) : (
              <View className="w-10 h-10" />
            )}
            <View className="flex-1 items-center">
              <Text className="text-gray-400 font-black text-[10px] uppercase tracking-widest">
                Step {step} of 4
              </Text>
            </View>
            <View className="w-10 h-10" />
          </View>
        )}

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          <View className="flex-1 px-6">
            {step === 1 && (
              <Animated.View
                style={{ flex: 1, opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}
              >
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={{ paddingBottom: 24 }}
                >
                  <Text className="text-3xl font-black text-gray-900">Biometric</Text>
                  <Text className="text-3xl font-black text-[#FF5722] mb-2">Baseline</Text>
                  <Text className="text-gray-500 text-sm font-medium mb-6 leading-5">
                    Used to calculate your daily calorie, protein, and hydration targets.
                  </Text>

                  <Text className="text-[10px] font-black text-gray-400 mb-2.5 uppercase tracking-widest ml-1">
                    Select Gender
                  </Text>
                  <View className="flex-row space-x-3 mb-6">
                    <TouchableOpacity activeOpacity={0.85}
                      className={`flex-1 py-5 rounded-[28px] border-2 items-center justify-center ${
                        store.gender === 'male'
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-100 bg-gray-50'
                      }`}
                      onPress={() => store.setGender('male')}
                    >
                      <View
                        className={`w-12 h-12 rounded-full items-center justify-center mb-2.5 ${
                          store.gender === 'male'
                            ? 'bg-blue-500 shadow-lg shadow-blue-500/40'
                            : 'bg-gray-200'
                        }`}
                      >
                        <User color="white" size={24} />
                      </View>
                      <Text
                        className={`font-black text-xs uppercase tracking-widest ${
                          store.gender === 'male' ? 'text-blue-500' : 'text-gray-400'
                        }`}
                      >
                        Male
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      activeOpacity={0.85}
                      className={`flex-1 py-5 rounded-[28px] border-2 items-center justify-center ${
                        store.gender === 'female'
                          ? 'border-pink-500 bg-pink-50'
                          : 'border-gray-100 bg-gray-50'
                      }`}
                      onPress={() => store.setGender('female')}
                    >
                      <View
                        className={`w-12 h-12 rounded-full items-center justify-center mb-2.5 ${
                          store.gender === 'female'
                            ? 'bg-pink-500 shadow-lg shadow-pink-500/40'
                            : 'bg-gray-200'
                        }`}
                      >
                        <UserRound color="white" size={24} />
                      </View>
                      <Text
                        className={`font-black text-xs uppercase tracking-widest ${
                          store.gender === 'female' ? 'text-pink-500' : 'text-gray-400'
                        }`}
                      >
                        Female
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <Text className="text-[10px] font-black text-gray-400 mb-2.5 uppercase tracking-widest ml-1">
                    Date of Birth
                  </Text>
                  <TouchableOpacity activeOpacity={0.85}
                    onPress={() => setShowDatePicker(true)}
                    className="flex-row items-center bg-gray-50 border border-gray-200 rounded-3xl px-5 py-4 mb-2"
                  >
                    <View className="bg-orange-50 p-2.5 rounded-xl mr-3.5">
                      <Calendar size={20} color="#FF5722" />
                    </View>
                    <View className="flex-1">
                      <Text
                        className={`text-base font-black ${
                          store.dateOfBirth ? 'text-gray-900' : 'text-gray-400'
                        }`}
                      >
                        {store.dateOfBirth
                          ? new Date(store.dateOfBirth).toLocaleDateString('en-GB')
                          : 'Tap to Select Birth Date'}
                      </Text>
                      <Text className="text-gray-400 text-[11px] font-semibold mt-0.5">
                        Choose Day, Month & Year
                      </Text>
                    </View>
                    <ChevronRight color="#9CA3AF" size={18} />
                  </TouchableOpacity>
                </ScrollView>

                <BirthDatePickerModal
                  visible={showDatePicker}
                  value={store.dateOfBirth ? new Date(store.dateOfBirth) : new Date(1995, 0, 15)}
                  onClose={() => setShowDatePicker(false)}
                  onConfirm={(chosenDate) => {
                    setShowDatePicker(false);
                    store.setDateOfBirth(chosenDate);
                  }}
                />
              </Animated.View>
            )}

            {step === 2 && (
              <Animated.View
                style={{ flex: 1, opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}
              >
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={{ paddingBottom: 24 }}
                >
                  <View className="flex-row justify-between items-end mb-2">
                    <View className="flex-1 pr-2">
                      <Text className="text-3xl font-black text-gray-900">Body</Text>
                      <Text className="text-3xl font-black text-[#FF5722]">Metrics</Text>
                    </View>
                    <TouchableOpacity activeOpacity={0.85} 
                      onPress={() => setUnit(unit === 'metric' ? 'imperial' : 'metric')}
                      className="bg-gray-100 px-3.5 py-2 rounded-full border border-gray-200 shrink-0"
                    >
                      <Text className="text-gray-600 font-black text-[10px] uppercase tracking-wider">
                        Switch to {unit === 'metric' ? 'Imperial' : 'Metric'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <Text className="text-gray-500 text-sm font-medium mb-6 leading-5">
                    Powers your daily calorie budget, protein targets, and hydration requirements.
                  </Text>

                  <View className="space-y-4">
                    <View>
                      <Text className="text-[10px] font-black text-gray-400 mb-2 ml-1 uppercase">
                        Height ({unit === 'metric' ? 'cm' : 'inches'})
                      </Text>
                      <View className="flex-row items-center bg-gray-50 border border-gray-200 rounded-[24px] px-5 h-16">
                        <Ruler size={20} color="#FF5722" />
                        <TextInput
                          className="flex-1 ml-4 text-xl font-black text-gray-900"
                          keyboardType="numeric"
                          placeholder={unit === 'metric' ? '180' : '71'}
                          placeholderTextColor="#94A3B8"
                          value={store.height}
                          onChangeText={(v) => store.setMetrics(v, store.weight)}
                        />
                        <Text className="text-gray-400 font-bold">{unit === 'metric' ? 'cm' : 'in'}</Text>
                      </View>
                    </View>

                    <View>
                      <Text className="text-[10px] font-black text-gray-400 mb-2 ml-1 uppercase">
                        Weight ({unit === 'metric' ? 'kg' : 'lbs'})
                      </Text>
                      <View className="flex-row items-center bg-gray-50 border border-gray-200 rounded-[24px] px-5 h-16">
                        <Scale size={20} color="#FF5722" />
                        <TextInput
                          className="flex-1 ml-4 text-xl font-black text-gray-900"
                          keyboardType="numeric"
                          placeholder={unit === 'metric' ? '80' : '176'}
                          placeholderTextColor="#94A3B8"
                          value={store.weight}
                          onChangeText={(v) => store.setMetrics(store.height, v)}
                        />
                        <Text className="text-gray-400 font-bold">{unit === 'metric' ? 'kg' : 'lbs'}</Text>
                      </View>
                    </View>
                  </View>
                </ScrollView>
              </Animated.View>
            )}

            {step === 3 && (
              <Animated.View
                style={{ flex: 1, opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}
              >
                <Text className="text-3xl font-black text-gray-900">Training</Text>
                <Text className="text-3xl font-black text-[#FF5722] mb-2">Frequency</Text>
                <ScrollView showsVerticalScrollIndicator={false} className="mt-2" contentContainerStyle={{ paddingBottom: 20 }}>
                  <View className="space-y-2.5">
                    {ACTIVITY_LEVELS.map((level) => {
                      const LevelIcon = level.Icon;
                      const isSelected = store.activityLevel === level.id;
                      return (
                        <TouchableOpacity activeOpacity={0.85}
                          key={level.id}
                          onPress={() => store.setActivityLevel(level.id)}
                          className={`flex-row items-center p-4 rounded-[24px] border-2 ${
                            isSelected
                              ? 'border-[#FF5722] bg-[#FF5722]/5'
                              : 'border-gray-100 bg-gray-50'
                          }`}
                        >
                          <View
                            className={`p-3 rounded-2xl mr-4 ${
                              isSelected ? 'bg-[#FF5722]' : 'bg-white border border-gray-100'
                            }`}
                          >
                            <LevelIcon color={isSelected ? 'white' : '#64748B'} size={20} />
                          </View>
                          <View className="flex-1">
                            <Text
                              className={`font-black text-sm ${
                                isSelected ? 'text-[#FF5722]' : 'text-gray-900'
                              }`}
                            >
                              {level.label}
                            </Text>
                            <Text className="text-gray-500 text-xs mt-0.5">{level.description}</Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </ScrollView>
              </Animated.View>
            )}

            {step === 4 && (
              <Animated.View
                style={{ flex: 1, opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}
              >
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{ paddingBottom: 24 }}
                >
                  <Text className="text-3xl font-black text-gray-900">Primary</Text>
                  <Text className="text-3xl font-black text-[#FF5722] mb-5">Objective</Text>
                  <View className="flex-row flex-wrap justify-between">
                    {GOALS.map((g) => {
                      const GoalIcon = g.Icon;
                      const isSelected = store.goal === g.id;
                      return (
                        <TouchableOpacity activeOpacity={0.85} 
                          key={g.id}
                          className={`w-[48%] mb-3.5 px-3 py-5 rounded-[28px] border-2 items-center justify-center ${
                            isSelected
                              ? 'border-[#FF5722] bg-[#FF5722]/5'
                              : 'border-gray-100 bg-gray-50'
                          }`}
                          onPress={() => store.setGoal(g.id)}
                        >
                          <View
                            className={`p-3.5 rounded-2xl mb-3 ${
                              isSelected ? 'bg-[#FF5722]' : 'bg-white border border-gray-100'
                            }`}
                          >
                            <GoalIcon color={isSelected ? 'white' : '#64748B'} size={26} />
                          </View>
                          <Text
                            numberOfLines={2}
                            adjustsFontSizeToFit
                            minimumFontScale={0.82}
                            className={`font-black text-center text-xs uppercase tracking-wide ${
                              isSelected ? 'text-[#FF5722]' : 'text-gray-600'
                            }`}
                          >
                            {g.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </ScrollView>
              </Animated.View>
            )}

            {step === 5 && (
              <View className="flex-1 items-center justify-center">
                <Animated.View style={{ transform: [{ scale: logoScale }] }}>
                  <View className="bg-orange-500/10 p-10 rounded-[60px] border-4 border-orange-500/20">
                    <TrendingUp color="#FF5722" size={96} strokeWidth={2.5} />
                  </View>
                </Animated.View>

                <View className="mt-10 items-center">
                  <Text className="text-3xl font-black text-gray-900 text-center">Building</Text>
                  <Text className="text-4xl font-black text-[#FF5722] text-center mb-4">
                    Your Plan
                  </Text>

                  <View className="w-64 h-2 bg-gray-100 rounded-full overflow-hidden mt-4">
                    <Animated.View
                      style={{
                        width: '100%',
                        height: '100%',
                        backgroundColor: '#FF5722',
                        transformOrigin: 'left',
                        transform: [{ scaleX: processingProgress }],
                      }}
                    />
                  </View>

                  <View className="flex-row items-center mt-6">
                    <ActivityIndicator size="small" color="#FF5722" />
                    <Text className="text-gray-400 font-bold ml-3 uppercase tracking-widest text-[10px]">
                      Calculating daily calories & workouts...
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {step === 6 && (
              <Animated.View
                style={{ flex: 1, opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}
              >
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingTop: 8, paddingBottom: 12 }}
                >
                  <View className="items-center mb-4">
                    <View className="bg-orange-50 px-3.5 py-1.5 rounded-full border border-orange-200 mb-2.5">
                      <Text className="text-[#FF5722] font-black text-[10px] uppercase tracking-widest">
                        Optional Upgrade • Free Plan Included
                      </Text>
                    </View>
                    <View className="bg-[#FF5722] p-3.5 rounded-[22px] shadow-xl shadow-orange-500/30 mb-2.5">
                      <Crown color="white" size={34} strokeWidth={2} />
                    </View>
                    <Text className="text-2xl font-black text-gray-900 text-center mb-1 tracking-tight">
                      Meet GymGo Elite
                    </Text>
                    <Text className="text-gray-500 text-xs font-medium text-center px-3 leading-4">
                      GymGo is free to use. Upgrade to Elite anytime later if you want extra guidance and zero ads:
                    </Text>
                  </View>

                  <View>
                    <PremiumFeature
                      icon={<TrendingUp color="#FF5722" size={18} />}
                      title="Automatic Weight & Rep Suggestions"
                      subtitle="Clear guidance on when to lift heavier or add reps."
                    />
                    <PremiumFeature
                      icon={<Zap color="#FF5722" size={18} />}
                      title="Progress Charts & Muscle Recovery"
                      subtitle="Track your strength gains and see which muscles are rested."
                    />
                    <PremiumFeature
                      icon={<Target color="#FF5722" size={18} />}
                      title="Personalized Calorie & Meal Targets"
                      subtitle="Daily calorie, protein, and water goals tailored to you."
                    />
                    <PremiumFeature
                      icon={<CheckCircle2 color="#FF5722" size={18} />}
                      title="Unlimited History & No Ads"
                      subtitle="View your full workout history forever with an ad-free app."
                    />
                  </View>
                </ScrollView>

                <View className="pt-2.5 pb-3 bg-white border-t border-gray-100">
                  <TouchableOpacity activeOpacity={0.85}
                    onPress={handleNext}
                    className="bg-[#FF5722] py-4 rounded-[24px] items-center shadow-lg shadow-orange-500/30 flex-row justify-center"
                  >
                    <Text className="text-white font-black text-base mr-2">
                      Continue with Free Plan
                    </Text>
                    <ArrowRight color="white" size={20} />
                  </TouchableOpacity>
                  <Text className="text-gray-400 text-[11px] font-semibold text-center mt-2">
                    No payment needed now. Try Elite free for 7 days anytime in app.
                  </Text>
                </View>
              </Animated.View>
            )}

            {step === 7 && (
              <Animated.View
                style={{ flex: 1, opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}
              >
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingVertical: 20 }}
                >
                  <View className="items-center">
                    <View className="bg-rose-50 p-8 rounded-[44px] mb-6">
                      <Heart color="#F43F5E" size={76} fill="#F43F5E33" strokeWidth={1.5} />
                    </View>
                    <Text className="text-3xl font-black text-gray-900 text-center">Sync Health</Text>
                    <Text className="text-gray-500 text-center mt-3 px-4 text-sm font-medium leading-6">
                      Connect Google Health Connect to import daily steps, active calories, and distance automatically.
                    </Text>

                    {!healthConnectAvailable && (
                      <View className="w-full mt-5 bg-amber-50 border border-amber-200 rounded-[24px] px-4 py-3.5 flex-row items-center justify-center">
                        <View className="bg-amber-500/10 p-2 rounded-xl mr-2.5 shrink-0">
                          <Heart color="#F59E0B" size={16} fill="#F59E0B33" />
                        </View>
                        <Text className="text-amber-900 font-black text-[10px] uppercase tracking-wider text-center shrink">
                          Health Connect: Not Available on Device
                        </Text>
                      </View>
                    )}

                    <View className="w-full mt-8 space-y-3">
                      {healthConnectAvailable && (
                        <TouchableOpacity activeOpacity={0.85} 
                          onPress={handleGoogleFitConnect}
                          disabled={loading}
                          className="bg-[#F43F5E] w-full py-4 rounded-[26px] items-center shadow-2xl shadow-rose-500/30 flex-row justify-center"
                        >
                          {loading ? (
                            <ActivityIndicator color="white" />
                          ) : (
                            <>
                              <Text className="text-white font-black text-base mr-2">
                                Connect Health Connect
                              </Text>
                              <Activity color="white" size={20} />
                            </>
                          )}
                        </TouchableOpacity>
                      )}

                      <TouchableOpacity activeOpacity={0.85}
                        onPress={handleSubmit}
                        disabled={loading}
                        className={`items-center py-4 rounded-[26px] ${
                          !healthConnectAvailable ? 'bg-gray-900 shadow-xl' : ''
                        }`}
                      >
                        {loading && !healthConnectAvailable ? (
                          <ActivityIndicator color="white" />
                        ) : (
                          <Text
                            className={
                              !healthConnectAvailable
                                ? 'text-white font-black text-base'
                                : 'text-gray-500 font-bold text-sm'
                            }
                          >
                            {!healthConnectAvailable ? 'Finish Setup' : 'Skip for now & Launch Dashboard'}
                          </Text>
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>
                </ScrollView>
              </Animated.View>
            )}
          </View>

          {step <= 4 && (
            <View className="px-6 pt-3 pb-5 bg-white border-t border-gray-100">
              <TouchableOpacity activeOpacity={0.85}
                className={`py-4 rounded-[26px] flex-row items-center justify-center shadow-lg ${
                  isStepComplete() && !loading
                    ? 'bg-[#FF5722] shadow-orange-500/30'
                    : 'bg-gray-100'
                }`}
                onPress={handleNext}
                disabled={loading || !isStepComplete()}
              >
                {loading ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <>
                    <Text
                      className={`text-lg font-black mr-2 ${
                        isStepComplete() ? 'text-white' : 'text-gray-400'
                      }`}
                    >
                      {step === 4 ? 'Calculate My Plan' : 'Continue'}
                    </Text>
                    <ChevronRight color={isStepComplete() ? 'white' : '#D1D5DB'} size={22} />
                  </>
                )}
              </TouchableOpacity>
            </View>
          )}
        </KeyboardAvoidingView>
      </View>
    </SafeAreaView>
  );
}
