import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  Animated,
  Easing,
  ActivityIndicator,
  RefreshControl,
  Platform,
  AppState,
} from 'react-native';
import { useTopInset } from '../components/OfflineBanner';
import MainHeader from '../components/MainHeader';
import { fetchTodayHealthConnectMetrics } from '../services/healthConnectSafe';
import { supabase, getAuthenticatedUser } from '../supabaseClient';
import { fetchPublicProfileCards } from '../services/publicProfilesService';
import {
  Flame,
  Zap,
  TrendingUp,
  Crown,
  ChevronRight,
  Dumbbell,
  Users,
  X,
  Sparkles,
  CheckCircle2,
  Calendar,
  Award,
  HelpCircle,
  ChevronDown,
  Star,
  Activity,
  Footprints,
  Play,
  Droplet,
  Utensils,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useFocusEffect, useScrollToTop } from '@react-navigation/native';
import { startOfDay, format, isValid } from 'date-fns';

const safeFormatDate = (val, fmt, fallback = '--') => {
  if (!val) return fallback;
  const d = new Date(val);
  return isValid(d) ? format(d, fmt) : fallback;
};
import AdBanner from '../components/AdBanner';
import FadeInView from '../components/FadeInView';
import SoundtrackModal from '../components/SoundtrackModal';
import FoodLogModal from '../components/FoodLogModal';
import HydrationModal from '../components/HydrationModal';
import {
  calculateNutritionTargets,
  calculateStreak,
  estimateStepCalories,
} from '../services/smartEngine';
import { triggerTabLoadHaptic, triggerRefreshHaptic } from '../utils/haptics';
import { safeOpenUrl } from '../utils/linking';
import { loadActiveWorkoutDraft, clearActiveWorkoutDraft } from '../services/activeWorkoutStorage';
import { syncSmartNotifications } from '../services/smartNotifications';
import {
  readOfflineCache,
  writeOfflineCache,
  writeEntitlementCache,
} from '../services/offlineCache';
import {
  enqueueOfflineAction,
  getPendingOverlay,
  createOfflineId,
  flushOfflineQueue,
} from '../services/offlineQueue';
import {
  isNetworkError,
  onOfflineSyncComplete,
  useNetworkStore,
} from '../services/networkService';

const COACH_EMAIL = 'contact@milanwebportal.com';
const GYMGO_TEAM_IMG = require('../assets/gymgo-team.jpg');

const FAQItem = React.memo(function FAQItem({ item, isExpanded, onToggle }) {
  const animation = useRef(new Animated.Value(isExpanded ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(animation, {
      toValue: isExpanded ? 1 : 0,
      duration: 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [isExpanded, animation]);

  return (
    <View
      className={`bg-white border ${
        isExpanded ? 'border-orange-500/20 shadow-lg shadow-orange-500/5' : 'border-gray-100'
      } rounded-[32px] mb-3 overflow-hidden`}
    >
      <TouchableOpacity
        onPress={onToggle}
        activeOpacity={0.85}
        className="p-6 flex-row items-center justify-between"
      >
        <View className="flex-1 pr-4">
          <Text
            className={`font-black text-[15px] tracking-tight leading-6 ${
              isExpanded ? 'text-orange-500' : 'text-gray-900'
            }`}
          >
            {item.question}
          </Text>
        </View>
        <Animated.View
          className={`p-2 rounded-xl ${isExpanded ? 'bg-orange-500' : 'bg-gray-50'}`}
          style={{
            transform: [
              {
                rotate: animation.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0deg', '180deg'],
                }),
              },
            ],
          }}
        >
          <ChevronDown color={isExpanded ? 'white' : '#D1D5DB'} size={14} />
        </Animated.View>
      </TouchableOpacity>
      {isExpanded && (
        <Animated.View
          style={{
            opacity: animation,
            transform: [
              {
                translateY: animation.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-4, 0],
                }),
              },
            ],
          }}
        >
          <View className="px-6 pb-7">
            <View className="h-[1px] bg-gray-50 mb-5" />
            <Text className="text-gray-500 font-medium leading-6 text-[14px]">{item.answer}</Text>
          </View>
        </Animated.View>
      )}
    </View>
  );
});

const AnimatedCounter = React.memo(function AnimatedCounter({
  value,
  duration = 550,
  delay = 0,
  suffix = '',
  decimals = 0,
}) {
  const factor = Math.pow(10, decimals);
  const parseVal = (v) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return 0;
    return decimals > 0 ? Math.round(n * factor) / factor : Math.round(n);
  };
  const target = parseVal(value);
  const [count, setCount] = useState(target);
  const prevValue = useRef(target);
  const renderedRef = useRef(target);

  useEffect(() => {
    const start = prevValue.current;
    const end = parseVal(value);

    if (start === end) {
      if (renderedRef.current !== end) {
        renderedRef.current = end;
        setCount(end);
      }
      return undefined;
    }

    let startTime = null;
    let animationFrame;

    const timeout = setTimeout(() => {
      const animate = (timestamp) => {
        if (!startTime) startTime = timestamp;
        const progress = Math.min((timestamp - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const rawCurrent = start + eased * (end - start);
        const currentCount =
          decimals > 0 ? Math.round(rawCurrent * factor) / factor : Math.round(rawCurrent);

        if (currentCount !== renderedRef.current) {
          renderedRef.current = currentCount;
          setCount(currentCount);
        }

        if (progress < 1) {
          animationFrame = requestAnimationFrame(animate);
        } else {
          prevValue.current = end;
        }
      };
      animationFrame = requestAnimationFrame(animate);
    }, Math.min(delay, 250));

    return () => {
      clearTimeout(timeout);
      if (animationFrame) cancelAnimationFrame(animationFrame);
    };
  }, [value, duration, delay, decimals, factor]);

  const formatted =
    decimals > 0
      ? Number.isInteger(count)
        ? String(count)
        : count.toFixed(decimals).replace(/\.?0+$/, '')
      : count.toLocaleString();

  return (
    <>
      {formatted}
      {suffix}
    </>
  );
});

const SectionHeader = React.memo(function SectionHeader({ label, title, onPress }) {
  return (
    <View className="flex-row justify-between items-end mb-6 px-6">
      <View>
        <Text className="text-gray-400 font-black text-[10px] uppercase tracking-[4px] mb-1.5">
          {label}
        </Text>
        <Text className="text-2xl font-black text-gray-900 tracking-tighter leading-none">
          {title}
        </Text>
      </View>
      {onPress && (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onPress}
          className="bg-white p-3 rounded-2xl border border-gray-100 shadow-sm"
        >
          <ChevronRight color="#FF5722" size={20} />
        </TouchableOpacity>
      )}
    </View>
  );
});

