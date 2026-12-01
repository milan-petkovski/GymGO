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
  Linking,
  RefreshControl,
  TextInput,
  Modal,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  initialize,
  readRecords,
  getSdkStatus,
  SdkAvailabilityStatus,
} from '../services/healthConnectSafe';
import { supabase, getAuthenticatedUser } from '../supabaseClient';
import {
  Flame,
  Zap,
  TrendingUp,
  Crown,
  ChevronRight,
  Dumbbell,
  Users,
  Headset,
  X,
  Sparkles,
  CheckCircle2,
  Calendar,
  Award,
  HelpCircle,
  ChevronDown,
  Plus,
  Star,
  Activity,
  Footprints,
  Music,
  Play,
  Droplet,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useFocusEffect } from '@react-navigation/native';
import { startOfDay, format } from 'date-fns';
import AdBanner from '../components/AdBanner';
import FadeInView from '../components/FadeInView';
import SoundtrackModal from '../components/SoundtrackModal';
import { calculateNutritionTargets, calculateStreak } from '../services/smartEngine';
import { triggerTabLoadHaptic, triggerRefreshHaptic } from '../utils/haptics';
import { loadActiveWorkoutDraft, clearActiveWorkoutDraft } from '../services/activeWorkoutStorage';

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
}) {
  const target = parseInt(value, 10) || 0;
  const [count, setCount] = useState(target);
  const prevValue = useRef(target);
  const renderedRef = useRef(target);

  useEffect(() => {
    const start = prevValue.current;
    const end = parseInt(value, 10) || 0;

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
        const currentCount = Math.round(start + eased * (end - start));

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
  }, [value, duration, delay]);

  return (
    <>
      {count.toLocaleString()}
      {suffix}
    </>
  );
});

