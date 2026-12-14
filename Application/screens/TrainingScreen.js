import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  AppState,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTopInset } from '../components/OfflineBanner';
import MainHeader from '../components/MainHeader';
import { supabase, getAuthenticatedUser } from '../supabaseClient';
import {
  Plus,
  ChevronRight,
  Sparkles,
  Zap,
  Lock,
  Play,
  Dumbbell,
  Utensils,
  Coffee,
  Pizza,
  Beef,
  Cookie,
  PlusCircle,
  Droplet,
  PieChart,
  Trash2,
  X,
} from 'lucide-react-native';
import { useFocusEffect, useScrollToTop } from '@react-navigation/native';
import { startOfDay, format } from 'date-fns';
import Svg, { Circle } from 'react-native-svg';
import AdBanner from '../components/AdBanner';
import FadeInView from '../components/FadeInView';
import SoundtrackModal from '../components/SoundtrackModal';
import FoodLogModal from '../components/FoodLogModal';
import { triggerTabLoadHaptic, triggerRefreshHaptic } from '../utils/haptics';
import { safeOpenUrl } from '../utils/linking';
import { calculateNutritionTargets, generateSmartRoutine } from '../services/smartEngine';
import { fetchTodayHealthConnectMetrics } from '../services/healthConnectSafe';
import { mergeTemplatesWithCatalog } from '../data/workoutCatalog';
import { FOOD_DATABASE_COUNT } from '../data/foodDatabase';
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

function getTemplatePreviewText(template) {
  const workoutExercises = template?.workout_exercises || [];
  if (workoutExercises.length > 0) {
    const names = workoutExercises
      .map((we) => we?.exercises?.name)
      .filter(Boolean)
      .slice(0, 3);
    if (names.length > 0) {
      return names.join(' • ');
    }
  }
  if (template?.description) {
    return template.description;
  }
  return 'Structured strength and hypertrophy routine';
}

function getTemplateMuscleTags(template) {
  const workoutExercises = template?.workout_exercises || [];
  const tags = new Set();
  workoutExercises.forEach((we) => {
    const groups = we?.exercises?.muscle_groups;
    if (Array.isArray(groups)) {
      groups.forEach((g) => {
        if (g) tags.add(String(g).trim());
      });
    } else if (we?.exercises?.category) {
      tags.add(String(we.exercises.category).trim());
    }
  });
  return Array.from(tags).slice(0, 3);
}

function summarizeMealsTotals(mealsList) {
  const todayIntake = mealsList.reduce((acc, m) => acc + (Number(m.calories) || 0), 0);
  const protein = Math.round(mealsList.reduce((acc, m) => acc + (Number(m.protein) || 0), 0));
  const carbs = Math.round(mealsList.reduce((acc, m) => acc + (Number(m.carbs) || 0), 0));
  const fats = Math.round(mealsList.reduce((acc, m) => acc + (Number(m.fats) || 0), 0));
  return { todayIntake, protein, carbs, fats };
}