export default function HomeScreen({ navigation }) {
  const topInset = useTopInset();
  const scrollRef = useRef(null);
  const pendingScrollTopRef = useRef(false);
  useScrollToTop(scrollRef);
  const [userName, setUserName] = useState('');
  const [stats, setStats] = useState({
    todayCalories: 0,
    calorieGoal: 2000,
    baseCalorieGoal: 2000,
    stepCalories: 0,
    todayIntake: 0,
    waterIntake: 0,
    waterGoal: 2500,
    goalLabel: 'Muscle Gain',
    adaptiveAdjustment: 0,
    todaySteps: 0,
    sessionCount: 0,
    weight: null,
    latestAchievement: null,
    healthConnected: false,
    streak: 0,
  });
  const [trainers, setTrainers] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [expandedFaq, setExpandedFaq] = useState(null);
  const [activePrograms, setActivePrograms] = useState([]);
  const [activeDraft, setActiveDraft] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isPremium, setIsPremium] = useState(false);
  const [showMusicModal, setShowMusicModal] = useState(false);
  const calorieAnim = useRef(new Animated.Value(0)).current;
  const celebrationAnim = useRef(new Animated.Value(1)).current;
  const [celebrated, setCelebrated] = useState(false);
  const [calorieBarWidth, setCalorieBarWidth] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [showFoodModal, setShowFoodModal] = useState(false);
  const [showWaterModal, setShowWaterModal] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const toastTimerRef = useRef(null);
  const isFocusedRef = useRef(false);
  const hasLoadedOnceRef = useRef(false);
  const lastFetchAtRef = useRef(0);
  const smartSyncContextRef = useRef({ sessions: [], goal: 'muscle_gain' });

  const showQuickToast = useCallback((msg) => {
    if (!msg) return;
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!loading) {
      const safeGoal = Math.max(1, stats.calorieGoal);
      const ratio = Math.min(1, Math.max(0, stats.todayIntake / safeGoal));
      Animated.timing(calorieAnim, {
        toValue: ratio,
        duration: 650,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();

      if (stats.todayIntake >= safeGoal && !celebrated) {
        setCelebrated(true);
        Animated.sequence([
          Animated.timing(celebrationAnim, { toValue: 1.06, duration: 180, useNativeDriver: true }),
          Animated.spring(celebrationAnim, { toValue: 1, friction: 5, useNativeDriver: true }),
        ]).start();
      }
    }
  }, [loading, stats.todayIntake, stats.calorieGoal, celebrated, calorieAnim, celebrationAnim]);

  const calculateTotalWeight = (session) => {
    let total = 0;
    session.workout_session_exercises?.forEach((ex) => {
      ex.exercise_sets?.forEach((set) => {
        total += (set.weight_kg || 0) * (set.reps_completed || 0);
      });
    });
    return total;
  };

  const syncHealthData = async () => {
    const metrics = await fetchTodayHealthConnectMetrics({ promptForPermission: false });
    if (!metrics || metrics.unavailable || metrics.permissionDenied || !metrics.connected) {
      return null;
    }
    return {
      totalSteps: metrics.daily_steps,
      dailyCalories: metrics.daily_calories,
      dailyDistance: metrics.daily_distance,
      connected: true,
    };
  };

  const fetchUserData = useCallback(async () => {
    try {
      const user = await getAuthenticatedUser();
      if (!user) return;

      const todayStart = startOfDay(new Date());
      const todayStartMs = todayStart.getTime();
      const todayDateKey = format(todayStart, 'yyyy-MM-dd');
      const localStart = todayStart.toISOString();

      const sum = (arr, key) => (arr || []).reduce((acc, curr) => acc + (Number(curr[key]) || 0), 0);

      const applyCachedSnapshot = (cached, overlay) => {
        if (!cached) return false;
        const isSameDayCache = cached.dateKey === todayDateKey;
        const baseIntake = isSameDayCache ? Number(cached.stats?.todayIntake) || 0 : 0;
        const baseWater = isSameDayCache ? Number(cached.stats?.waterIntake) || 0 : 0;
        const baseTodayBurned = isSameDayCache ? Number(cached.stats?.todayCalories) || 0 : 0;
        const cachedBaseCalorieGoal =
          Number(cached.stats?.baseCalorieGoal) || Number(cached.stats?.calorieGoal) || 2000;
        const cachedStepCalories = isSameDayCache ? Number(cached.stats?.stepCalories) || 0 : 0;
        const cachedSteps = isSameDayCache ? Number(cached.stats?.todaySteps) || 0 : 0;

        const pendingMealsCal = sum(overlay?.pendingMealsToday, 'calories');
        const pendingWaterMl = Number(overlay?.pendingWaterTodayMl) || 0;
        const pendingWorkouts = overlay?.pendingWorkouts || [];
        const pendingTodayWorkouts = pendingWorkouts.filter(
          (w) => w.started_at && new Date(w.started_at).getTime() >= todayStartMs
        );
        const pendingBurnedToday = sum(pendingTodayWorkouts, 'calories_burned');

        const mergedRecent = [...pendingWorkouts, ...(cached.recentActivity || [])]
          .filter((s) => !overlay?.deletedSessionIds?.has(s.id))
          .slice(0, 3);

        const nextWeight =
          overlay?.latestWeightEntry?.weight_kg ??
          overlay?.pendingProfilePatch?.weight_kg ??
          cached.stats?.weight ??
          null;

        const nextFirstName =
          overlay?.pendingProfilePatch?.first_name ?? cached.userName ?? '';

        setUserName(nextFirstName);
        setIsPremium(Boolean(cached.isPremium));
        setActivePrograms(cached.activePrograms || []);
        setTrainers(cached.trainers || []);
        setRecentActivity(mergedRecent);
        setFaqs(cached.faqs || []);
        setStats({
          ...(cached.stats || {}),
          todayCalories: baseTodayBurned + pendingBurnedToday,
          todayIntake: baseIntake + pendingMealsCal,
          waterIntake: baseWater + pendingWaterMl,
          todaySteps: cachedSteps,
          stepCalories: cachedStepCalories,
          baseCalorieGoal: cachedBaseCalorieGoal,
          calorieGoal: isSameDayCache
            ? Number(cached.stats?.calorieGoal) || cachedBaseCalorieGoal
            : cachedBaseCalorieGoal,
          sessionCount: Math.max(
            0,
            (Number(cached.stats?.sessionCount) || 0) +
              pendingWorkouts.length -
              (overlay?.deletedSessionIds?.size || 0)
          ),
          weight: nextWeight,
        });
        return true;
      };

      const overlayBefore = await getPendingOverlay(user.id, todayStartMs);
      const cachedHome = await readOfflineCache(user.id, 'home');
      const hydratedFromCache = !hasLoadedOnceRef.current && applyCachedSnapshot(cachedHome, overlayBefore);

      if (hydratedFromCache) {
        setLoading(false);
        hasLoadedOnceRef.current = true;
      } else if (!hasLoadedOnceRef.current) {
        setLoading(true);
      }

      if (!useNetworkStore.getState().isOnline) {
        if (cachedHome) {
          applyCachedSnapshot(cachedHome, overlayBefore);
        }
        return;
      }

      const results = await Promise.allSettled([
        supabase.from('profiles').select('*').eq('id', user.id).single(),
        supabase
          .from('body_measurements')
          .select('weight_kg, measured_at')
          .eq('user_id', user.id)
          .order('measured_at', { ascending: false })
          .limit(10),
        supabase
          .from('fitness_goals')
          .select('type')
          .eq('user_id', user.id)
          .eq('is_active', true)
          .order('created_at', { ascending: false })
          .limit(1),
        supabase
          .from('user_achievements')
          .select('achievements(name, icon_url)')
          .eq('user_id', user.id)
          .order('earned_at', { ascending: false })
          .limit(1),
        supabase
          .from('workout_sessions')
          .select('started_at, calories_burned')
          .eq('user_id', user.id)
          .order('started_at', { ascending: false })
          .limit(400),
        supabase
          .from('trainer_profiles')
          .select('*')
          .eq('is_active', true)
          .limit(5),
        supabase
          .from('workout_sessions')
          .select(
            '*, workouts(name), workout_session_exercises(id, exercises(name, muscle_groups), exercise_sets(weight_kg, reps_completed, is_warmup))'
          )
          .eq('user_id', user.id)
          .order('started_at', { ascending: false })
          .limit(15),
        supabase.from('faqs').select('*').eq('is_active', true).order('order_index', { ascending: true }),
        supabase.from('nutrition_logs').select('calories').eq('user_id', user.id).gte('logged_at', localStart),
        supabase.from('hydration_logs').select('amount_ml').eq('user_id', user.id).gte('logged_at', localStart),
        supabase.from('user_purchases').select('program_id').eq('user_id', user.id),
        supabase
          .from('training_programs')
          .select('*, trainer_profiles(user_id)')
          .eq('is_active', true),
        Platform.OS === 'android' ? syncHealthData() : Promise.resolve(null),
      ]);

      const unwrap = (idx) => {
        const res = results[idx];
        if (res?.status !== 'fulfilled') return null;
        return res.value && 'data' in res.value ? res.value.data : res.value;
      };

      const profile = unwrap(0);
      const measurements = unwrap(1);
      const activeGoals = unwrap(2);
      const achievements = unwrap(3);
      const allSessionsData = unwrap(4);
      const rawTrainersData = unwrap(5) || [];
      const history = unwrap(6);
      const faqsData = unwrap(7);
      const nutrition = unwrap(8);
      const hydration = unwrap(9);
      const purchases = unwrap(10);
      const rawAllProgramsData = unwrap(11) || [];
      const healthResult = unwrap(12);

      // If network failed and profile could not be fetched, keep cached data intact instead of wiping UI to zeros
      if (!profile) {
        if (cachedHome) {
          applyCachedSnapshot(cachedHome, overlayBefore);
        }
        return;
      }

      const publicCardUserIds = [
        ...rawTrainersData.map((t) => t.user_id).filter(Boolean),
        ...rawAllProgramsData.map((p) => p.trainer_profiles?.user_id).filter(Boolean),
      ];
      const publicCardsMap =
        publicCardUserIds.length > 0
          ? await fetchPublicProfileCards(publicCardUserIds)
          : new Map();

      const trainersData = rawTrainersData.map((t) => ({
        ...t,
        profiles: publicCardsMap.get(t.user_id) || null,
      }));
      const allProgramsData = rawAllProgramsData.map((p) => ({
        ...p,
        trainer_profiles: p.trainer_profiles
          ? {
              ...p.trainer_profiles,
              profiles: publicCardsMap.get(p.trainer_profiles.user_id) || null,
            }
          : null,
      }));

      const overlay = await getPendingOverlay(user.id, todayStartMs);

      const detailedRecent = (history || []).filter((s) => !overlay.deletedSessionIds.has(s.id));
      const rawAllSessions = (allSessionsData || []).filter((s) => !overlay.deletedSessionIds.has(s.id));
      const serverAllSessions =
        detailedRecent.length > 0 && rawAllSessions.length >= detailedRecent.length
          ? [...detailedRecent, ...rawAllSessions.slice(detailedRecent.length)]
          : rawAllSessions.length > 0
            ? rawAllSessions
            : detailedRecent;
      const allSessions = [...overlay.pendingWorkouts, ...serverAllSessions];
      const todaySessions = allSessions.filter(
        (s) => s.started_at && new Date(s.started_at).getTime() >= todayStartMs
      );
      const serverTodaySessions = serverAllSessions.filter(
        (s) => s.started_at && new Date(s.started_at).getTime() >= todayStartMs
      );

      const latestWeight =
        overlay.latestWeightEntry?.weight_kg ||
        overlay.pendingProfilePatch?.weight_kg ||
        measurements?.[0]?.weight_kg ||
        profile?.weight_kg ||
        80;
      const profileWithLatestWeight = { ...(profile || {}), weight_kg: latestWeight };
      const goalType = activeGoals?.[0]?.type || profile?.goal || 'muscle_gain';

      let liveSteps = Number(profile?.daily_steps) || 0;
      if (profile?.google_fit_connected && healthResult?.connected) {
        liveSteps = healthResult.totalSteps;
        const resolvedDailyCalories =
          healthResult.dailyCalories > 0
            ? healthResult.dailyCalories
            : estimateStepCalories(liveSteps, latestWeight);
        const stepsChanged =
          liveSteps !== (Number(profile?.daily_steps) || 0) ||
          resolvedDailyCalories !== (Number(profile?.daily_calories) || 0) ||
          healthResult.dailyDistance !== (Number(profile?.daily_distance) || 0);
        if (stepsChanged) {
          Promise.resolve(
            supabase
              .from('profiles')
              .update({
                daily_steps: liveSteps,
                daily_calories: resolvedDailyCalories,
                daily_distance: healthResult.dailyDistance,
                updated_at: new Date().toISOString(),
              })
              .eq('id', user.id)
          ).catch(() => {});
        }
      }

      const activeStepsForTarget = profile?.google_fit_connected ? liveSteps : 0;
      const nutritionTargets = calculateNutritionTargets(
        profileWithLatestWeight,
        goalType,
        measurements || [],
        { todaySteps: activeStepsForTarget }
      );

      const hasEliteAccess = Boolean(
        profile?.is_premium || profile?.role === 'trainer' || profile?.role === 'admin'
      );
      const purchasedIds = (purchases || []).map((p) => p.program_id).filter(Boolean);
      const purchasedSet = new Set(purchasedIds);
      const accessiblePrograms = (allProgramsData || [])
        .filter(
          (p) => hasEliteAccess || !p.is_premium || Number(p.price) === 0 || purchasedSet.has(p.id)
        )
        .slice(0, 2);

      setActivePrograms(accessiblePrograms);

      const serverTodayIntake = sum(nutrition, 'calories');
      const serverWaterIntake = sum(hydration, 'amount_ml');
      const nextTodayIntake = serverTodayIntake + sum(overlay.pendingMealsToday, 'calories');
      const nextWaterIntake = serverWaterIntake + overlay.pendingWaterTodayMl;

      const nextStats = {
        todayCalories: sum(todaySessions, 'calories_burned'),
        todayIntake: nextTodayIntake,
        waterIntake: nextWaterIntake,
        waterGoal: nutritionTargets.waterGoalMl,
        calorieGoal: nutritionTargets.calorieGoal,
        baseCalorieGoal: nutritionTargets.baseCalorieGoal,
        stepCalories: nutritionTargets.stepCalories,
        goalLabel: nutritionTargets.goalLabel,
        adaptiveAdjustment: nutritionTargets.adaptiveAdjustment,
        todaySteps: liveSteps,
        sessionCount: allSessions.length,
        weight: latestWeight,
        latestAchievement: achievements?.[0]?.achievements || null,
        healthConnected: Boolean(profile?.google_fit_connected),
        streak: calculateStreak(allSessions),
      };

      setStats(nextStats);

      smartSyncContextRef.current = {
        sessions: allSessions,
        goal: goalType,
        goalLabel: nutritionTargets.goalLabel,
        calorieGoal: nutritionTargets.calorieGoal,
        waterGoal: nutritionTargets.waterGoalMl,
      };

      syncSmartNotifications({
        sessions: allSessions,
        goal: goalType,
        goalLabel: nutritionTargets.goalLabel,
        todayIntake: nextTodayIntake,
        calorieGoal: nutritionTargets.calorieGoal,
        waterIntake: nextWaterIntake,
        waterGoal: nutritionTargets.waterGoalMl,
        requestPermission: !hasLoadedOnceRef.current,
      }).catch(() => {});

      const resolvedFirstName = overlay.pendingProfilePatch?.first_name || profile.first_name || '';
      setUserName(resolvedFirstName);
      setIsPremium(hasEliteAccess);

      const mappedTrainers = (trainersData || []).map((t) => ({
        id: t.id,
        name: t.profiles
          ? `${t.profiles.first_name || ''} ${t.profiles.last_name || ''}`.trim() || 'Trainer'
          : 'Trainer',
        specialty: t.specializations?.[0] || 'Expert Coach',
        image: t.profiles?.avatar_url || null,
        rating: t.rating_avg || 5.0,
        is_verified: Boolean(t.profiles?.is_verified),
      }));

      setTrainers(mappedTrainers);
      const nextRecent = [...overlay.pendingWorkouts, ...detailedRecent].slice(0, 3);
      setRecentActivity(nextRecent);
      setFaqs(faqsData || []);

      // Persist clean server snapshot (without pending overlay) so future offline merges never double-count
      writeOfflineCache(user.id, 'home', {
        dateKey: todayDateKey,
        userName: profile.first_name || '',
        isPremium: hasEliteAccess,
        activePrograms: accessiblePrograms,
        trainers: mappedTrainers,
        recentActivity: detailedRecent.slice(0, 3),
        faqs: faqsData || [],
        stats: {
          ...nextStats,
          todayCalories: sum(serverTodaySessions, 'calories_burned'),
          todayIntake: serverTodayIntake,
          waterIntake: serverWaterIntake,
          sessionCount: serverAllSessions.length,
          weight: measurements?.[0]?.weight_kg || profile?.weight_kg || 80,
        },
      }).catch(() => {});

      writeEntitlementCache(user.id, {
        isPremium: hasEliteAccess,
        purchasedProgramIds: purchasedIds,
      }).catch(() => {});
    } catch {
      // Silent production guard
    } finally {
      setLoading(false);
      setRefreshing(false);
      lastFetchAtRef.current = Date.now();
      hasLoadedOnceRef.current = true;
      triggerTabLoadHaptic(isFocusedRef.current);
    }
  }, []);

  const handleLogMeal = async ({ name, type, calories, protein, carbs, fats }) => {
    const safeCalories = Math.max(0, Math.round(Number(calories) || 0));
    if (safeCalories <= 0) return false;

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setStats((prev) => ({ ...prev, todayIntake: prev.todayIntake + safeCalories }));

    const mealPayload = {
      name: String(name || 'Quick Meal').trim(),
      type: type || 'Lunch',
      calories: safeCalories,
      protein: Math.max(0, Number(protein) || 0),
      carbs: Math.max(0, Number(carbs) || 0),
      fats: Math.max(0, Number(fats) || 0),
      logged_at: new Date().toISOString(),
    };

    try {
      const user = await getAuthenticatedUser();
      if (!user) throw new Error('Not authenticated');

      if (!useNetworkStore.getState().isOnline) {
        await enqueueOfflineAction(user.id, 'LOG_MEAL', {
          ...mealPayload,
          localId: createOfflineId('meal'),
        });
        showQuickToast('Meal saved offline • Will sync when online');
        return true;
      }

      const { error } = await supabase.from('nutrition_logs').insert({
        user_id: user.id,
        name: mealPayload.name,
        type: mealPayload.type,
        calories: mealPayload.calories,
        protein: mealPayload.protein,
        carbs: mealPayload.carbs,
        fats: mealPayload.fats,
      });

      if (error) throw error;
      const nextIntake = (Number(smartSyncContextRef.current?.todayIntake) || 0) + safeCalories;
      smartSyncContextRef.current = {
        ...smartSyncContextRef.current,
        todayIntake: nextIntake,
      };
      syncSmartNotifications({
        ...smartSyncContextRef.current,
        force: true,
      }).catch(() => {});
      return true;
    } catch (e) {
      const user = await getAuthenticatedUser();
      if (user && isNetworkError(e)) {
        await enqueueOfflineAction(user.id, 'LOG_MEAL', {
          ...mealPayload,
          localId: createOfflineId('meal'),
        });
        showQuickToast('Meal saved offline • Will sync when online');
        return true;
      }
      setStats((prev) => ({ ...prev, todayIntake: Math.max(0, prev.todayIntake - safeCalories) }));
      showQuickToast('Could not save meal. Please try again.');
      if (__DEV__) console.error(e);
      return false;
    }
  };

  const handleAddWater = async (amount) => {
    const ml = Number(amount) || 0;
    if (ml <= 0) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setStats((prev) => ({ ...prev, waterIntake: prev.waterIntake + ml }));

    const loggedAt = new Date().toISOString();

    try {
      const user = await getAuthenticatedUser();
      if (!user) throw new Error('Not authenticated');

      if (!useNetworkStore.getState().isOnline) {
        await enqueueOfflineAction(user.id, 'LOG_WATER', {
          amount_ml: ml,
          logged_at: loggedAt,
        });
        showQuickToast(`+${ml}ml saved offline • Will sync when online`);
        return;
      }

      const { error } = await supabase.from('hydration_logs').insert({
        user_id: user.id,
        amount_ml: ml,
      });

      if (error) throw error;
      const nextWater = (Number(smartSyncContextRef.current?.waterIntake) || 0) + ml;
      smartSyncContextRef.current = {
        ...smartSyncContextRef.current,
        waterIntake: nextWater,
      };
      syncSmartNotifications({
        ...smartSyncContextRef.current,
        force: true,
      }).catch(() => {});
    } catch (e) {
      const user = await getAuthenticatedUser();
      if (user && isNetworkError(e)) {
        await enqueueOfflineAction(user.id, 'LOG_WATER', {
          amount_ml: ml,
          logged_at: loggedAt,
        });
        showQuickToast(`+${ml}ml saved offline • Will sync when online`);
        return;
      }
      setStats((prev) => ({ ...prev, waterIntake: Math.max(0, prev.waterIntake - ml) }));
      showQuickToast('Could not save water intake. Please try again.');
      if (__DEV__) console.error(e);
    }
  };

  const lastLoadedDateRef = useRef(format(new Date(), 'yyyy-MM-dd'));

  useEffect(() => {
    const unsubSync = onOfflineSyncComplete(() => {
      fetchUserData();
    });
    const appSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        const currentDateKey = format(new Date(), 'yyyy-MM-dd');
        if (currentDateKey !== lastLoadedDateRef.current) {
          lastLoadedDateRef.current = currentDateKey;
          fetchUserData();
        }
      }
    });
    return () => {
      unsubSync();
      appSub?.remove?.();
    };
  }, [fetchUserData]);

  useEffect(() => {
    const unsubTabPress = navigation.addListener('tabPress', () => {
      pendingScrollTopRef.current = true;
      requestAnimationFrame(() => {
        scrollRef.current?.scrollTo({ y: 0, animated: false });
      });
    });
    return unsubTabPress;
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      isFocusedRef.current = true;
      if (pendingScrollTopRef.current) {
        pendingScrollTopRef.current = false;
        requestAnimationFrame(() => {
          scrollRef.current?.scrollTo({ y: 0, animated: false });
        });
      }
      loadActiveWorkoutDraft().then(setActiveDraft);
      const now = Date.now();
      if (!hasLoadedOnceRef.current || now - lastFetchAtRef.current >= 1500) {
        fetchUserData();
      }
      return () => {
        isFocusedRef.current = false;
      };
    }, [fetchUserData])
  );

  const safeCalorieGoal = Math.max(1, stats.calorieGoal);
  const calorieProgress = Math.min(100, (stats.todayIntake / safeCalorieGoal) * 100);

  return (
    <View className="flex-1 bg-[#FBFBFB]" style={{ paddingTop: topInset }}>
      {/* HEADER */}
      <MainHeader
        onPressMusic={() => setShowMusicModal(true)}
        onPressAddWorkout={() =>
          navigation.navigate('WorkoutPlayer', { mode: 'standard', workoutName: 'New Workout' })
        }
        isPremium={isPremium}
        onPressPremium={() =>
          isPremium
            ? safeOpenUrl('https://gymgo.milanwebportal.com/support.html')
            : navigation.navigate('Premium')
        }
      />

      {loading ? (
        <View className="flex-1 items-center justify-center z-50">
          <View className="items-center justify-center">
            <ActivityIndicator color="#FF5722" size="large" />
            <Text className="text-gray-400 font-bold mt-4 uppercase text-[10px] tracking-[3px]">
              LOADING DASHBOARD...
            </Text>
          </View>
        </View>
      ) : (
        <ScrollView
          ref={scrollRef}
          className="flex-1"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 0 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={async () => {
                if (refreshing) return;
                triggerRefreshHaptic();
                setRefreshing(true);
                await flushOfflineQueue().catch(() => {});
                fetchUserData();
              }}
              tintColor="#FF5722"
            />
          }
        >
          <FadeInView delay={50} trigger={refreshing} ready={!loading} className="px-6 pt-5 pb-5">
            <View className="flex-row items-baseline">
              <Text
                className="text-4xl font-black text-gray-900 tracking-tighter shrink"
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                Hey, {userName || 'Athlete'}
              </Text>
              <Text className="text-orange-500 text-4xl font-black ml-1">.</Text>
            </View>
          </FadeInView>

          {activeDraft?.sessionExercises?.length > 0 && (
            <FadeInView delay={75} ready={!loading} className="px-6 mb-5">
              <View className="bg-[#1A1C1E] rounded-[28px] p-4 flex-row items-center border border-[#FF5722]/40 shadow-lg">
                <View className="bg-[#FF5722] p-3 rounded-2xl mr-3.5 shrink-0">
                  <Dumbbell color="white" size={18} />
                </View>
                <View className="flex-1 pr-2">
                  <Text className="text-[#FF5722] font-black text-[9px] uppercase tracking-widest">
                    Workout In Progress
                  </Text>
                  <Text className="text-white font-black text-sm mt-0.5" numberOfLines={1}>
                    {activeDraft.workoutName || 'Active Session'}
                  </Text>
                  <Text className="text-white/50 font-bold text-[10px] mt-0.5" numberOfLines={1}>
                    {activeDraft.sessionExercises.length}{' '}
                    {activeDraft.sessionExercises.length === 1 ? 'exercise' : 'exercises'} saved
                  </Text>
                </View>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
                    navigation.navigate('WorkoutPlayer', {
                      resumeDraft: true,
                      workoutName: activeDraft.workoutName,
                      templateId: activeDraft.resolvedTemplateId,
                      mode: activeDraft.mode || 'standard',
                    });
                  }}
                  className="bg-[#FF5722] px-4 py-2.5 rounded-xl mr-2 shrink-0"
                >
                  <Text className="text-white font-black text-[10px] uppercase tracking-widest">
                    Resume
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={async () => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                    await clearActiveWorkoutDraft();
                    setActiveDraft(null);
                  }}
                  className="bg-white/10 p-2 rounded-xl shrink-0"
                >
                  <X color="rgba(255,255,255,0.6)" size={14} />
                </TouchableOpacity>
              </View>
            </FadeInView>
          )}

          {/* QUICK ACTIONS ROW */}
          <FadeInView delay={100} trigger={refreshing} ready={!loading} className="px-6 mb-7 flex-row" style={{ gap: 10 }}>
            <TouchableOpacity activeOpacity={0.85}
              onPress={() => navigation.navigate('WorkoutPlayer', { mode: 'standard', workoutName: 'New Session' })}
              className="flex-1 bg-[#FF5722] py-4 px-3 rounded-[24px] flex-row items-center justify-center shadow-xl shadow-orange-500/30"
            >
              <Play color="white" size={14} fill="white" />
              <Text
                className="text-white font-black text-[11px] uppercase tracking-wide ml-1.5"
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.78}
              >
                Start Workout
              </Text>
            </TouchableOpacity>
            <TouchableOpacity activeOpacity={0.85} 
              onPress={() => navigation.navigate('Trainers')}
              className="flex-1 bg-white border border-gray-200 py-4 px-3 rounded-[24px] flex-row items-center justify-center shadow-sm shadow-gray-200"
            >
              <Users color="#111" size={14} />
              <Text
                className="text-gray-900 font-black text-[11px] uppercase tracking-wide ml-1.5"
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.78}
              >
                Find Trainer
              </Text>
            </TouchableOpacity>
          </FadeInView>

          {/* ACTIVITY HERO: Adaptive TDEE Calorie Goal & Quick Actions */}
          <FadeInView delay={150} trigger={refreshing} ready={!loading} className="px-6 mb-8">
            <Animated.View
              style={{ transform: [{ scale: celebrationAnim }] }}
              className="bg-[#1A1C1E] rounded-[32px] p-6 shadow-2xl shadow-black/20 relative overflow-hidden"
            >
              {stats.todayIntake >= stats.calorieGoal && (
                <View className="absolute -top-10 -right-10 opacity-20">
                  <Sparkles color="#FF5722" size={150} />
                </View>
              )}
              <View
                style={{ backgroundColor: 'rgba(255, 87, 34, 0.1)' }}
                className="absolute -top-20 -right-20 w-64 h-64 rounded-full"
              />

              <View className="flex-row items-center justify-between mb-4">
                <View className="flex-row items-center flex-1">
                  <View className="bg-[#FF5722] w-10 h-10 rounded-[16px] items-center justify-center shadow-xl shadow-orange-500/30 mr-3 shrink-0">
                    <Flame color="white" size={20} />
                  </View>
                  <View className="flex-1">
                    <Text
                      className="text-white font-black text-sm uppercase tracking-[2px]"
                      numberOfLines={1}
                    >
                      ENERGY
                    </Text>
                    <Text
                      className="text-[#FF784E] font-extrabold text-[11px] uppercase tracking-wide mt-0.5"
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.85}
                    >
                      {stats.goalLabel}
                    </Text>
                  </View>
                </View>
              </View>

              <View className="flex-row items-baseline mb-4">
                <Text
                  className="text-white text-5xl font-black tracking-tighter"
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                >
                  <AnimatedCounter value={stats.todayIntake} delay={400} />
                </Text>
                <Text
                  style={{ color: '#CBD5E1' }}
                  className="text-base font-extrabold ml-2.5 tracking-wide uppercase"
                  numberOfLines={1}
                >
                  / {stats.calorieGoal} kcal
                </Text>
              </View>

              <View
                style={{ backgroundColor: 'rgba(255, 255, 255, 0.16)' }}
                className="h-2 rounded-full overflow-hidden"
                onLayout={(e) => {
                  const w = e.nativeEvent.layout.width;
                  if (w > 0 && w !== calorieBarWidth) setCalorieBarWidth(w);
                }}
              >
                <Animated.View
                  className="h-full w-full bg-[#FF5722] rounded-full"
                  style={{
                    transform: [
                      {
                        translateX:
                          calorieBarWidth > 0
                            ? calorieAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [-calorieBarWidth, 0],
                                extrapolate: 'clamp',
                              })
                            : -9999,
                      },
                    ],
                  }}
                />
              </View>

              <View className="mt-3.5 flex-row items-center justify-between flex-wrap" style={{ rowGap: 6 }}>
                <View className="flex-row items-center flex-1 pr-2">
                  <View
                    className={`w-2 h-2 rounded-full mr-2 shrink-0 ${
                      calorieProgress >= 100 ? 'bg-green-400' : 'bg-[#FF5722]'
                    }`}
                  />
                  <Text
                    style={{ color: '#E2E8F0' }}
                    className="font-bold text-[11px] uppercase tracking-wide flex-1"
                    numberOfLines={2}
                  >
                    {calorieProgress >= 100
                      ? 'Goal Reached!'
                      : `${Math.max(0, Math.round(stats.calorieGoal - stats.todayIntake))} kcal left`}
                    {stats.stepCalories > 0 ? ` • +${stats.stepCalories} steps` : ''}
                    {stats.todayCalories > 0 ? ` • ${stats.todayCalories} burned` : ''}
                  </Text>
                </View>

                <View className="flex-row items-center shrink-0">
                  <Droplet color="#60A5FA" size={12} fill="#60A5FA" />
                  <Text
                    style={{ color: '#7DD3FC' }}
                    className="font-black text-[11px] ml-1.5 uppercase tracking-wide"
                    numberOfLines={1}
                  >
                    <AnimatedCounter value={stats.waterIntake} delay={600} /> / {stats.waterGoal}ml
                  </Text>
                </View>
              </View>

              {/* CLEARLY LABELED LOG ACTIONS (WATER & FOOD) */}
              <View className="flex-row mt-5 pt-4 border-t border-white/10" style={{ gap: 10 }}>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
                    setShowWaterModal(true);
                  }}
                  style={{
                    backgroundColor: 'rgba(59, 130, 246, 0.18)',
                    borderColor: 'rgba(96, 165, 250, 0.38)',
                    borderWidth: 1,
                  }}
                  className="flex-1 py-3 px-3 rounded-2xl flex-row items-center justify-center"
                >
                  <Droplet color="#60A5FA" size={16} fill="#60A5FA" />
                  <Text
                    style={{ color: '#BAE6FD' }}
                    className="font-black text-xs uppercase tracking-wider ml-2"
                    numberOfLines={1}
                  >
                    Log Water
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
                    setShowFoodModal(true);
                  }}
                  style={{
                    backgroundColor: 'rgba(255, 87, 34, 0.22)',
                    borderColor: 'rgba(255, 87, 34, 0.45)',
                    borderWidth: 1,
                  }}
                  className="flex-1 py-3 px-3 rounded-2xl flex-row items-center justify-center"
                >
                  <Utensils color="#FF8A65" size={16} />
                  <Text
                    style={{ color: '#FFEDD5' }}
                    className="font-black text-xs uppercase tracking-wider ml-2"
                    numberOfLines={1}
                  >
                    Log Food
                  </Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
          </FadeInView>

          {/* MULTIPLE STATS */}
          <FadeInView delay={250} trigger={refreshing} ready={!loading} className="px-6 mb-8">
            <View className="bg-white rounded-[32px] px-2 py-5 flex-row items-center justify-between border border-gray-100 shadow-sm shadow-gray-200/50">
              <View className="items-center flex-1">
                <View className="flex-row items-center mb-1.5">
                  <Flame color="#FF5722" size={12} fill="#FF5722" />
                  <Text className="text-gray-400 text-[10px] font-black uppercase ml-1.5 tracking-[2px]">
                    Streak
                  </Text>
                </View>
                <View className="flex-row items-baseline">
                  <Text className="text-2xl font-black text-gray-900">
                    <AnimatedCounter value={stats.streak} delay={700} />
                  </Text>
                  <Text className="text-[11px] text-gray-400 font-bold ml-1 uppercase">Days</Text>
                </View>
              </View>

              <View className="w-[1px] h-10 bg-gray-100" />

              <View className="items-center flex-1">
                <View className="flex-row items-center mb-1.5">
                  <TrendingUp color="#3B82F6" size={12} />
                  <Text className="text-gray-400 text-[10px] font-black uppercase ml-1.5 tracking-[2px]">
                    Weight
                  </Text>
                </View>
                <View className="flex-row items-baseline">
                  <Text className="text-2xl font-black text-gray-900">
                    <AnimatedCounter value={stats.weight} delay={800} decimals={1} />
                  </Text>
                  <Text className="text-[11px] text-gray-400 font-bold ml-1 uppercase">kg</Text>
                </View>
              </View>

              <View className="w-[1px] h-10 bg-gray-100" />

              <View className="items-center flex-1">
                <View className="flex-row items-center mb-1.5">
                  <Zap color="#EAB308" size={12} fill="#EAB308" />
                  <Text className="text-gray-400 text-[10px] font-black uppercase ml-1.5 tracking-[2px]">
                    Sessions
                  </Text>
                </View>
                <View className="flex-row items-baseline">
                  <Text className="text-2xl font-black text-gray-900">
                    <AnimatedCounter value={stats.sessionCount} delay={900} />
                  </Text>
                  <Text className="text-[11px] text-gray-400 font-bold ml-1 uppercase">Total</Text>
                </View>
              </View>
            </View>
          </FadeInView>

          {/* STEPS */}
          {stats.healthConnected && (
            <FadeInView delay={300} trigger={refreshing} ready={!loading} className="px-6 mb-8">
              <View className="bg-white border border-gray-100 rounded-[28px] p-5 flex-row items-center justify-between shadow-lg shadow-gray-200/10">
                <View className="flex-row items-center flex-1 pr-3">
                  <View className="bg-green-50 p-3.5 rounded-xl mr-3.5">
                    <Footprints color="#10B981" size={22} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-gray-900 text-2xl font-black tracking-tighter">
                      <AnimatedCounter value={stats.todaySteps} delay={1000} />
                    </Text>
                    <Text className="text-gray-500 font-black text-[10px] uppercase tracking-[2px] mt-0.5">
                      Steps Today
                    </Text>
                  </View>
                </View>
                {stats.stepCalories > 0 ? (
                  <View className="bg-green-50 border border-green-100 px-3 py-2 rounded-2xl items-end shrink-0">
                    <Text className="text-green-700 font-black text-xs">
                      +{stats.stepCalories} kcal
                    </Text>
                    <Text className="text-green-600 font-bold text-[9px] uppercase tracking-wider">
                      Added to goal
                    </Text>
                  </View>
                ) : (
                  <Activity color="#10B981" size={24} />
                )}
              </View>
            </FadeInView>
          )}

          {/* ACHIEVEMENT */}
          {stats.latestAchievement && (
            <FadeInView delay={350} trigger={refreshing} ready={!loading} className="px-6 mb-8">
              <View className="bg-[#F8F9FA] rounded-2xl p-4 flex-row items-center border border-gray-100">
                <Award color="#FF5722" size={16} className="mr-3" />
                <View className="flex-1">
                  <Text className="text-gray-900 font-black text-[12px] uppercase tracking-wider" numberOfLines={1}>
                    {stats.latestAchievement.name}
                  </Text>
                </View>
                <Text className="text-orange-500 font-black text-[10px] uppercase tracking-[1.5px]">TOP BADGE</Text>
              </View>
            </FadeInView>
          )}

          {/* ACTIVE PROGRAMS */}
          {activePrograms.length > 0 && (
            <FadeInView delay={400} trigger={refreshing} ready={!loading} className="mb-8">
              <SectionHeader
                label="Your Journey"
                title="Active Programs"
                onPress={() => navigation.navigate('Trainers')}
              />
              <View className="px-6 space-y-4">
                {activePrograms.map((program) => (
                  <TouchableOpacity activeOpacity={0.85}
                    key={program.id}
                    onPress={() => navigation.navigate('VideoPlayer', { program })}
                    className="bg-gray-900 rounded-[36px] p-7 flex-row items-center shadow-2xl shadow-black/20"
                  >
                    <View className="bg-white/10 p-4 rounded-2xl mr-5 border border-white/5">
                      <Play color="white" size={20} fill="white" />
                    </View>
                    <View className="flex-1 pr-2">
                      <Text className="text-white font-black text-lg leading-tight tracking-tight mb-1" numberOfLines={2}>
                        {program.title}
                      </Text>
                      <Text className="text-white/40 font-bold text-[10px] uppercase tracking-[2px]">
                        {program.difficulty} • {program.duration_weeks} Weeks
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </FadeInView>
          )}

          {!isPremium && (
            <FadeInView delay={450} trigger={refreshing} ready={!loading} className="px-6 mb-8">
              <AdBanner isPremium={isPremium} />
            </FadeInView>
          )}

          {/* GYMGO PRO TEAM & COACHING */}
          <FadeInView delay={500} trigger={refreshing} ready={!loading} className="mb-8">
            <SectionHeader
              label="Pro Training"
              title="Trainers"
              onPress={() => navigation.navigate('Trainers')}
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="px-6"
              contentContainerStyle={{ paddingRight: 48 }}
            >
              <TouchableOpacity activeOpacity={0.85} 
                className="mr-4 relative shadow-2xl shadow-black/15"
                onPress={() =>
                  navigation.navigate('TrainerDetail', {
                    trainer: {
                      id: 'gymgo-team',
                      isGymGoTeam: true,
                      name: 'GymGo Team',
                      specialty: 'Pro Video Courses',
                      rating: '5.0',
                      reviews: trainers.reduce((sum, t) => sum + (Number(t.reviews) || 0), 0),
                      is_verified: true,
                    },
                  })
                }
              >
                <Image
                  source={GYMGO_TEAM_IMG}
                  className="w-64 h-64 rounded-[40px] bg-gray-900 border border-gray-100"
                  resizeMode="cover"
                />
                <View
                  style={{ backgroundColor: 'rgba(0,0,0,0.48)' }}
                  className="absolute inset-0 p-7 justify-end rounded-[40px]"
                >
                  <View className="flex-row items-center mb-2.5">
                    <View className="bg-[#FF5722] px-2.5 py-1 rounded-lg flex-row items-center shadow-lg shadow-orange-500/30">
                      <Star color="white" size={10} fill="white" />
                      <Text className="text-white font-black text-[10px] ml-1.5">5.0</Text>
                    </View>
                    <View className="ml-2.5 bg-blue-500 p-1 rounded-full border border-white/20">
                      <CheckCircle2 color="white" size={8} />
                    </View>
                  </View>
                  <Text className="text-white font-black text-xl tracking-tight mb-0.5" numberOfLines={1}>
                    GymGo Team
                  </Text>
                  <Text className="text-white/75 font-bold text-[10px] uppercase tracking-[2px]" numberOfLines={1}>
                    All Video Courses & Plans
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity activeOpacity={0.85}
                className="w-64 h-64 rounded-[40px] bg-[#1A1C1E] p-7 justify-between border border-white/10 shadow-2xl shadow-black/15"
                onPress={() =>
                  safeOpenUrl(
                    `mailto:${COACH_EMAIL}?subject=GymGo%20Trainer%20Application`
                  )
                }
              >
                <View className="bg-[#FF5722]/15 self-start px-3 py-1.5 rounded-xl border border-[#FF5722]/30">
                  <Text className="text-[#FF5722] font-black text-[10px] uppercase tracking-widest">
                    Join Our Team
                  </Text>
                </View>
                <View>
                  <Text className="text-white font-black text-xl tracking-tight mb-1.5">
                    Become a Trainer
                  </Text>
                  <Text className="text-white/60 font-medium text-xs leading-4 mb-3">
                    Publish your video courses and programs on GymGo.
                  </Text>
                  <Text className="text-[#FF5722] font-black text-[11px]" numberOfLines={1}>
                    {COACH_EMAIL}
                  </Text>
                </View>
              </TouchableOpacity>
            </ScrollView>
          </FadeInView>

          {/* RECENT ACTIVITY */}
          <FadeInView delay={600} trigger={refreshing} ready={!loading} className="mb-8">
            <SectionHeader
              label="Your Progress"
              title="Recent Activity"
              onPress={() => navigation.navigate('History')}
            />
            <View className="px-6">
              {recentActivity.length > 0 ? (
                recentActivity.map((session) => (
                  <TouchableOpacity
                    key={session.id}
                    onPress={() => navigation.navigate('History')}
                    activeOpacity={0.85}
                    className="bg-white p-4 rounded-[28px] border border-gray-100 shadow-sm shadow-gray-200 mb-3 flex-row items-center"
                  >
                    <View className="bg-orange-500/10 p-3 rounded-2xl mr-4 shrink-0">
                      <Calendar color="#FF5722" size={20} />
                    </View>
                    <View className="flex-1 pr-3">
                      <Text className="text-gray-900 font-black text-base leading-tight mb-0.5" numberOfLines={2}>
                        {session.workout_session_exercises?.[0]?.exercises?.name ||
                          session.workouts?.name ||
                          'Workout Session'}
                        {session.workout_session_exercises?.length > 1
                          ? ` +${session.workout_session_exercises.length - 1}`
                          : ''}
                      </Text>
                      <Text className="text-gray-400 font-bold text-xs" numberOfLines={1}>
                        {safeFormatDate(session.started_at, 'MMM d • HH:mm')}
                        {session.completed_at ? ` - ${safeFormatDate(session.completed_at, 'HH:mm')}` : ''}
                      </Text>
                    </View>
                    <View className="items-end shrink-0">
                      <Text className="text-[#FF5722] font-black text-base">
                        {calculateTotalWeight(session).toLocaleString()}
                      </Text>
                      <Text className="text-gray-400 font-bold text-[10px] uppercase">kg</Text>
                    </View>
                    <ChevronRight color="#D1D5DB" size={16} className="ml-2" />
                  </TouchableOpacity>
                ))
              ) : (
                <View className="bg-gray-50 rounded-[36px] p-10 items-center border border-dashed border-gray-200">
                  <Dumbbell color="#D1D5DB" size={32} />
                  <Text className="text-gray-400 font-black uppercase tracking-[4px] text-[10px] mt-4">
                    No recent activity
                  </Text>
                </View>
              )}
            </View>
          </FadeInView>

          {!isPremium && (
            <FadeInView delay={650} trigger={refreshing} ready={!loading} className="px-6 mb-8">
              <AdBanner isPremium={isPremium} />
            </FadeInView>
          )}

          {/* FAQ */}
          <FadeInView delay={750} trigger={refreshing} ready={!loading} className="px-6 mb-8">
            <View className="mb-6">
              <Text className="text-gray-400 font-black text-[10px] uppercase tracking-[4px] mb-1">
                Quick answers
              </Text>
              <View className="flex-row justify-between items-center">
                <Text className="text-2xl font-black text-gray-900 tracking-tighter">Frequently Asked</Text>
                <View className="bg-orange-50 p-3 rounded-2xl border border-orange-100">
                  <HelpCircle color="#FF5722" size={20} />
                </View>
              </View>
            </View>
            <View>
              {faqs.map((faq) => (
                <FAQItem
                  key={faq.id}
                  item={faq}
                  isExpanded={expandedFaq === faq.id}
                  onToggle={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setExpandedFaq(expandedFaq === faq.id ? null : faq.id);
                  }}
                />
              ))}
            </View>
          </FadeInView>

          {/* PREMIUM BANNER */}
          {!isPremium && (
            <FadeInView delay={850} trigger={refreshing} ready={!loading} className="px-6 mb-8">
              <TouchableOpacity activeOpacity={0.85}
                onPress={() => navigation.navigate('Premium')}
                className="bg-[#FF5722] rounded-[32px] p-8 shadow-2xl shadow-orange-500/30"
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-1 pr-4">
                    <View
                      style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
                      className="self-start px-3 py-1 rounded-full mb-3"
                    >
                      <Text className="text-white font-black text-[10px] uppercase tracking-widest">
                        7 Days Free Trial
                      </Text>
                    </View>
                    <Text className="text-white font-black text-2xl tracking-tighter leading-[28px]">
                      Unlock Premium
                    </Text>
                    <Text className="text-white/80 font-bold text-[10px] mt-2 uppercase tracking-wider">
                      Smart AI • Analytics • Ad-Free
                    </Text>
                  </View>
                  <View style={{ backgroundColor: 'rgba(255,255,255,0.2)' }} className="p-5 rounded-[24px]">
                    <Crown color="white" size={28} />
                  </View>
                </View>
              </TouchableOpacity>
            </FadeInView>
          )}

          {!isPremium && (
            <FadeInView delay={950} trigger={refreshing} ready={!loading} className="px-6 mb-4">
              <AdBanner isPremium={isPremium} />
            </FadeInView>
          )}
          <View className="h-4" />
        </ScrollView>
      )}

      {/* FULL FOOD & SMART CALORIE LOG MODAL */}
      <FoodLogModal
        visible={showFoodModal}
        onClose={() => setShowFoodModal(false)}
        onLogMeal={handleLogMeal}
      />

      {/* QUICK HYDRATION MODAL */}
      <HydrationModal
        visible={showWaterModal}
        onClose={() => setShowWaterModal(false)}
        onAddWater={handleAddWater}
        waterIntake={stats.waterIntake}
        waterGoal={stats.waterGoal}
      />

      {/* SHARED SOUNDTRACK MODAL */}
      <SoundtrackModal visible={showMusicModal} onClose={() => setShowMusicModal(false)} />

      {Boolean(toastMsg) && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            bottom: 24,
            left: 20,
            right: 20,
            backgroundColor: '#18181B',
            paddingHorizontal: 16,
            paddingVertical: 12,
            borderRadius: 16,
            alignItems: 'center',
            shadowColor: '#000',
            shadowOpacity: 0.2,
            shadowRadius: 10,
            elevation: 6,
          }}
        >
          <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '800', textAlign: 'center' }}>
            {toastMsg}
          </Text>
        </View>
      )}
    </View>
  );
}