const SectionHeader = React.memo(function SectionHeader({ label, title, onPress }) {
  return (
    <View className="flex-row justify-between items-end mb-6 px-6">
      <View>
        <Text className="text-gray-400 font-black text-[9px] uppercase tracking-[5px] mb-1.5">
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
  const [userName, setUserName] = useState('');
  const [stats, setStats] = useState({
    todayCalories: 0,
    calorieGoal: 2000,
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
  const [manualCalories, setManualCalories] = useState('');
  const [showCalorieModal, setShowCalorieModal] = useState(false);
  const [showWaterModal, setShowWaterModal] = useState(false);
  const isFocusedRef = useRef(false);
  const hasLoadedOnceRef = useRef(false);
  const lastFetchAtRef = useRef(0);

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
    if (Platform.OS !== 'android') return null;
    try {
      const sdkStatus = await getSdkStatus();
      if (
        sdkStatus !== SdkAvailabilityStatus.SDK_AVAILABLE &&
        sdkStatus !== SdkAvailabilityStatus.SDK_INSTALLED
      ) {
        return null;
      }

      const isInit = await initialize();
      if (!isInit) return null;

      const now = new Date();
      const startTime = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
      const endTime = now.toISOString();

      const stepsResult = await readRecords('Steps', {
        timeRangeFilter: {
          operator: 'between',
          startTime,
          endTime,
        },
      });

      const records = Array.isArray(stepsResult) ? stepsResult : stepsResult?.records || [];
      const totalSteps = records.reduce((acc, cur) => acc + (cur.count || 0), 0);
      return { totalSteps, connected: true };
    } catch {
      return { totalSteps: 0, connected: false };
    }
  };

  const fetchUserData = useCallback(async () => {
    try {
      if (!hasLoadedOnceRef.current) {
        setLoading(true);
      }
      const user = await getAuthenticatedUser();
      if (!user) return;

      const todayStart = startOfDay(new Date());
      const localStart = todayStart.toISOString();

      const sum = (arr, key) => (arr || []).reduce((acc, curr) => acc + (Number(curr[key]) || 0), 0);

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
          .select('*, profiles:user_id(first_name, last_name, avatar_url, is_verified)')
          .eq('is_active', true)
          .limit(5),
        supabase
          .from('workout_sessions')
          .select(
            '*, workouts(name), workout_session_exercises(id, exercises(name), exercise_sets(weight_kg, reps_completed))'
          )
          .eq('user_id', user.id)
          .order('started_at', { ascending: false })
          .limit(3),
        supabase.from('faqs').select('*').eq('is_active', true).order('order_index', { ascending: true }),
        supabase.from('nutrition_logs').select('calories').eq('user_id', user.id).gte('logged_at', localStart),
        supabase.from('hydration_logs').select('amount_ml').eq('user_id', user.id).gte('logged_at', localStart),
        supabase.from('user_purchases').select('program_id').eq('user_id', user.id),
        supabase
          .from('training_programs')
          .select('*, trainer_profiles(profiles(first_name, last_name))')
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
      const trainersData = unwrap(5);
      const history = unwrap(6);
      const faqsData = unwrap(7);
      const nutrition = unwrap(8);
      const hydration = unwrap(9);
      const purchases = unwrap(10);
      const allProgramsData = unwrap(11);
      const healthResult = unwrap(12);

      const allSessions = allSessionsData || [];
      const todaySessions = allSessions.filter(
        (s) => s.started_at && new Date(s.started_at).getTime() >= todayStart.getTime()
      );

      const latestWeight = measurements?.[0]?.weight_kg || profile?.weight_kg || 80;
      const profileWithLatestWeight = { ...(profile || {}), weight_kg: latestWeight };
      const goalType = activeGoals?.[0]?.type || profile?.goal || 'muscle_gain';
      const nutritionTargets = calculateNutritionTargets(
        profileWithLatestWeight,
        goalType,
        measurements || []
      );

      const purchasedSet = new Set((purchases || []).map((p) => p.program_id).filter(Boolean));
      const accessiblePrograms = (allProgramsData || [])
        .filter((p) => !p.is_premium || Number(p.price) === 0 || purchasedSet.has(p.id))
        .slice(0, 2);

      setActivePrograms(accessiblePrograms);

      let liveSteps = profile?.daily_steps || 0;
      if (profile?.google_fit_connected && healthResult?.connected) {
        liveSteps = healthResult.totalSteps;
      }

      setStats({
        todayCalories: sum(todaySessions, 'calories_burned'),
        todayIntake: sum(nutrition, 'calories'),
        waterIntake: sum(hydration, 'amount_ml'),
        waterGoal: nutritionTargets.waterGoalMl,
        calorieGoal: nutritionTargets.calorieGoal,
        goalLabel: nutritionTargets.goalLabel,
        adaptiveAdjustment: nutritionTargets.adaptiveAdjustment,
        todaySteps: liveSteps,
        sessionCount: allSessions.length,
        weight: latestWeight,
        latestAchievement: achievements?.[0]?.achievements || null,
        healthConnected: Boolean(profile?.google_fit_connected),
        streak: calculateStreak(allSessions),
      });

      if (profile) {
        setUserName(profile.first_name || '');
        setIsPremium(Boolean(profile.is_premium));
      }

      setTrainers(
        (trainersData || []).map((t) => ({
          id: t.id,
          name: t.profiles ? `${t.profiles.first_name || ''} ${t.profiles.last_name || ''}`.trim() || 'Trainer' : 'Trainer',
          specialty: t.specializations?.[0] || 'Expert Coach',
          image:
            t.profiles?.avatar_url ||
            'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=400&q=80',
          rating: t.rating_avg || 5.0,
          is_verified: Boolean(t.profiles?.is_verified),
        }))
      );

      setRecentActivity(history || []);
      setFaqs(faqsData || []);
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

  const handleAddCalories = async (amount) => {
    const calories = parseInt(amount, 10);
    if (isNaN(calories) || calories <= 0) return;

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setStats((prev) => ({ ...prev, todayIntake: prev.todayIntake + calories }));

    try {
      const user = await getAuthenticatedUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase.from('nutrition_logs').insert({
        user_id: user.id,
        name: 'Quick Log',
        type: 'Snack',
        calories,
        protein: 0,
        carbs: 0,
        fats: 0,
      });

      if (error) throw error;
    } catch (e) {
      setStats((prev) => ({ ...prev, todayIntake: Math.max(0, prev.todayIntake - calories) }));
      console.error(e);
    }
  };

  const handleAddWater = async (amount) => {
    const ml = Number(amount) || 0;
    if (ml <= 0) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setStats((prev) => ({ ...prev, waterIntake: prev.waterIntake + ml }));

    try {
      const user = await getAuthenticatedUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase.from('hydration_logs').insert({
        user_id: user.id,
        amount_ml: ml,
      });

      if (error) throw error;
    } catch (e) {
      setStats((prev) => ({ ...prev, waterIntake: Math.max(0, prev.waterIntake - ml) }));
      console.error(e);
    }
  };

  useFocusEffect(
    useCallback(() => {
      isFocusedRef.current = true;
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
    <SafeAreaView className="flex-1 bg-[#FBFBFB]" edges={['top']}>
      {/* HEADER */}
      <View className="px-6 py-4 flex-row items-center justify-between z-[100]">
        <Image source={require('../assets/4.png')} style={{ width: 130, height: 35, resizeMode: 'contain' }} />
        <View className="flex-row items-center space-x-2">
          <TouchableOpacity activeOpacity={0.85} 
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              setShowMusicModal(true);
            }}
            className="p-2.5 rounded-xl border bg-gray-50 border-gray-100"
          >
            <Music color="#111" size={20} />
          </TouchableOpacity>
          <TouchableOpacity activeOpacity={0.85}
            onPress={() => navigation.navigate('WorkoutPlayer', { mode: 'standard', workoutName: 'New Workout' })}
            className="p-2.5 rounded-xl bg-gray-50 border border-gray-100"
          >
            <Plus color="#111" size={20} />
          </TouchableOpacity>
          <TouchableOpacity activeOpacity={0.85} 
            onPress={() =>
              isPremium
                ? Linking.openURL('https://gymgo.milanwebportal.com/support.html')
                : navigation.navigate('Premium')
            }
            className={`p-2.5 rounded-xl border ${
              isPremium ? 'bg-blue-50 border-blue-100' : 'bg-orange-50 border-orange-100'
            }`}
          >
            {isPremium ? <Headset color="#3B82F6" size={20} /> : <Crown color="#FF5722" size={20} />}
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center z-50">
          <View className="items-center justify-center">
            <ActivityIndicator color="#FF5722" size="large" />
            <Text className="text-gray-400 font-bold mt-4 uppercase text-[10px] tracking-[3px]">
              LOADING DASHBOARD...
            </Text>
          </View>
          {!isPremium && (
            <View className="absolute bottom-10 w-full px-6">
              <AdBanner isPremium={isPremium} />
            </View>
          )}
        </View>
      ) : (
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 0 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                if (refreshing) return;
                triggerRefreshHaptic();
                setRefreshing(true);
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
          <FadeInView delay={100} trigger={refreshing} ready={!loading} className="px-6 mb-8 flex-row space-x-3">
            <TouchableOpacity activeOpacity={0.85}
              onPress={() => navigation.navigate('WorkoutPlayer', { mode: 'standard', workoutName: 'New Session' })}
              className="flex-1 bg-[#FF5722] py-5 px-3 rounded-[28px] flex-row items-center justify-center shadow-xl shadow-orange-500/30"
            >
              <Play color="white" size={16} fill="white" />
              <Text className="text-white font-black text-[11px] uppercase tracking-wider ml-2" numberOfLines={1}>
                Start Workout
              </Text>
            </TouchableOpacity>
            <TouchableOpacity activeOpacity={0.85} 
              onPress={() => navigation.navigate('Trainers')}
              className="flex-1 bg-white border border-gray-100 py-5 px-3 rounded-[28px] flex-row items-center justify-center shadow-sm shadow-gray-200"
            >
              <Users color="#111" size={16} />
              <Text className="text-gray-900 font-black text-[11px] uppercase tracking-wider ml-2" numberOfLines={1}>
                Find Trainer
              </Text>
            </TouchableOpacity>
          </FadeInView>

          {/* ACTIVITY HERO: Adaptive TDEE Calorie Goal & Quick Actions */}
          <FadeInView delay={150} trigger={refreshing} ready={!loading} className="px-6 mb-8">
            <Animated.View
              style={{ transform: [{ scale: celebrationAnim }] }}
              className="bg-[#1A1C1E] rounded-[36px] p-8 shadow-2xl shadow-black/20 relative overflow-hidden"
            >
              {stats.todayIntake >= stats.calorieGoal && (
                <View className="absolute -top-10 -right-10 opacity-20">
                  <Sparkles color="#FF5722" size={150} />
                </View>
              )}
              <View
                style={{ backgroundColor: 'rgba(255, 87, 34, 0.08)' }}
                className="absolute -top-20 -right-20 w-64 h-64 rounded-full"
              />

              <View className="flex-row items-center justify-between mb-6">
                <View className="flex-row items-center flex-1 pr-3">
                  <View className="bg-[#FF5722] w-10 h-10 rounded-[18px] items-center justify-center shadow-xl shadow-orange-500/30 mr-3">
                    <Flame color="white" size={20} />
                  </View>
                  <View className="flex-1 pr-2">
                    <Text className="text-white font-black text-[12px] uppercase tracking-[3px]">ENERGY</Text>
                    <Text
                      className="text-[#FF5722] font-black text-[9px] uppercase tracking-wider mt-0.5"
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.75}
                    >
                      {stats.goalLabel}
                    </Text>
                  </View>
                </View>
                <View className="flex-row items-center space-x-3">
                  <TouchableOpacity activeOpacity={0.85}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                      setShowWaterModal(true);
                    }}
                    className="bg-blue-500/10 p-2.5 rounded-xl border border-blue-500/20"
                  >
                    <Droplet color="#3B82F6" size={18} fill="#3B82F6" />
                  </TouchableOpacity>
                  <TouchableOpacity activeOpacity={0.85} 
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                      setShowCalorieModal(true);
                    }}
                    className="bg-[#FF5722]/10 p-2.5 rounded-xl border border-[#FF5722]/20"
                  >
                    <Plus color="#FF5722" size={18} strokeWidth={3} />
                  </TouchableOpacity>
                </View>
              </View>

              <View className="flex-row items-end mb-5">
                <Text className="text-white text-5xl font-black tracking-tighter">
                  <AnimatedCounter value={stats.todayIntake} delay={400} />
                </Text>
                <Text className="text-white/25 text-lg font-bold ml-3 mb-1 tracking-widest uppercase">
                  / {stats.calorieGoal} kcal
                </Text>
              </View>

              <View
                className="h-[3px] bg-white/5 rounded-full overflow-hidden"
                onLayout={(e) => {
                  const w = e.nativeEvent.layout.width;
                  if (w > 0 && w !== calorieBarWidth) setCalorieBarWidth(w);
                }}
              >
                <Animated.View
                  className="h-full w-full bg-orange-500 rounded-full"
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

              <View className="mt-4 flex-row items-center justify-between">
                <View className="flex-row items-center flex-1 pr-2">
                  <View
                    className={`w-2 h-2 rounded-full mr-2 shrink-0 ${
                      calorieProgress >= 100 ? 'bg-green-500' : 'bg-orange-500/50'
                    }`}
                  />
                  <Text className="text-white/40 font-bold text-[10px] uppercase tracking-wider flex-1" numberOfLines={1}>
                    {calorieProgress >= 100
                      ? 'Goal Reached!'
                      : `${Math.max(0, Math.round(stats.calorieGoal - stats.todayIntake))} kcal left`}
                    {stats.todayCalories > 0 ? ` • ${stats.todayCalories} burned` : ''}
                  </Text>
                </View>

                <View className="flex-row items-center shrink-0">
                  <Droplet color="#3B82F6" size={10} fill="#3B82F6" />
                  <Text className="text-blue-400 font-black text-[10px] ml-1.5 uppercase tracking-wider" numberOfLines={1}>
                    <AnimatedCounter value={stats.waterIntake} delay={600} /> / {stats.waterGoal}ml
                  </Text>
                </View>
              </View>
            </Animated.View>
          </FadeInView>

          {/* MULTIPLE STATS */}
          <FadeInView delay={250} trigger={refreshing} ready={!loading} className="px-6 mb-8">
            <View className="bg-white rounded-[32px] px-2 py-5 flex-row items-center justify-between border border-gray-100 shadow-sm shadow-gray-200/50">
              <View className="items-center flex-1">
                <View className="flex-row items-center mb-1.5">
                  <Flame color="#FF5722" size={12} fill="#FF5722" />
                  <Text className="text-gray-400 text-[9px] font-black uppercase ml-1.5 tracking-[2px]">
                    Streak
                  </Text>
                </View>
                <View className="flex-row items-baseline">
                  <Text className="text-2xl font-black text-gray-900">
                    <AnimatedCounter value={stats.streak} delay={700} />
                  </Text>
                  <Text className="text-[10px] text-gray-300 font-bold ml-1 uppercase">Days</Text>
                </View>
              </View>

              <View className="w-[1px] h-10 bg-gray-100" />

              <View className="items-center flex-1">
                <View className="flex-row items-center mb-1.5">
                  <TrendingUp color="#3B82F6" size={12} />
                  <Text className="text-gray-400 text-[9px] font-black uppercase ml-1.5 tracking-[2px]">
                    Weight
                  </Text>
                </View>
                <View className="flex-row items-baseline">
                  <Text className="text-2xl font-black text-gray-900">
                    <AnimatedCounter value={stats.weight} delay={800} />
                  </Text>
                  <Text className="text-[10px] text-gray-300 font-bold ml-1 uppercase">kg</Text>
                </View>
              </View>

              <View className="w-[1px] h-10 bg-gray-100" />

              <View className="items-center flex-1">
                <View className="flex-row items-center mb-1.5">
                  <Zap color="#EAB308" size={12} fill="#EAB308" />
                  <Text className="text-gray-400 text-[9px] font-black uppercase ml-1.5 tracking-[2px]">
                    Sessions
                  </Text>
                </View>
                <View className="flex-row items-baseline">
                  <Text className="text-2xl font-black text-gray-900">
                    <AnimatedCounter value={stats.sessionCount} delay={900} />
                  </Text>
                  <Text className="text-[10px] text-gray-300 font-bold ml-1 uppercase">Total</Text>
                </View>
              </View>
            </View>
          </FadeInView>

          {/* STEPS */}
          {stats.healthConnected && (
            <FadeInView delay={300} trigger={refreshing} ready={!loading} className="px-6 mb-8">
              <View className="bg-white border border-gray-100 rounded-[28px] p-6 flex-row items-center justify-between shadow-lg shadow-gray-200/10">
                <View className="flex-row items-center">
                  <View className="bg-green-50 p-3.5 rounded-xl mr-4">
                    <Footprints color="#10B981" size={22} />
                  </View>
                  <View>
                    <Text className="text-gray-900 text-2xl font-black tracking-tighter">
                      <AnimatedCounter value={stats.todaySteps} delay={1000} />
                    </Text>
                    <Text className="text-gray-400 font-black text-[8px] uppercase tracking-[3px] mt-0.5">
                      Steps Today
                    </Text>
                  </View>
                </View>
                <Activity color="#10B981" size={24} />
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
                <Text className="text-orange-400 font-black text-[7px] uppercase tracking-[2px]">TOP BADGE</Text>
              </View>
            </FadeInView>
          )}

          {/* ACTIVE PROGRAMS */}
          {activePrograms.length > 0 && (
            <FadeInView delay={400} trigger={refreshing} ready={!loading} className="mb-8">
              <SectionHeader
                label="Your Journey"
                title="Active Programs"
                onPress={() => navigation.navigate('Workouts')}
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
                      <Text className="text-white font-black text-[9px] ml-1.5">5.0</Text>
                    </View>
                    <View className="ml-2.5 bg-blue-500 p-1 rounded-full border border-white/20">
                      <CheckCircle2 color="white" size={8} />
                    </View>
                  </View>
                  <Text className="text-white font-black text-xl tracking-tight mb-0.5" numberOfLines={1}>
                    GymGo Team
                  </Text>
                  <Text className="text-white/70 font-bold text-[9px] uppercase tracking-[2px]" numberOfLines={1}>
                    All Video Courses & Plans
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity activeOpacity={0.85}
                className="w-64 h-64 rounded-[40px] bg-[#1A1C1E] p-7 justify-between border border-white/10 shadow-2xl shadow-black/15"
                onPress={() =>
                  Linking.openURL(
                    `mailto:${COACH_EMAIL}?subject=GymGo%20Trainer%20Application`
                  )
                }
              >
                <View className="bg-[#FF5722]/15 self-start px-3 py-1.5 rounded-xl border border-[#FF5722]/30">
                  <Text className="text-[#FF5722] font-black text-[9px] uppercase tracking-widest">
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
                        {format(new Date(session.started_at), 'MMM d • HH:mm')}
                        {session.completed_at ? ` - ${format(new Date(session.completed_at), 'HH:mm')}` : ''}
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
              <Text className="text-gray-400 font-black text-[9px] uppercase tracking-[5px] mb-1">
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
                      <Text className="text-white font-black text-[9px] uppercase tracking-widest">
                        7 Days Free Trial
                      </Text>
                    </View>
                    <Text className="text-white font-black text-2xl tracking-tighter leading-[28px]">
                      Unlock Premium
                    </Text>
                    <Text className="text-white/70 font-bold text-[9px] mt-2 uppercase tracking-wider">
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

      {/* QUICK CALORIE LOG MODAL */}
      <Modal
        visible={showCalorieModal}
        animationType="fade"
        transparent
        onRequestClose={() => setShowCalorieModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          className="flex-1 bg-black/60 justify-center px-6"
        >
          <View className="bg-white rounded-[40px] p-8 shadow-2xl">
            <View className="flex-row items-center justify-between mb-8">
              <View>
                <Text className="text-gray-900 text-2xl font-black tracking-tight">Add Fuel</Text>
                <Text className="text-gray-400 text-[10px] font-black uppercase tracking-widest mt-1">
                  Manual Calorie Entry
                </Text>
              </View>
              <TouchableOpacity activeOpacity={0.85} 
                onPress={() => setShowCalorieModal(false)}
                className="bg-gray-100 p-2.5 rounded-full"
              >
                <X color="#111" size={20} />
              </TouchableOpacity>
            </View>

            <View className="flex-row space-x-3 mb-8">
              <TextInput
                className="flex-1 bg-gray-50 border border-gray-100 rounded-[24px] px-6 py-5 text-gray-900 font-bold text-lg"
                placeholder="0 kcal"
                placeholderTextColor="#CBD5E0"
                keyboardType="numeric"
                autoFocus
                value={manualCalories}
                onChangeText={setManualCalories}
              />
            </View>

            <TouchableOpacity activeOpacity={0.85}
              onPress={() => {
                handleAddCalories(manualCalories);
                setManualCalories('');
                setShowCalorieModal(false);
              }}
              className={`py-5 rounded-[28px] items-center ${
                manualCalories ? 'bg-orange-500 shadow-xl shadow-orange-500/30' : 'bg-gray-200'
              }`}
              disabled={!manualCalories}
            >
              <Text className="text-white font-black uppercase tracking-widest">Save Log</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* QUICK HYDRATION MODAL */}
      <Modal
        visible={showWaterModal}
        animationType="fade"
        transparent
        onRequestClose={() => setShowWaterModal(false)}
      >
        <View className="flex-1 bg-black/60 justify-center px-6">
          <View className="bg-white rounded-[40px] p-8 shadow-2xl">
            <View className="flex-row items-center justify-between mb-8">
              <View>
                <Text className="text-gray-900 text-2xl font-black tracking-tight">Hydration</Text>
                <Text className="text-gray-400 text-[10px] font-black uppercase tracking-widest mt-1">
                  Quick Water Intake
                </Text>
              </View>
              <TouchableOpacity activeOpacity={0.85} 
                onPress={() => setShowWaterModal(false)}
                className="bg-gray-100 p-2.5 rounded-full"
              >
                <X color="#111" size={20} />
              </TouchableOpacity>
            </View>

            <View className="flex-row space-x-3 mb-8">
              {[250, 500].map((amt) => (
                <TouchableOpacity activeOpacity={0.85}
                  key={amt}
                  onPress={() => {
                    handleAddWater(amt);
                    setShowWaterModal(false);
                  }}
                  className="flex-1 bg-blue-50/50 py-6 rounded-[28px] items-center border border-blue-100"
                >
                  <Droplet color="#3B82F6" size={24} fill="#3B82F6" className="mb-2" />
                  <Text className="text-blue-500 font-black text-xs uppercase">+{amt}ml</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View className="items-center">
              <Text className="text-gray-300 font-bold text-[9px] uppercase tracking-widest">
                Goal: {stats.waterGoal}ml / Day
              </Text>
            </View>
          </View>
        </View>
      </Modal>

      {/* SHARED SOUNDTRACK MODAL */}
      <SoundtrackModal visible={showMusicModal} onClose={() => setShowMusicModal(false)} />
    </SafeAreaView>
  );
}