export default function TrainingScreen({ navigation }) {
  const topInset = useTopInset();
  const scrollRef = useRef(null);
  const pendingScrollTopRef = useRef(false);
  useScrollToTop(scrollRef);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const isFocusedRef = useRef(false);
  const hasLoadedOnceRef = useRef(false);
  const lastFetchAtRef = useRef(0);
  const smartContextRef = useRef({ sessions: [], goal: 'muscle_gain' });
  const [templates, setTemplates] = useState([]);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [activeDraft, setActiveDraft] = useState(null);
  const [smartRoutine, setSmartRoutine] = useState(() => generateSmartRoutine());
  const [isPremium, setIsPremium] = useState(false);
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
    protein: 0,
    carbs: 0,
    fats: 0,
    macroGoals: { protein: 180, carbs: 250, fats: 70 },
  });
  const [meals, setMeals] = useState([]);

  // Modals State
  const [showMusicModal, setShowMusicModal] = useState(false);
  const [showFoodModal, setShowFoodModal] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const toastTimerRef = useRef(null);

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

  const fetchData = useCallback(async (isInitial = false) => {
    try {
      const user = await getAuthenticatedUser();
      if (!user) return;
      setCurrentUserId(user.id);

      const today = startOfDay(new Date());
      const todayStartMs = today.getTime();
      const todayDateKey = format(today, 'yyyy-MM-dd');
      const todayIso = today.toISOString();
      const sevenDaysAgoIso = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

      const applyCachedSnapshot = (cached, overlay) => {
        if (!cached) return false;
        const isSameDay = cached.dateKey === todayDateKey;
        const baseMeals = isSameDay ? cached.meals || [] : [];
        const pendingMealsFormatted = (overlay?.pendingMealsToday || []).map((m) => ({
          ...m,
          time: m.logged_at ? format(new Date(m.logged_at), 'HH:mm') : format(new Date(), 'HH:mm'),
        }));
        const mergedMeals = [...pendingMealsFormatted, ...baseMeals].filter(
          (m) => !overlay?.deletedMealIds?.has(m.id)
        );
        const totals = summarizeMealsTotals(mergedMeals);
        const baseWater = isSameDay ? Number(cached.stats?.waterIntake) || 0 : 0;
        const baseBurned = isSameDay ? Number(cached.stats?.todayCalories) || 0 : 0;
        const pendingTodayBurned = (overlay?.pendingWorkouts || [])
          .filter((w) => w.started_at && new Date(w.started_at).getTime() >= todayStartMs)
          .reduce((acc, w) => acc + (Number(w.calories_burned) || 0), 0);

        const mergedTemplates = [
          ...(overlay?.pendingRoutines || []),
          ...(cached.templates || []),
        ].filter((t) => !overlay?.deletedRoutineIds?.has(t.id));

        const cachedBaseCalorieGoal =
          Number(cached.stats?.baseCalorieGoal) || Number(cached.stats?.calorieGoal) || 2000;
        const cachedStepCalories = isSameDay ? Number(cached.stats?.stepCalories) || 0 : 0;

        setIsPremium(Boolean(cached.isPremium));
        setTemplates(mergedTemplates.length > 0 ? mergedTemplates : mergeTemplatesWithCatalog([]));
        if (cached.smartRoutine) setSmartRoutine(cached.smartRoutine);
        setMeals(mergedMeals);
        setStats({
          ...(cached.stats || {}),
          todayCalories: baseBurned + pendingTodayBurned,
          todayIntake: totals.todayIntake,
          protein: totals.protein,
          carbs: totals.carbs,
          fats: totals.fats,
          waterIntake: baseWater + (Number(overlay?.pendingWaterTodayMl) || 0),
          stepCalories: cachedStepCalories,
          baseCalorieGoal: cachedBaseCalorieGoal,
          calorieGoal: isSameDay
            ? Number(cached.stats?.calorieGoal) || cachedBaseCalorieGoal
            : cachedBaseCalorieGoal,
        });
        return true;
      };

      const overlayBefore = await getPendingOverlay(user.id, todayStartMs);
      const cachedTraining = await readOfflineCache(user.id, 'training');
      const hydrated = !hasLoadedOnceRef.current && applyCachedSnapshot(cachedTraining, overlayBefore);

      if (hydrated) {
        setLoading(false);
        hasLoadedOnceRef.current = true;
      } else if (isInitial && !hasLoadedOnceRef.current) {
        setLoading(true);
      }

      if (!useNetworkStore.getState().isOnline) {
        if (cachedTraining) {
          applyCachedSnapshot(cachedTraining, overlayBefore);
        } else {
          // Even without prior cache, built-in templates and pending meals/water work offline
          const pendingMealsFormatted = (overlayBefore.pendingMealsToday || []).map((m) => ({
            ...m,
            time: m.logged_at ? format(new Date(m.logged_at), 'HH:mm') : format(new Date(), 'HH:mm'),
          }));
          const totals = summarizeMealsTotals(pendingMealsFormatted);
          setTemplates([
            ...(overlayBefore.pendingRoutines || []),
            ...mergeTemplatesWithCatalog([]),
          ]);
          setMeals(pendingMealsFormatted);
          setStats((prev) => ({
            ...prev,
            todayIntake: totals.todayIntake,
            protein: totals.protein,
            carbs: totals.carbs,
            fats: totals.fats,
            waterIntake: overlayBefore.pendingWaterTodayMl || 0,
          }));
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
          .from('workouts')
          .select(
            '*, workout_exercises(*, exercises(id, name, muscle_groups, category, equipment_type))'
          )
          .eq('is_template', true)
          .order('name', { ascending: true }),
        supabase
          .from('workout_sessions')
          .select(
            'id, workout_id, started_at, completed_at, duration_seconds, calories_burned, workout_session_exercises(exercise_id, exercises(name, muscle_groups), exercise_sets(weight_kg, reps_completed))'
          )
          .eq('user_id', user.id)
          .gte('started_at', sevenDaysAgoIso)
          .order('started_at', { ascending: false }),
        supabase
          .from('nutrition_logs')
          .select('*')
          .eq('user_id', user.id)
          .gte('logged_at', todayIso)
          .order('logged_at', { ascending: false }),
        supabase.from('hydration_logs').select('*').eq('user_id', user.id).gte('logged_at', todayIso),
      ]);

      const [
        profile,
        measurements,
        activeGoals,
        templatesData,
        recentSessionsData,
        nutritionData,
        hydrationData,
      ] = results.map((r) => (r.status === 'fulfilled' ? r.value.data : null));

      if (!profile) {
        if (cachedTraining) {
          applyCachedSnapshot(cachedTraining, overlayBefore);
        }
        return;
      }

      const overlay = await getPendingOverlay(user.id, todayStartMs);

      const premiumStatus = Boolean(
        profile.is_premium || profile.role === 'trainer' || profile.role === 'admin'
      );
      setIsPremium(premiumStatus);

      const latestWeight =
        overlay.latestWeightEntry?.weight_kg ||
        overlay.pendingProfilePatch?.weight_kg ||
        measurements?.[0]?.weight_kg ||
        profile?.weight_kg ||
        80;
      const profileWithLatestWeight = { ...(profile || {}), weight_kg: latestWeight };
      const goalType = activeGoals?.[0]?.type || profile?.goal || 'muscle_gain';

      let liveSteps = profile?.google_fit_connected ? Number(profile?.daily_steps) || 0 : 0;
      if (profile?.google_fit_connected) {
        const hcMetrics = await fetchTodayHealthConnectMetrics({ promptForPermission: false }).catch(
          () => null
        );
        if (hcMetrics?.connected) {
          liveSteps = hcMetrics.daily_steps;
        }
      }

      const nutritionTargets = calculateNutritionTargets(
        profileWithLatestWeight,
        goalType,
        measurements || [],
        { todaySteps: liveSteps }
      );

      const serverTemplatesList = mergeTemplatesWithCatalog(templatesData || []);
      const templatesList = [
        ...overlay.pendingRoutines,
        ...serverTemplatesList,
      ].filter((t) => !overlay.deletedRoutineIds.has(t.id));

      const normalizedServerSessions = (recentSessionsData || [])
        .filter((s) => !overlay.deletedSessionIds.has(s.id))
        .map((s) => ({
          ...s,
          template_id: s.workout_id || null,
        }));
      const normalizedRecentSessions = [...overlay.pendingWorkouts, ...normalizedServerSessions];

      const computedRoutine = generateSmartRoutine({
        profile: profileWithLatestWeight,
        goalType,
        templates: templatesList,
        recentSessions: normalizedRecentSessions,
      });

      const todaySessions = normalizedRecentSessions.filter(
        (s) => s.started_at && new Date(s.started_at).getTime() >= todayStartMs
      );
      const serverTodaySessions = normalizedServerSessions.filter(
        (s) => s.started_at && new Date(s.started_at).getTime() >= todayStartMs
      );
      const todayCaloriesBurned = todaySessions.reduce(
        (acc, s) => acc + (Number(s.calories_burned) || 0),
        0
      );
      const serverTodayBurned = serverTodaySessions.reduce(
        (acc, s) => acc + (Number(s.calories_burned) || 0),
        0
      );

      const nutritionLogs = nutritionData || [];
      const serverMealsList = nutritionLogs.map((log) => ({
        id: log.id,
        name: log.name,
        type: log.type || 'Lunch',
        calories: Number(log.calories) || 0,
        protein: Number(log.protein) || 0,
        carbs: Number(log.carbs) || 0,
        fats: Number(log.fats) || 0,
        time: log.logged_at ? format(new Date(log.logged_at), 'HH:mm') : format(new Date(), 'HH:mm'),
      }));
      const pendingMealsFormatted = overlay.pendingMealsToday.map((m) => ({
        ...m,
        time: m.logged_at ? format(new Date(m.logged_at), 'HH:mm') : format(new Date(), 'HH:mm'),
      }));
      const mealsList = [...pendingMealsFormatted, ...serverMealsList].filter(
        (m) => !overlay.deletedMealIds.has(m.id)
      );

      const mealTotals = summarizeMealsTotals(mealsList);
      const serverMealTotals = summarizeMealsTotals(serverMealsList);
      const hydrationLogs = hydrationData || [];
      const serverWater = hydrationLogs.reduce((acc, log) => acc + (Number(log.amount_ml) || 0), 0);
      const totalWater = serverWater + overlay.pendingWaterTodayMl;

      smartContextRef.current = {
        sessions: normalizedRecentSessions,
        goal: goalType,
        goalLabel: nutritionTargets.goalLabel,
        calorieGoal: nutritionTargets.calorieGoal,
        waterGoal: nutritionTargets.waterGoalMl,
      };

      const nextStats = {
        todayCalories: todayCaloriesBurned,
        todayIntake: mealTotals.todayIntake,
        waterIntake: totalWater,
        waterGoal: nutritionTargets.waterGoalMl,
        goalLabel: nutritionTargets.goalLabel,
        adaptiveAdjustment: nutritionTargets.adaptiveAdjustment,
        protein: mealTotals.protein,
        carbs: mealTotals.carbs,
        fats: mealTotals.fats,
        macroGoals: nutritionTargets.macroGoals,
        calorieGoal: nutritionTargets.calorieGoal,
        baseCalorieGoal: nutritionTargets.baseCalorieGoal,
        stepCalories: nutritionTargets.stepCalories,
      };

      setTemplates(templatesList);
      setSmartRoutine(computedRoutine);
      setMeals(mealsList);
      setStats(nextStats);

      writeOfflineCache(user.id, 'training', {
        dateKey: todayDateKey,
        isPremium: premiumStatus,
        templates: serverTemplatesList,
        smartRoutine: computedRoutine,
        meals: serverMealsList,
        stats: {
          ...nextStats,
          todayCalories: serverTodayBurned,
          todayIntake: serverMealTotals.todayIntake,
          protein: serverMealTotals.protein,
          carbs: serverMealTotals.carbs,
          fats: serverMealTotals.fats,
          waterIntake: serverWater,
        },
      }).catch(() => {});

      writeEntitlementCache(user.id, { isPremium: premiumStatus }).catch(() => {});
    } catch (e) {
      if (__DEV__) console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
      lastFetchAtRef.current = Date.now();
      hasLoadedOnceRef.current = true;
      triggerTabLoadHaptic(isFocusedRef.current);
    }
  }, []);

  const lastLoadedDateRef = useRef(format(new Date(), 'yyyy-MM-dd'));

  useEffect(() => {
    const unsubSync = onOfflineSyncComplete(() => {
      fetchData(false);
    });
    const appSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        const currentDateKey = format(new Date(), 'yyyy-MM-dd');
        if (currentDateKey !== lastLoadedDateRef.current) {
          lastLoadedDateRef.current = currentDateKey;
          fetchData(false);
        }
      }
    });
    return () => {
      unsubSync();
      appSub?.remove?.();
    };
  }, [fetchData]);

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
        fetchData(true);
      }
      return () => {
        isFocusedRef.current = false;
      };
    }, [fetchData])
  );

  const handleDeleteCustomTemplate = async (tpl) => {
    if (!tpl?.id || !currentUserId || tpl.created_by !== currentUserId) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    const prevTemplates = templates;
    setTemplates((prev) => prev.filter((item) => item.id !== tpl.id));

    try {
      if (!useNetworkStore.getState().isOnline || String(tpl.id).startsWith('offline_')) {
        await enqueueOfflineAction(currentUserId, 'DELETE_ROUTINE', { id: tpl.id });
        showQuickToast('Routine removed offline • Will sync when online');
        return;
      }
      await supabase.from('workout_exercises').delete().eq('workout_id', tpl.id);
      const { error } = await supabase
        .from('workouts')
        .delete()
        .eq('id', tpl.id)
        .eq('created_by', currentUserId);
      if (error) throw error;
    } catch (err) {
      if (isNetworkError(err)) {
        await enqueueOfflineAction(currentUserId, 'DELETE_ROUTINE', { id: tpl.id });
        showQuickToast('Routine removed offline • Will sync when online');
        return;
      }
      setTemplates(prevTemplates);
      showQuickToast('Could not delete routine. Try again.');
      if (__DEV__) console.error('Delete custom routine error:', err);
    }
  };

  const onRefresh = async () => {
    if (refreshing) return;
    triggerRefreshHaptic();
    setRefreshing(true);
    await flushOfflineQueue().catch(() => {});
    fetchData(false);
  };

  const handleSmartOverloadStart = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (!isPremium) {
      navigation.navigate('Premium');
      return;
    }
    navigation.navigate('WorkoutPlayer', {
      templateId: smartRoutine.recommendedTemplate?.id,
      workoutName: smartRoutine.recommendedTemplate?.name || 'Smart Session',
      mode: 'guided',
    });
  };

  const insertMealRecord = async ({ name, type, calories, protein, carbs, fats }) => {
    const user = await getAuthenticatedUser();
    if (!user) return false;

    const nowIso = new Date().toISOString();
    const localId = createOfflineId('meal');

    const applyMealLocally = (mealId, loggedAtIso, isPending = false) => {
      const newMeal = {
        id: mealId,
        name,
        type,
        calories: Number(calories) || 0,
        protein: Number(protein) || 0,
        carbs: Number(carbs) || 0,
        fats: Number(fats) || 0,
        time: loggedAtIso ? format(new Date(loggedAtIso), 'HH:mm') : format(new Date(), 'HH:mm'),
        isPendingSync: isPending,
      };
      const nextMeals = [newMeal, ...meals];
      const totals = summarizeMealsTotals(nextMeals);
      setMeals(nextMeals);
      setStats((prev) => ({
        ...prev,
        todayIntake: totals.todayIntake,
        protein: totals.protein,
        carbs: totals.carbs,
        fats: totals.fats,
      }));
      return totals;
    };

    if (!useNetworkStore.getState().isOnline) {
      await enqueueOfflineAction(user.id, 'LOG_MEAL', {
        localId,
        name,
        type,
        calories,
        protein,
        carbs,
        fats,
        logged_at: nowIso,
      });
      applyMealLocally(localId, nowIso, true);
      showQuickToast('Meal saved offline • Will sync when online');
      return true;
    }

    try {
      const { data, error } = await supabase
        .from('nutrition_logs')
        .insert({
          user_id: user.id,
          name,
          type,
          calories,
          protein,
          carbs,
          fats,
        })
        .select()
        .single();

      if (error) throw error;

      const totals = applyMealLocally(data.id, data.logged_at, false);
      syncSmartNotifications({
        ...smartContextRef.current,
        todayIntake: totals.todayIntake,
        waterIntake: stats.waterIntake,
        force: true,
      }).catch(() => {});
      return true;
    } catch (err) {
      if (isNetworkError(err)) {
        await enqueueOfflineAction(user.id, 'LOG_MEAL', {
          localId,
          name,
          type,
          calories,
          protein,
          carbs,
          fats,
          logged_at: nowIso,
        });
        applyMealLocally(localId, nowIso, true);
        showQuickToast('Meal saved offline • Will sync when online');
        return true;
      }
      showQuickToast('Could not log meal. Please try again.');
      throw err;
    }
  };

  const handleDeleteMeal = async (meal) => {
    if (!meal?.id) return;
    const prevMeals = meals;
    const nextMeals = meals.filter((m) => m.id !== meal.id);
    const totals = summarizeMealsTotals(nextMeals);

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setMeals(nextMeals);
    setStats((prev) => ({
      ...prev,
      todayIntake: totals.todayIntake,
      protein: totals.protein,
      carbs: totals.carbs,
      fats: totals.fats,
    }));

    try {
      const user = await getAuthenticatedUser();
      if (!user) throw new Error('Not authenticated');

      if (!useNetworkStore.getState().isOnline || String(meal.id).startsWith('offline_')) {
        await enqueueOfflineAction(user.id, 'DELETE_MEAL', { id: meal.id });
        showQuickToast('Meal removed offline • Will sync when online');
        return;
      }

      const { error } = await supabase
        .from('nutrition_logs')
        .delete()
        .eq('id', meal.id)
        .eq('user_id', user.id);

      if (error) throw error;
      syncSmartNotifications({
        ...smartContextRef.current,
        todayIntake: totals.todayIntake,
        waterIntake: stats.waterIntake,
        force: true,
      }).catch(() => {});
    } catch (e) {
      const user = await getAuthenticatedUser();
      if (user && isNetworkError(e)) {
        await enqueueOfflineAction(user.id, 'DELETE_MEAL', { id: meal.id });
        showQuickToast('Meal removed offline • Will sync when online');
        return;
      }
      const rollbackTotals = summarizeMealsTotals(prevMeals);
      setMeals(prevMeals);
      setStats((prev) => ({
        ...prev,
        todayIntake: rollbackTotals.todayIntake,
        protein: rollbackTotals.protein,
        carbs: rollbackTotals.carbs,
        fats: rollbackTotals.fats,
      }));
      showQuickToast('Could not remove meal. Try again.');
      if (__DEV__) console.error(e);
    }
  };

  const handleAddWater = async (amount) => {
    const ml = Number(amount) || 0;
    if (ml <= 0) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const nextWater = stats.waterIntake + ml;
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
      syncSmartNotifications({
        ...smartContextRef.current,
        todayIntake: stats.todayIntake,
        waterIntake: nextWater,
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
      showQuickToast('Could not save water intake. Try again.');
      if (__DEV__) console.error(e);
    }
  };

  const getMealIcon = (type) => {
    switch (type) {
      case 'Breakfast':
        return <Coffee color="#FF5722" size={18} />;
      case 'Lunch':
        return <Pizza color="#FF5722" size={18} />;
      case 'Dinner':
        return <Beef color="#FF5722" size={18} />;
      default:
        return <Cookie color="#FF5722" size={18} />;
    }
  };

  const safeCalorieGoal = Math.max(1, stats.calorieGoal);
  const safeWaterGoal = Math.max(1, stats.waterGoal);
  const recommendedExerciseCount = smartRoutine.recommendedTemplate?.workout_exercises?.length || 0;
  const recommendedTags = getTemplateMuscleTags(smartRoutine.recommendedTemplate);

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
        <View className="flex-1 items-center justify-center bg-[#FBFBFB] z-50">
          <View className="items-center justify-center">
            <ActivityIndicator color="#FF5722" size="large" />
            <Text className="text-gray-400 font-bold mt-4 uppercase text-[10px] tracking-[3px]">
              LOADING TRAINING HUB...
            </Text>
          </View>
        </View>
      ) : (
        <ScrollView
          ref={scrollRef}
          className="flex-1"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 0 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FF5722" />}
        >
          <FadeInView delay={50} trigger={refreshing} ready={!loading} className="px-6 pt-5 pb-3">
            <Text className="text-gray-400 font-black text-[9px] uppercase tracking-[5px] mb-1">
              Training & Nutrition
            </Text>
            <Text className="text-3xl font-black text-gray-900 tracking-tighter leading-none">
              Workouts
            </Text>
          </FadeInView>

          {activeDraft?.sessionExercises?.length > 0 && (
            <FadeInView delay={75} ready={!loading} className="px-6 mt-2 mb-1">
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

          {/* SMART OVERLOAD ENGINE FLAGSHIP CARD */}
          <FadeInView delay={100} trigger={refreshing} ready={!loading} className="px-6 mt-3">
            <View className="bg-[#1A1C1E] rounded-[36px] p-7 shadow-2xl shadow-black/25 relative overflow-hidden border border-white/5">
              <View
                style={{ backgroundColor: 'rgba(255, 87, 34, 0.1)' }}
                className="absolute -top-16 -right-16 w-48 h-48 rounded-full"
              />

              {/* Top Badges: Engine Label + Readiness */}
              <View className="flex-row items-center justify-between mb-4">
                <View className="flex-row items-center flex-1 pr-2">
                  <View className="bg-[#FF5722] w-10 h-10 rounded-2xl items-center justify-center mr-3 shrink-0 shadow-lg shadow-orange-500/30">
                    <Sparkles color="white" size={18} />
                  </View>
                  <View className="flex-1">
                    <Text
                      className="text-[#FF5722] font-black text-[10px] uppercase tracking-widest"
                      numberOfLines={1}
                    >
                      Smart AI
                    </Text>
                    <Text
                      className="text-white/60 font-bold text-[10px] mt-0.5"
                      numberOfLines={2}
                      adjustsFontSizeToFit
                      minimumFontScale={0.82}
                    >
                      {smartRoutine.splitName}
                    </Text>
                  </View>
                </View>

                <View
                  className={`px-3 py-1.5 rounded-xl flex-row items-center border shrink-0 ${
                    smartRoutine.readinessScore >= 75
                      ? 'bg-emerald-500/15 border-emerald-500/30'
                      : 'bg-orange-500/15 border-orange-500/30'
                  }`}
                >
                  <Zap
                    color={smartRoutine.readinessScore >= 75 ? '#34D399' : '#FB923C'}
                    size={12}
                    fill={smartRoutine.readinessScore >= 75 ? '#34D399' : '#FB923C'}
                  />
                  <Text
                    className={`font-black text-[9px] uppercase tracking-wider ml-1 ${
                      smartRoutine.readinessScore >= 75 ? 'text-emerald-400' : 'text-orange-400'
                    }`}
                    numberOfLines={1}
                  >
                    {smartRoutine.readinessScore}% Ready
                  </Text>
                </View>
              </View>

              {/* Recommended Routine Title & Rationale */}
              <View className="bg-white/5 rounded-[24px] p-5 border border-white/5 mb-5">
                <Text className="text-white/40 font-black text-[8px] uppercase tracking-[2px] mb-1">
                  Recommended Today
                </Text>
                <Text className="text-white font-black text-xl tracking-tight mb-1.5" numberOfLines={2}>
                  {smartRoutine.recommendedTemplate?.name || 'Custom Strength Session'}
                </Text>
                <Text className="text-white/60 font-medium text-xs leading-5">
                  {smartRoutine.rationale}
                </Text>

                {(recommendedExerciseCount > 0 || recommendedTags.length > 0) && (
                  <View className="flex-row flex-wrap items-center mt-3 pt-3 border-t border-white/5">
                    {recommendedExerciseCount > 0 && (
                      <View className="bg-white/10 px-2.5 py-1 rounded-lg mr-2 mb-1">
                        <Text className="text-white font-black text-[9px] uppercase tracking-wider">
                          {recommendedExerciseCount} Exercises
                        </Text>
                      </View>
                    )}
                    {recommendedTags.slice(0, 3).map((tag) => (
                      <View key={tag} className="bg-[#FF5722]/15 px-2.5 py-1 rounded-lg mr-2 mb-1">
                        <Text className="text-orange-400 font-black text-[9px] uppercase tracking-wider">
                          {tag}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>

              {/* CTA Button */}
              <TouchableOpacity activeOpacity={0.85}
                onPress={handleSmartOverloadStart}
                
                className={`py-4 px-5 rounded-[24px] flex-row items-center justify-between ${
                  isPremium
                    ? 'bg-[#FF5722] shadow-xl shadow-orange-500/30'
                    : 'bg-white/10 border border-white/15'
                }`}
              >
                <View className="flex-row items-center flex-1 mr-2">
                  {isPremium ? (
                    <Play color="white" size={16} fill="white" />
                  ) : (
                    <Lock color="#FF5722" size={16} />
                  )}
                  <Text
                    className="text-white font-black text-[11px] uppercase tracking-wider ml-2 flex-1"
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.82}
                  >
                    {isPremium ? 'Start Smart Workout' : 'Unlock Smart AI'}
                  </Text>
                </View>
                {!isPremium ? (
                  <View className="bg-[#FF5722] px-2.5 py-1 rounded-lg shrink-0">
                    <Text className="text-white font-black text-[8px] uppercase tracking-widest">
                      Premium
                    </Text>
                  </View>
                ) : (
                  <ChevronRight color="white" size={18} />
                )}
              </TouchableOpacity>
            </View>
          </FadeInView>

          {/* EMPTY SESSION / QUICK LOG */}
          <FadeInView delay={150} trigger={refreshing} ready={!loading} className="px-6 mt-4">
            <TouchableOpacity activeOpacity={0.85}
              onPress={() =>
                navigation.navigate('WorkoutPlayer', {
                  mode: 'standard',
                  workoutName: 'Quick Workout',
                })
              }
              className="bg-white border border-gray-100 rounded-[30px] p-5 flex-row items-center shadow-sm"
            >
              <View className="bg-[#FF5722] w-12 h-12 rounded-2xl items-center justify-center mr-4 shadow-md shadow-orange-500/20">
                <Plus color="white" size={22} strokeWidth={3} />
              </View>
              <View className="flex-1 pr-2">
                <Text className="text-gray-900 text-base font-black tracking-tight">
                  Quick Workout
                </Text>
                <Text className="text-gray-400 font-bold text-[10px] uppercase tracking-wider mt-0.5">
                  Log sets & reps freely
                </Text>
              </View>
              <ChevronRight color="#D1D5DB" size={18} />
            </TouchableOpacity>
          </FadeInView>

          {/* ALL WORKOUT TEMPLATES (FREE + PREMIUM) */}
          {templates.length > 0 && (
            <FadeInView delay={180} trigger={refreshing} ready={!loading} className="mt-8">
              <View className="px-6 flex-row items-end justify-between mb-4">
                <View className="flex-1 pr-3">
                  <Text className="text-gray-400 font-black text-[9px] uppercase tracking-[4px] mb-1">
                    Ready-to-Run Splits
                  </Text>
                  <Text className="text-xl font-black text-gray-900 tracking-tight" numberOfLines={1}>
                    Workout Templates
                  </Text>
                </View>
                <View className="bg-gray-100 px-3 py-1 rounded-xl shrink-0">
                  <Text className="text-gray-500 font-black text-[9px] uppercase tracking-widest">
                    {templates.length} Routines
                  </Text>
                </View>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                className="px-6"
                contentContainerStyle={{ paddingRight: 40 }}
              >
                {templates.map((tpl) => {
                  const isRecommended = smartRoutine.recommendedTemplate?.id === tpl.id;
                  const isCustomMine = Boolean(currentUserId && tpl.created_by === currentUserId);
                  const exCount = tpl.workout_exercises?.length || 0;
                  const tags = getTemplateMuscleTags(tpl);

                  return (
                    <TouchableOpacity
                      activeOpacity={0.85}
                      key={tpl.id}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                        navigation.navigate('WorkoutPlayer', {
                          templateId: tpl.id,
                          workoutName: tpl.name || 'Template Session',
                          mode: 'standard',
                        });
                      }}
                      className={`w-72 mr-4 bg-white rounded-[30px] p-5 border shadow-sm justify-between ${
                        isRecommended
                          ? 'border-orange-500/40'
                          : isCustomMine
                            ? 'border-gray-900/20'
                            : 'border-gray-100'
                      }`}
                    >
                      <View>
                        <View className="flex-row items-center justify-between mb-3.5">
                          <View className="bg-orange-500/10 p-2.5 rounded-xl">
                            <Dumbbell color="#FF5722" size={18} />
                          </View>
                          <View className="flex-row items-center">
                            {isRecommended ? (
                              <View className="bg-[#FF5722] px-2.5 py-1 rounded-lg">
                                <Text className="text-white font-black text-[8px] uppercase tracking-widest">
                                  Optimal Today
                                </Text>
                              </View>
                            ) : isCustomMine ? (
                              <View className="bg-gray-900 px-2.5 py-1 rounded-lg">
                                <Text className="text-white font-black text-[8px] uppercase tracking-widest">
                                  My Routine
                                </Text>
                              </View>
                            ) : (
                              <View className="bg-gray-100 px-2.5 py-1 rounded-lg">
                                <Text className="text-gray-500 font-black text-[8px] uppercase tracking-widest">
                                  {exCount > 0 ? `${exCount} Exercises` : 'Template'}
                                </Text>
                              </View>
                            )}
                            {isCustomMine && (
                              <TouchableOpacity
                                activeOpacity={0.85}
                                onPress={(e) => {
                                  e?.stopPropagation?.();
                                  handleDeleteCustomTemplate(tpl);
                                }}
                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                className="ml-2 bg-rose-50 p-1.5 rounded-lg border border-rose-100"
                              >
                                <Trash2 color="#EF4444" size={12} />
                              </TouchableOpacity>
                            )}
                          </View>
                        </View>

                        <Text className="text-gray-900 font-black text-base leading-tight tracking-tight mb-1.5" numberOfLines={2}>
                          {tpl.name}
                        </Text>
                        <Text className="text-gray-400 font-medium text-xs leading-4 mb-4" numberOfLines={2}>
                          {getTemplatePreviewText(tpl)}
                        </Text>
                      </View>

                      <View>
                        {tags.length > 0 && (
                          <View className="flex-row flex-wrap mb-3">
                            {tags.map((tag) => (
                              <View key={tag} className="bg-gray-50 border border-gray-100 px-2 py-0.5 rounded-md mr-1.5 mb-1">
                                <Text className="text-gray-500 font-bold text-[8px] uppercase tracking-wider">
                                  {tag}
                                </Text>
                              </View>
                            ))}
                          </View>
                        )}
                        <View className="pt-3 border-t border-gray-100 flex-row items-center justify-between">
                          <Text className="text-[#FF5722] font-black text-[10px] uppercase tracking-widest">
                            Start Logging
                          </Text>
                          <ChevronRight color="#FF5722" size={16} />
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </FadeInView>
          )}

          {!isPremium && (
            <FadeInView delay={220} trigger={refreshing} ready={!loading} className="px-6 mt-6">
              <AdBanner isPremium={isPremium} extraClass="my-0" />
            </FadeInView>
          )}

          {/* NUTRITION & HYDRATION SECTION */}
          <FadeInView delay={250} trigger={refreshing} ready={!loading} className="px-6 pt-9 pb-4">
            <Text className="text-gray-400 font-black text-[9px] uppercase tracking-[5px] mb-1">
              Adaptive Macros
            </Text>
            <Text className="text-2xl font-black text-gray-900 leading-none">Nutrition & Fuel</Text>
          </FadeInView>

          <FadeInView delay={300} trigger={refreshing} ready={!loading} className="px-6 mb-8">
            <View className="bg-[#111827] rounded-[40px] p-6 shadow-xl shadow-gray-900/30 border border-white/5 overflow-hidden">
              <View className="flex-row items-center justify-between mb-6">
                <View className="flex-1 pr-3">
                  <Text
                    className="text-[#FF5722] text-[11px] font-black uppercase tracking-[2px] mb-1"
                    numberOfLines={1}
                  >
                    {stats.goalLabel}
                  </Text>
                  <Text className="text-white text-2xl font-black tracking-tight" numberOfLines={1}>
                    Fuel & Energy
                  </Text>
                </View>
                <View className="bg-white/5 p-3 rounded-2xl border border-white/10 shrink-0">
                  <PieChart color="white" size={18} />
                </View>
              </View>

              {/* CALORIE HERO RING */}
              <View className="items-center mb-8">
                <View className="relative items-center justify-center mb-5">
                  <Svg
                    width={180}
                    height={180}
                    viewBox="0 0 180 180"
                    style={{ transform: [{ rotate: '-90deg' }] }}
                  >
                    <Circle
                      cx="90"
                      cy="90"
                      r="82"
                      stroke="rgba(255,255,255,0.06)"
                      strokeWidth="10"
                      fill="none"
                    />
                    <Circle
                      cx="90"
                      cy="90"
                      r="82"
                      stroke={stats.todayIntake >= stats.calorieGoal ? '#22C55E' : '#FF5722'}
                      strokeWidth="10"
                      fill="none"
                      strokeDasharray={`${2 * Math.PI * 82}`}
                      strokeDashoffset={`${
                        2 * Math.PI * 82 * (1 - Math.min(1, stats.todayIntake / safeCalorieGoal))
                      }`}
                      strokeLinecap="round"
                    />
                  </Svg>
                  <View className="absolute inset-0 items-center justify-center">
                    {stats.todayIntake >= stats.calorieGoal ? (
                      <View className="items-center">
                        <Sparkles color="#22C55E" size={30} fill="#22C55E" />
                        <Text className="text-white text-[10px] font-black uppercase tracking-[4px] mt-2">
                          Goal Hit
                        </Text>
                        <Text className="text-white/40 text-[10px] font-bold mt-1">
                          {stats.todayIntake} / {stats.calorieGoal}
                        </Text>
                      </View>
                    ) : (
                      <View className="items-center">
                        <Text className="text-white text-4xl font-black tracking-tighter">
                          {stats.todayIntake}
                        </Text>
                        <Text className="text-white/30 text-[10px] font-bold uppercase tracking-widest mt-1">
                          / {stats.calorieGoal} kcal
                        </Text>
                      </View>
                    )}
                  </View>
                </View>

                <View className="bg-white/10 px-6 py-2.5 rounded-full border border-white/20">
                  <Text className="text-white font-black text-xs uppercase tracking-wider text-center">
                    {stats.todayIntake >= stats.calorieGoal
                      ? 'TARGET ACHIEVED'
                      : `${Math.max(0, stats.calorieGoal - stats.todayIntake)} KCAL REMAINING`}
                  </Text>
                </View>
                {stats.stepCalories > 0 && (
                  <Text className="text-emerald-300 font-bold text-[11px] mt-2">
                    Includes +{stats.stepCalories} kcal from today's steps
                  </Text>
                )}
              </View>

              {/* COMPACT MACRO GRID */}
              <View className="flex-row items-center justify-between space-x-2 mb-5">
                {[
                  {
                    label: 'PROTEIN',
                    val: stats.protein,
                    goal: stats.macroGoals.protein,
                    color: 'bg-orange-500',
                  },
                  {
                    label: 'CARBS',
                    val: stats.carbs,
                    goal: stats.macroGoals.carbs,
                    color: 'bg-green-500',
                  },
                  {
                    label: 'FATS',
                    val: stats.fats,
                    goal: stats.macroGoals.fats,
                    color: 'bg-blue-500',
                  },
                ].map((m) => (
                  <View key={m.label} className="flex-1 bg-white/5 py-4 px-3 rounded-[24px] items-center">
                    <Text
                      numberOfLines={1}
                      className="text-white/40 text-[8px] font-black uppercase tracking-[2px] mb-1.5"
                    >
                      {m.label}
                    </Text>
                    <Text numberOfLines={1} className="text-white font-black text-base mb-2.5">
                      {m.val}g
                    </Text>
                    <View className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                      <View
                        style={{
                          width: `${Math.min(100, (m.val / Math.max(1, m.goal)) * 100)}%`,
                        }}
                        className={`h-full ${m.color} rounded-full`}
                      />
                    </View>
                    <Text
                      numberOfLines={1}
                      className="text-white/30 text-[8px] font-bold mt-1.5 uppercase"
                    >
                      Goal: {m.goal}g
                    </Text>
                  </View>
                ))}
              </View>

              {/* HYDRATION */}
              <View className="bg-blue-500/10 border border-blue-500/20 rounded-[32px] p-5 mb-5">
                <View className="flex-row items-center justify-between mb-3.5">
                  <View className="flex-row items-center">
                    <Droplet color="#3B82F6" size={20} fill="#3B82F6" />
                    <View className="ml-3.5">
                      <Text className="text-white font-black text-base tracking-tight">Hydration</Text>
                      <Text className="text-white/40 text-[9px] font-black uppercase tracking-widest mt-0.5">
                        {stats.waterIntake} / {stats.waterGoal} ml
                      </Text>
                    </View>
                  </View>
                  <Text className="text-white text-lg font-black">
                    {Math.round((stats.waterIntake / safeWaterGoal) * 100)}%
                  </Text>
                </View>

                <View className="h-2 w-full bg-blue-500/10 rounded-full mb-4 overflow-hidden">
                  <View
                    style={{
                      width: `${Math.min(100, (stats.waterIntake / safeWaterGoal) * 100)}%`,
                    }}
                    className="h-full bg-blue-500 rounded-full"
                  />
                </View>

                <View className="flex-row space-x-3">
                  {[250, 500].map((amt) => (
                    <TouchableOpacity activeOpacity={0.85}
                      key={amt}
                      onPress={() => handleAddWater(amt)}
                      className="flex-1 bg-blue-500/20 py-3.5 rounded-2xl items-center border border-blue-500/10"
                    >
                      <Text className="text-blue-400 font-black text-[10px] uppercase tracking-widest">
                        +{amt}ml
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <TouchableOpacity activeOpacity={0.85} 
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  setShowFoodModal(true);
                }}
                className="bg-[#FF5722] py-4 rounded-[24px] items-center flex-row justify-center shadow-lg shadow-orange-500/30"
              >
                <PlusCircle color="white" size={18} strokeWidth={2.5} />
                <Text className="text-white font-black uppercase tracking-[2px] ml-2.5 text-[11px]">
                  Log Food & Macros
                </Text>
              </TouchableOpacity>
            </View>
          </FadeInView>

          {!isPremium && (
            <FadeInView delay={350} trigger={refreshing} ready={!loading} className="px-6 mb-8">
              <AdBanner isPremium={isPremium} extraClass="my-0" />
            </FadeInView>
          )}

          {/* TODAY'S FUEL TIMELINE */}
          <FadeInView delay={400} trigger={refreshing} ready={!loading} className="px-6 mb-12">
            <View className="flex-row items-center justify-between mb-5">
              <View className="flex-1 pr-3">
                <Text className="text-gray-900 text-xl font-black tracking-tight" numberOfLines={1}>
                  Today's Meals
                </Text>
                <Text className="text-gray-400 text-[9px] font-black uppercase tracking-wider mt-0.5">
                  Daily Calories & Macros
                </Text>
              </View>
              <View className="bg-gray-100 px-3 py-1 rounded-xl shrink-0">
                <Text className="text-gray-500 font-black text-[9px] uppercase tracking-widest">
                  {meals.length} {meals.length === 1 ? 'ENTRY' : 'ENTRIES'}
                </Text>
              </View>
            </View>

            {meals.length === 0 ? (
              <View className="bg-white border border-dashed border-gray-200 rounded-[32px] p-10 items-center justify-center">
                <View className="bg-gray-50 p-4 rounded-2xl mb-4">
                  <Utensils color="#CBD5E1" size={24} />
                </View>
                <Text className="text-gray-400 font-bold text-center text-xs tracking-tight">
                  No meals logged today. Tap Log Food & Macros to search {FOOD_DATABASE_COUNT}+ foods.
                </Text>
              </View>
            ) : (
              <View className="space-y-3">
                {meals.map((meal) => (
                  <View
                    key={meal.id}
                    className="bg-white border border-gray-100 rounded-[28px] p-4 flex-row items-center shadow-sm"
                  >
                    <View className="bg-orange-50 p-3 rounded-xl mr-3.5 shrink-0">{getMealIcon(meal.type)}</View>
                    <View className="flex-1 pr-2">
                      <Text className="text-gray-900 font-black text-[14px] leading-tight tracking-tight" numberOfLines={2}>
                        {meal.name}
                      </Text>
                      <Text className="text-gray-400 font-bold text-[9px] uppercase tracking-wider mt-0.5">
                        {meal.type} • {meal.time}
                      </Text>
                      <View className="flex-row flex-wrap items-center mt-1.5">
                        <View className="bg-orange-50 px-2 py-0.5 rounded-md mr-1.5 mb-1">
                          <Text className="text-orange-600 font-black text-[9px]">
                            P {Math.round((Number(meal.protein) || 0) * 10) / 10}g
                          </Text>
                        </View>
                        <View className="bg-emerald-50 px-2 py-0.5 rounded-md mr-1.5 mb-1">
                          <Text className="text-emerald-600 font-black text-[9px]">
                            C {Math.round((Number(meal.carbs) || 0) * 10) / 10}g
                          </Text>
                        </View>
                        <View className="bg-blue-50 px-2 py-0.5 rounded-md mb-1">
                          <Text className="text-blue-600 font-black text-[9px]">
                            F {Math.round((Number(meal.fats) || 0) * 10) / 10}g
                          </Text>
                        </View>
                      </View>
                    </View>

                    <View className="items-end bg-gray-50 px-3 py-2 rounded-xl shrink-0">
                      <Text className="text-gray-900 font-black text-sm">+{meal.calories}</Text>
                      <Text className="text-gray-400 font-bold text-[7px] uppercase tracking-widest">
                        KCAL
                      </Text>
                    </View>

                    <TouchableOpacity activeOpacity={0.85}
                      onPress={() => handleDeleteMeal(meal)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      className="ml-2.5 bg-rose-50 p-2.5 rounded-xl border border-rose-100"
                    >
                      <Trash2 color="#EF4444" size={15} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </FadeInView>
          <View className="h-4" />
        </ScrollView>
      )}

      {/* SHARED SOUNDTRACK MODAL */}
      <SoundtrackModal visible={showMusicModal} onClose={() => setShowMusicModal(false)} />

      {/* SHARED FOOD & SMART CALORIE LOG MODAL */}
      <FoodLogModal
        visible={showFoodModal}
        onClose={() => setShowFoodModal(false)}
        onLogMeal={insertMealRecord}
      />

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
