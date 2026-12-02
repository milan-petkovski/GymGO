import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  Animated,
  ActivityIndicator,
  Modal,
  Linking,
  TextInput,
  RefreshControl,
  Easing,
  Platform,
  KeyboardAvoidingView,
  useWindowDimensions,
  Switch,
  LayoutAnimation,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { triggerTabLoadHaptic, triggerRefreshHaptic } from '../utils/haptics';
import { safeOpenUrl } from '../utils/linking';
import { LineChart, BarChart } from 'react-native-chart-kit';
import {
  Crown,
  Activity,
  Heart,
  LogOut,
  TrendingUp,
  CheckCircle2,
  X,
  Flame,
  ChevronRight,
  Scale,
  MoveVertical,
  Edit3,
  Save,
  AlertCircle,
  User,
  Users,
  Play,
  Music,
  ShieldAlert,
  Trash2,
  Camera,
  Plus,
  BarChart3,
  Award,
  Lock,
  Bell,
  Clock,
  RefreshCw,
  Settings,
  ChevronDown,
} from 'lucide-react-native';
import {
  aggregateRecord,
  getGrantedPermissions,
  getSdkStatus,
  initialize,
  openHealthConnectSettings,
  requestPermission,
  SdkAvailabilityStatus,
} from '../services/healthConnectSafe';
import { supabase, getAuthenticatedUser } from '../supabaseClient';
import AdBanner from '../components/AdBanner';
import FadeInView from '../components/FadeInView';
import SoundtrackModal from '../components/SoundtrackModal';
import {
  computePerformanceAnalytics,
  calculateMuscleRecovery,
  calculateStreak,
} from '../services/smartEngine';
import {
  DEFAULT_SMART_NOTIFICATION_PREFS,
  loadSmartNotificationPrefs,
  saveSmartNotificationPrefs,
  syncSmartNotifications,
  sendTestSmartNotification,
  inferPreferredWorkoutHour,
  cancelAllSmartNotifications,
} from '../services/smartNotifications';
import { fetchPublicProfileCards } from '../services/publicProfilesService';
import { resetBillingSession } from '../services/billingService';
import { purgeAllUserLocalData } from '../services/secureStorage';
import { useOnboardingStore } from '../store/useOnboardingStore';
import {
  readOfflineCache,
  writeOfflineCache,
  writeEntitlementCache,
} from '../services/offlineCache';
import {
  enqueueOfflineAction,
  getPendingOverlay,
  flushOfflineQueue,
} from '../services/offlineQueue';
import {
  isNetworkError,
  onOfflineSyncComplete,
  useNetworkStore,
} from '../services/networkService';

const REMINDER_SLOTS = [
  { id: 'auto', label: 'Auto', hour: null, minute: 30 },
  { id: 'morning', label: '08:30', hour: 8, minute: 30 },
  { id: 'midday', label: '13:00', hour: 13, minute: 0 },
  { id: 'evening', label: '18:00', hour: 18, minute: 0 },
];

const RECOVERY_MUSCLE_LIST = [
  { key: 'chest', label: 'Chest' },
  { key: 'back', label: 'Back' },
  { key: 'shoulders', label: 'Shoulders' },
  { key: 'quads', label: 'Quads' },
  { key: 'hamstrings', label: 'Hamstrings' },
  { key: 'glutes', label: 'Glutes' },
  { key: 'biceps', label: 'Biceps' },
  { key: 'triceps', label: 'Triceps' },
  { key: 'core', label: 'Core' },
  { key: 'calves', label: 'Calves' },
];

/**
 * Pure JavaScript RFC 4648 Base64 decoder returning Uint8Array without Node Buffer,
 * ensuring 100% compatibility with React Native Hermes.
 */
function decodeBase64ToUint8Array(base64String) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const lookup = new Uint8Array(256);
  for (let i = 0; i < chars.length; i += 1) {
    lookup[chars.charCodeAt(i)] = i;
  }

  const sanitized = String(base64String || '')
    .replace(/^data:[^;]+;base64,/, '')
    .replace(/[^A-Za-z0-9+/=]/g, '');

  let bufferLength = Math.floor((sanitized.length * 3) / 4);
  if (sanitized.endsWith('==')) {
    bufferLength -= 2;
  } else if (sanitized.endsWith('=')) {
    bufferLength -= 1;
  }

  const bytes = new Uint8Array(Math.max(0, bufferLength));
  let p = 0;

  for (let i = 0; i < sanitized.length; i += 4) {
    const encoded1 = lookup[sanitized.charCodeAt(i)];
    const encoded2 = lookup[sanitized.charCodeAt(i + 1)];
    const ch3 = sanitized.charCodeAt(i + 2);
    const ch4 = sanitized.charCodeAt(i + 3);
    const encoded3 = ch3 === 61 ? 0 : lookup[ch3];
    const encoded4 = ch4 === 61 ? 0 : lookup[ch4];

    if (p < bytes.length) {
      bytes[p] = (encoded1 << 2) | (encoded2 >> 4);
      p += 1;
    }
    if (ch3 !== 61 && p < bytes.length) {
      bytes[p] = ((encoded2 & 15) << 4) | (encoded3 >> 2);
      p += 1;
    }
    if (ch4 !== 61 && p < bytes.length) {
      bytes[p] = ((encoded3 & 3) << 6) | (encoded4 & 63);
      p += 1;
    }
  }

  return bytes;
}

function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getRecoveryMeta(pct) {
  if (pct >= 80) {
    return {
      status: 'Ready',
      barColor: '#10B981',
      badgeBg: '#ECFDF5',
      badgeText: '#059669',
    };
  }
  if (pct >= 65) {
    return {
      status: 'Recovering',
      barColor: '#F59E0B',
      badgeBg: '#FFFBEB',
      badgeText: '#D97706',
    };
  }
  return {
    status: 'Fatigued',
    barColor: '#F43F5E',
    badgeBg: '#FFF1F2',
    badgeText: '#E11D48',
  };
}

export default function ProfileScreen({ navigation }) {
  const { width: windowWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef(null);
  const hasLoadedOnce = useRef(false);
  const isFocusedRef = useRef(false);
  const lastFetchAtRef = useRef(0);

  const [profile, setProfile] = useState(null);
  const [isPremium, setIsPremium] = useState(false);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    setAvatarLoadFailed(false);
  }, [profile?.avatar_url, editData.avatar_url]);

  const [showMusicModal, setShowMusicModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showSignOutModal, setShowSignOutModal] = useState(false);
  const [showAnalyticsModal, setShowAnalyticsModal] = useState(false);
  const [showWeightModal, setShowWeightModal] = useState(false);
  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false);

  const [weightInput, setWeightInput] = useState('');
  const [weightNotes, setWeightNotes] = useState('');
  const [savingWeight, setSavingWeight] = useState(false);

  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  const [stats, setStats] = useState({ workouts: 0, totalWeight: 0, streak: 0 });
  const [analytics, setAnalytics] = useState(() =>
    computePerformanceAnalytics({ sessions: [], measurements: [], profile: {} })
  );
  const [muscleRecovery, setMuscleRecovery] = useState(() => calculateMuscleRecovery([]));

  const [trainers, setTrainers] = useState([]);
  const [trainersLoading, setTrainersLoading] = useState(true);
  const [trainersError, setTrainersError] = useState(false);
  const [myPrograms, setMyPrograms] = useState([]);
  const [programsLoading, setProgramsLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const [toast, setToast] = useState({ visible: false, message: '', type: 'success' });
  const toastOpacity = useRef(new Animated.Value(0)).current;
  const editSlideAnim = useRef(new Animated.Value(600)).current;

  const [healthConnectConnecting, setHealthConnectConnecting] = useState(false);
  const [healthConnectAvailable, setHealthConnectAvailable] = useState(true);
  const [healthConnectData, setHealthConnectData] = useState({
    daily_steps: 0,
    daily_calories: 0,
    daily_distance: 0,
  });

  const [notifPrefs, setNotifPrefs] = useState(DEFAULT_SMART_NOTIFICATION_PREFS);
  const [notifExpanded, setNotifExpanded] = useState(false);
  const [sendingTestNotif, setSendingTestNotif] = useState(false);
  const [learnedWorkoutHour, setLearnedWorkoutHour] = useState(17);
  const smartSessionsRef = useRef([]);

  const [editData, setEditData] = useState({
    first_name: '',
    last_name: '',
    height_cm: '',
    weight_kg: '',
    avatar_url: '',
  });

  const showToast = useCallback((message, type = 'success') => {
    setToast({ visible: true, message, type });
    toastOpacity.stopAnimation();
    Animated.sequence([
      Animated.timing(toastOpacity, { toValue: 1, duration: 280, useNativeDriver: true }),
      Animated.delay(2500),
      Animated.timing(toastOpacity, { toValue: 0, duration: 280, useNativeDriver: true }),
    ]).start(() => setToast({ visible: false, message: '', type: 'success' }));
  }, [toastOpacity]);

  const fetchProfile = useCallback(async (silent = false) => {
    try {
      const user = await getAuthenticatedUser();
      if (!user) return;

      const overlayBefore = await getPendingOverlay(user.id);
      const cachedProfileBundle = await readOfflineCache(user.id, 'profile');

      const applyProfileState = ({
        profileData,
        sessions,
        measurements,
        uniqueTrainers,
        accessiblePrograms,
        overlay,
      }) => {
        if (!profileData) return false;
        const patchedProfile = {
          ...profileData,
          ...(overlay?.pendingProfilePatch || {}),
          ...(overlay?.latestWeightEntry?.weight_kg
            ? { weight_kg: overlay.latestWeightEntry.weight_kg }
            : {}),
        };

        setProfile(patchedProfile);
        const premiumStatus = Boolean(
          patchedProfile.is_premium ||
            patchedProfile.role === 'trainer' ||
            patchedProfile.role === 'admin'
        );
        setIsPremium(premiumStatus);

        setEditData({
          first_name: patchedProfile.first_name || '',
          last_name: patchedProfile.last_name || '',
          height_cm: patchedProfile.height_cm?.toString() || '',
          weight_kg: patchedProfile.weight_kg?.toString() || '',
          avatar_url: patchedProfile.avatar_url || '',
        });

        if (patchedProfile?.google_fit_connected) {
          setHealthConnectData({
            daily_steps: Number(patchedProfile?.daily_steps) || 0,
            daily_calories: Number(patchedProfile?.daily_calories) || 0,
            daily_distance: Number(patchedProfile?.daily_distance) || 0,
          });
        }

        const mergedSessions = [
          ...(overlay?.pendingWorkouts || []),
          ...(sessions || []).filter((s) => !overlay?.deletedSessionIds?.has(s.id)),
        ];
        const mergedMeasurements = overlay?.latestWeightEntry
          ? [...(measurements || []), overlay.latestWeightEntry]
          : measurements || [];

        let totalVolume = 0;
        mergedSessions.forEach((s) => {
          if (Array.isArray(s.workout_session_exercises)) {
            s.workout_session_exercises.forEach((e) => {
              if (Array.isArray(e.exercise_sets)) {
                e.exercise_sets.forEach((setItem) => {
                  if (!setItem?.is_warmup) {
                    totalVolume +=
                      (Number(setItem.weight_kg) || 0) * (Number(setItem.reps_completed) || 0);
                  }
                });
              }
            });
          }
        });

        const computedAnalytics = computePerformanceAnalytics({
          sessions: mergedSessions,
          measurements: mergedMeasurements,
          profile: patchedProfile,
        });
        const computedRecovery = calculateMuscleRecovery(mergedSessions);
        const currentStreak = calculateStreak(mergedSessions);

        smartSessionsRef.current = mergedSessions;
        setLearnedWorkoutHour(inferPreferredWorkoutHour(mergedSessions));
        setAnalytics(computedAnalytics);
        setMuscleRecovery(computedRecovery);
        setStats({
          workouts: mergedSessions.length,
          totalWeight: Math.round(totalVolume),
          streak: currentStreak,
        });
        setTrainers(uniqueTrainers || []);
        setMyPrograms(accessiblePrograms || []);
        return true;
      };

      if (!hasLoadedOnce.current && cachedProfileBundle) {
        applyProfileState({ ...cachedProfileBundle, overlay: overlayBefore });
        setLoading(false);
        setTrainersLoading(false);
        setProgramsLoading(false);
        hasLoadedOnce.current = true;
      } else {
        if (!silent && !hasLoadedOnce.current) {
          setLoading(true);
        }
        if (!hasLoadedOnce.current) {
          setTrainersLoading(true);
          setProgramsLoading(true);
        }
      }
      setTrainersError(false);

      if (!useNetworkStore.getState().isOnline) {
        if (cachedProfileBundle) {
          applyProfileState({ ...cachedProfileBundle, overlay: overlayBefore });
        }
        return;
      }

      const results = await Promise.allSettled([
        supabase.from('profiles').select('*').eq('id', user.id).single(),
        supabase
          .from('workout_sessions')
          .select(
            'id, started_at, completed_at, duration_seconds, workout_session_exercises(exercise_id, exercises(name, muscle_groups), exercise_sets(weight_kg, reps_completed, is_warmup))'
          )
          .eq('user_id', user.id)
          .order('started_at', { ascending: false })
          .limit(200),
        supabase
          .from('body_measurements')
          .select('*')
          .eq('user_id', user.id)
          .order('measured_at', { ascending: true })
          .limit(30),
        supabase
          .from('bookings')
          .select('trainer_id, trainer_profiles(user_id, specializations)')
          .eq('user_id', user.id)
          .not('trainer_id', 'is', null),
        supabase
          .from('workout_sessions')
          .select('trainer_id, trainer_profiles(user_id, specializations)')
          .eq('user_id', user.id)
          .eq('is_pt_session', true)
          .not('trainer_id', 'is', null),
        supabase
          .from('user_purchases')
          .select(
            'program_id, training_programs(trainer_id, trainer_profiles(user_id, specializations))'
          )
          .eq('user_id', user.id),
        supabase
          .from('training_programs')
          .select('*, trainer_profiles(user_id)')
          .eq('is_active', true),
      ]);

      const profileRes = results[0]?.status === 'fulfilled' ? results[0].value : null;
      if (profileRes?.error) throw profileRes.error;
      const profileData = profileRes?.data;
      if (!profileData) {
        if (cachedProfileBundle) {
          applyProfileState({ ...cachedProfileBundle, overlay: overlayBefore });
        }
        return;
      }

      const safeSessions =
        results[1]?.status === 'fulfilled' ? results[1].value?.data || [] : [];
      const safeMeasurements =
        results[2]?.status === 'fulfilled' ? results[2].value?.data || [] : [];
      const bookingsData =
        results[3]?.status === 'fulfilled' ? results[3].value?.data || [] : [];
      const ptSessionsData =
        results[4]?.status === 'fulfilled' ? results[4].value?.data || [] : [];
      const purchasesData =
        results[5]?.status === 'fulfilled' ? results[5].value?.data || [] : [];
      const rawAllActivePrograms =
        results[6]?.status === 'fulfilled' ? results[6].value?.data || [] : [];

      const trainerCardUserIds = [
        ...bookingsData.map((item) => item?.trainer_profiles?.user_id).filter(Boolean),
        ...ptSessionsData.map((item) => item?.trainer_profiles?.user_id).filter(Boolean),
        ...purchasesData
          .map((item) => item?.training_programs?.trainer_profiles?.user_id)
          .filter(Boolean),
        ...rawAllActivePrograms.map((prog) => prog?.trainer_profiles?.user_id).filter(Boolean),
      ];
      const trainerCardsMap =
        trainerCardUserIds.length > 0
          ? await fetchPublicProfileCards(trainerCardUserIds)
          : new Map();

      const allActivePrograms = rawAllActivePrograms.map((prog) => ({
        ...prog,
        trainer_profiles: prog.trainer_profiles
          ? {
              ...prog.trainer_profiles,
              profiles: trainerCardsMap.get(prog.trainer_profiles.user_id) || null,
            }
          : null,
      }));

      const uniqueTrainers = [];
      const seenIds = new Set();
      const processItem = (trainerId, trainerProfile) => {
        if (trainerId && trainerProfile && !seenIds.has(trainerId)) {
          seenIds.add(trainerId);
          const card = trainerProfile.user_id
            ? trainerCardsMap.get(trainerProfile.user_id)
            : null;
          uniqueTrainers.push({
            id: trainerId,
            name: `${card?.first_name || 'Trainer'} ${card?.last_name || ''}`.trim(),
            specialty: trainerProfile.specializations?.[0] || 'Fitness Specialist',
            image: card?.avatar_url || null,
            status: 'Active',
          });
        }
      };

      bookingsData.forEach((item) => processItem(item.trainer_id, item.trainer_profiles));
      ptSessionsData.forEach((item) => processItem(item.trainer_id, item.trainer_profiles));
      purchasesData.forEach((item) => {
        const tp = item.training_programs?.trainer_profiles;
        const tid = item.training_programs?.trainer_id;
        if (tid && tp) processItem(tid, tp);
      });

      const hasEliteAccess = Boolean(
        profileData?.is_premium || profileData?.role === 'trainer' || profileData?.role === 'admin'
      );
      const purchasedIds = purchasesData.map((p) => p.program_id).filter(Boolean);
      const purchasedIdSet = new Set(purchasedIds);
      const accessiblePrograms = allActivePrograms.filter(
        (prog) =>
          hasEliteAccess ||
          !prog.is_premium ||
          Number(prog.price) === 0 ||
          purchasedIdSet.has(prog.id)
      );

      const overlay = await getPendingOverlay(user.id);
      applyProfileState({
        profileData,
        sessions: safeSessions,
        measurements: safeMeasurements,
        uniqueTrainers,
        accessiblePrograms,
        overlay,
      });

      writeOfflineCache(user.id, 'profile', {
        profileData,
        sessions: safeSessions,
        measurements: safeMeasurements,
        uniqueTrainers,
        accessiblePrograms,
      }).catch(() => {});

      writeEntitlementCache(user.id, {
        isPremium: hasEliteAccess,
        purchasedProgramIds: purchasedIds,
      }).catch(() => {});

      hasLoadedOnce.current = true;
    } catch (error) {
      if (__DEV__) console.error('Error fetching profile:', error);
    } finally {
      setTrainersLoading(false);
      setProgramsLoading(false);
      setLoading(false);
      setRefreshing(false);
      lastFetchAtRef.current = Date.now();
      triggerTabLoadHaptic(isFocusedRef.current);
    }
  }, []);

  useEffect(() => {
    return onOfflineSyncComplete(() => {
      fetchProfile(true);
    });
  }, [fetchProfile]);

  const fetchHealthConnectMetrics = async (promptForPermission = false) => {
    if (Platform.OS !== 'android') {
      setHealthConnectAvailable(false);
      return null;
    }

    try {
      const sdkStatus = await getSdkStatus();
      if (sdkStatus !== SdkAvailabilityStatus.SDK_AVAILABLE) {
        setHealthConnectAvailable(false);
        return {
          unavailable: true,
          needsUpdate:
            sdkStatus === SdkAvailabilityStatus.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED,
        };
      }

      const isInitialized = await initialize();
      if (!isInitialized) {
        setHealthConnectAvailable(false);
        return { unavailable: true };
      }

      let grantedPermissions = [];
      if (promptForPermission) {
        grantedPermissions = await requestPermission([
          { accessType: 'read', recordType: 'Steps' },
          { accessType: 'read', recordType: 'ActiveCaloriesBurned' },
          { accessType: 'read', recordType: 'Distance' },
        ]);
        if (!Array.isArray(grantedPermissions) || grantedPermissions.length === 0) {
          return { permissionDenied: true };
        }
      } else {
        grantedPermissions = await getGrantedPermissions();
        if (!Array.isArray(grantedPermissions) || grantedPermissions.length === 0) {
          return null;
        }
      }

      const startTime = new Date();
      startTime.setHours(0, 0, 0, 0);
      const endTime = new Date();
      endTime.setHours(23, 59, 59, 999);

      const timeRangeFilter = {
        operator: 'between',
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
      };

      const [stepsRes, caloriesRes, distanceRes] = await Promise.allSettled([
        aggregateRecord({ recordType: 'Steps', timeRangeFilter }),
        aggregateRecord({ recordType: 'ActiveCaloriesBurned', timeRangeFilter }),
        aggregateRecord({ recordType: 'Distance', timeRangeFilter }),
      ]);

      const stepsResult = stepsRes.status === 'fulfilled' ? stepsRes.value : {};
      const caloriesResult = caloriesRes.status === 'fulfilled' ? caloriesRes.value : {};
      const distanceResult = distanceRes.status === 'fulfilled' ? distanceRes.value : {};

      setHealthConnectAvailable(true);
      return {
        daily_steps: stepsResult?.COUNT_TOTAL || 0,
        daily_calories: Math.round(caloriesResult?.ACTIVE_CALORIES_TOTAL?.inKilocalories || 0),
        daily_distance: Number((distanceResult?.DISTANCE?.inKilometers || 0).toFixed(2)),
      };
    } catch (error) {
      return null;
    }
  };

  const syncHealthConnectData = async (promptForPermission = false) => {
    const dailyData = await fetchHealthConnectMetrics(promptForPermission);
    if (!dailyData || dailyData.permissionDenied || dailyData.unavailable) {
      return dailyData;
    }

    const user = await getAuthenticatedUser();
    if (user) {
      await Promise.allSettled([
        supabase
          .from('user_integrations')
          .upsert(
            {
              user_id: user.id,
              provider: 'health_connect',
              connected_at: new Date().toISOString(),
              is_active: true,
              last_sync_at: new Date().toISOString(),
              metadata: dailyData,
            },
            { onConflict: 'user_id,provider' }
          ),
        supabase
          .from('profiles')
          .update({
            google_fit_connected: true,
            daily_steps: dailyData.daily_steps,
            daily_calories: dailyData.daily_calories,
            daily_distance: dailyData.daily_distance,
            updated_at: new Date().toISOString(),
          })
          .eq('id', user.id),
      ]);
    }

    setHealthConnectData(dailyData);
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            google_fit_connected: true,
            daily_steps: dailyData.daily_steps,
            daily_calories: dailyData.daily_calories,
            daily_distance: dailyData.daily_distance,
          }
        : prev
    );

    return dailyData;
  };

  const handleHealthConnectConnect = async () => {
    try {
      setHealthConnectConnecting(true);
      const synced = await syncHealthConnectData(true);
      if (synced?.permissionDenied) {
        showToast('Health Connect permissions were not granted', 'error');
      } else if (synced?.needsUpdate) {
        showToast('Install or update Health Connect from Play Store', 'error');
      } else if (synced && !synced.unavailable) {
        showToast('Health Connect synced successfully', 'success');
      } else {
        showToast('Health Connect is unavailable on this device', 'error');
      }
    } catch (error) {
      showToast('Unable to connect Health Connect', 'error');
    } finally {
      setHealthConnectConnecting(false);
    }
  };

  const handleHealthConnectRefresh = async () => {
    try {
      setHealthConnectConnecting(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      const synced = await syncHealthConnectData(false);
      if (synced && !synced.permissionDenied && !synced.unavailable) {
        showToast('Health Connect data refreshed', 'success');
      } else {
        const reSynced = await syncHealthConnectData(true);
        if (reSynced && !reSynced.permissionDenied && !reSynced.unavailable) {
          showToast('Health Connect synced successfully', 'success');
        } else {
          showToast('Check Health Connect permissions in settings', 'error');
        }
      }
    } catch {
      showToast('Unable to sync Health Connect', 'error');
    } finally {
      setHealthConnectConnecting(false);
    }
  };

  const handleOpenHealthConnectManage = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const opened = openHealthConnectSettings();
    if (!opened) {
      showToast('Health Connect settings unavailable on this device', 'error');
    }
  };

  const handleHealthConnectDisconnect = async () => {
    try {
      setHealthConnectConnecting(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      const user = await getAuthenticatedUser();
      if (user) {
        await Promise.allSettled([
          supabase
            .from('user_integrations')
            .update({ is_active: false, updated_at: new Date().toISOString() })
            .eq('user_id', user.id)
            .eq('provider', 'health_connect'),
          supabase
            .from('profiles')
            .update({ google_fit_connected: false, updated_at: new Date().toISOString() })
            .eq('id', user.id),
        ]);
      }
      setProfile((prev) => (prev ? { ...prev, google_fit_connected: false } : prev));
      setHealthConnectData({ daily_steps: 0, daily_calories: 0, daily_distance: 0 });
      showToast('Health Connect disconnected', 'success');
    } catch {
      showToast('Unable to disconnect Health Connect', 'error');
    } finally {
      setHealthConnectConnecting(false);
    }
  };

  useEffect(() => {
    loadSmartNotificationPrefs().then(setNotifPrefs).catch(() => {});
  }, []);

  const handleUpdateNotifPrefs = async (patch) => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      const updated = await saveSmartNotificationPrefs({ ...notifPrefs, ...patch });
      setNotifPrefs(updated);
      const res = await syncSmartNotifications({
        sessions: smartSessionsRef.current,
        goal: profile?.goal || 'muscle_gain',
        requestPermission: Boolean(updated.enabled),
        force: true,
      });
      if (updated.enabled && res?.permissionGranted === false) {
        showToast('Enable notifications in Android settings', 'error');
      } else if (updated.enabled) {
        showToast('Smart notifications updated', 'success');
      } else {
        showToast('Smart notifications paused', 'success');
      }
    } catch {
      showToast('Could not update notification settings', 'error');
    }
  };

  const handleSendTestNotification = async () => {
    try {
      setSendingTestNotif(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      const res = await sendTestSmartNotification();
      if (res?.ok) {
        showToast(
          res.immediate ? 'Test notification sent!' : 'Test notification arriving in 2s',
          'success'
        );
      } else if (res?.reason === 'permission') {
        showToast('Allow notification permissions in Android settings', 'error');
      } else {
        showToast('Unable to schedule test notification on this device', 'error');
      }
    } catch {
      showToast('Unable to schedule test notification', 'error');
    } finally {
      setSendingTestNotif(false);
    }
  };

  useEffect(() => {
    if (profile?.google_fit_connected) {
      syncHealthConnectData(false).catch((error) => {
        if (__DEV__) console.error('Error refreshing Health Connect data:', error);
      });
    }
  }, [profile?.google_fit_connected]);

  useFocusEffect(
    useCallback(() => {
      isFocusedRef.current = true;
      const now = Date.now();
      if (!hasLoadedOnce.current || now - lastFetchAtRef.current >= 1500) {
        fetchProfile(hasLoadedOnce.current);
      }
      return () => {
        isFocusedRef.current = false;
      };
    }, [fetchProfile])
  );

  const onRefresh = async () => {
    if (loading || refreshing) return;
    triggerRefreshHaptic();
    setRefreshing(true);
    await flushOfflineQueue().catch(() => {});
    fetchProfile(true);
  };

  const handlePickAvatar = async () => {
    if (!useNetworkStore.getState().isOnline) {
      showToast('Avatar upload requires an internet connection', 'error');
      return;
    }
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        showToast('Gallery permission is required to choose a photo', 'error');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.75,
        base64: true,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const asset = result.assets[0];
      if (!asset.base64) {
        showToast('Unable to read image data from gallery', 'error');
        return;
      }

      // Reject > 5 MB payloads BEFORE allocating decoded Uint8Array buffer in RAM
      if (
        (Number(asset.fileSize) > 0 && Number(asset.fileSize) > 5 * 1024 * 1024) ||
        asset.base64.length > 7000000
      ) {
        showToast('Image must be smaller than 5 MB', 'error');
        return;
      }

      setUploadingAvatar(true);
      const user = await getAuthenticatedUser();
      if (!user) {
        throw new Error('Authentication session expired. Please sign in again.');
      }

      const byteArray = decodeBase64ToUint8Array(asset.base64);
      if (byteArray.byteLength > 5 * 1024 * 1024) {
        showToast('Image must be smaller than 5 MB', 'error');
        return;
      }

      const fileName = `avatar_${Date.now()}.jpg`;
      const filePath = `${user.id}/${fileName}`;

      // List previous avatar files so we can clean up stale files after upload
      const { data: existingFiles } = await supabase.storage
        .from('avatars')
        .list(user.id, { limit: 20 });

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, byteArray.buffer, {
          contentType: 'image/jpeg',
          upsert: true,
        });

      if (uploadError) throw uploadError;

      if (Array.isArray(existingFiles) && existingFiles.length > 0) {
        const stalePaths = existingFiles
          .map((item) => item?.name)
          .filter((name) => name && name !== fileName)
          .map((name) => `${user.id}/${name}`);
        if (stalePaths.length > 0) {
          await supabase.storage.from('avatars').remove(stalePaths).catch(() => {});
        }
      }

      const { data: publicUrlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      const publicUrl = publicUrlData?.publicUrl || '';
      if (!publicUrl) {
        throw new Error('Could not generate public avatar URL.');
      }

      setEditData((prev) => ({ ...prev, avatar_url: publicUrl }));
      await supabase
        .from('profiles')
        .update({
          avatar_url: publicUrl,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);

      setProfile((prev) => (prev ? { ...prev, avatar_url: publicUrl } : prev));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast('Profile photo uploaded', 'success');
    } catch (error) {
      showToast(error.message || 'Avatar upload failed', 'error');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleUpdateProfile = async () => {
    try {
      setUpdating(true);
      const user = await getAuthenticatedUser();
      if (!user) return;

      const cleanFirst = editData.first_name.trim().slice(0, 60);
      const cleanLast = editData.last_name.trim().slice(0, 60);
      if (!cleanFirst || !cleanLast) {
        showToast('First and last name are required', 'error');
        return;
      }

      const parsedHeight = parseFloat(String(editData.height_cm).replace(',', '.'));
      const parsedWeight = parseFloat(String(editData.weight_kg).replace(',', '.'));

      let validatedHeight = null;
      if (String(editData.height_cm || '').trim() !== '') {
        if (!Number.isFinite(parsedHeight) || parsedHeight < 100 || parsedHeight > 250) {
          showToast('Height must be between 100 and 250 cm', 'error');
          return;
        }
        validatedHeight = Math.round(parsedHeight);
      }

      let validatedWeight = null;
      if (String(editData.weight_kg || '').trim() !== '') {
        if (!Number.isFinite(parsedWeight) || parsedWeight < 20 || parsedWeight > 350) {
          showToast('Weight must be between 20 and 350 kg', 'error');
          return;
        }
        validatedWeight = Number(parsedWeight.toFixed(1));
      }

      const rawAvatar = editData.avatar_url.trim();
      if (rawAvatar && (rawAvatar.length > 500 || !rawAvatar.startsWith('https://'))) {
        showToast('Avatar URL must be a valid HTTPS URL', 'error');
        return;
      }

      const updates = {
        first_name: cleanFirst,
        last_name: cleanLast,
        height_cm: validatedHeight,
        weight_kg: validatedWeight,
        avatar_url: rawAvatar || null,
        updated_at: new Date().toISOString(),
      };

      const saveProfileOffline = async () => {
        await enqueueOfflineAction(user.id, 'UPDATE_PROFILE', updates);
        setProfile((prev) => (prev ? { ...prev, ...updates } : prev));
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        showToast('Profile saved offline • Will sync when online', 'success');
        setShowEditModal(false);
        setRefreshKey((prev) => prev + 1);
      };

      if (!useNetworkStore.getState().isOnline) {
        await saveProfileOffline();
        return;
      }

      const { error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', user.id);

      if (error) {
        if (isNetworkError(error)) {
          await saveProfileOffline();
          return;
        }
        throw error;
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast('Profile updated successfully', 'success');
      setShowEditModal(false);
      setRefreshKey((prev) => prev + 1);
      fetchProfile(true);
    } catch (error) {
      const user = await getAuthenticatedUser();
      if (user && isNetworkError(error)) {
        const cleanFirst = editData.first_name.trim().slice(0, 60);
        const cleanLast = editData.last_name.trim().slice(0, 60);
        await enqueueOfflineAction(user.id, 'UPDATE_PROFILE', {
          first_name: cleanFirst,
          last_name: cleanLast,
        });
        showToast('Profile saved offline • Will sync when online', 'success');
        setShowEditModal(false);
        return;
      }
      showToast(error.message || 'Could not update profile', 'error');
    } finally {
      setUpdating(false);
    }
  };

  const openWeightLoggerModal = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setWeightInput(profile?.weight_kg ? String(profile.weight_kg) : '');
    setWeightNotes('');
    setShowWeightModal(true);
  };

  const handleLogBodyWeight = async () => {
    const parsedWeight = parseFloat(String(weightInput).replace(',', '.'));
    if (!Number.isFinite(parsedWeight) || parsedWeight < 20 || parsedWeight > 350) {
      showToast('Enter a valid weight between 20 and 350 kg', 'error');
      return;
    }

    const roundedWeight = Number(parsedWeight.toFixed(1));
    const todayDate = getTodayDateString();
    const noteValue = weightNotes.trim().slice(0, 240) || 'Logged from Profile';

    const saveWeightOffline = async (uid) => {
      await enqueueOfflineAction(uid, 'LOG_WEIGHT', {
        weight_kg: roundedWeight,
        measured_at: todayDate,
        notes: noteValue,
      });
      setProfile((prev) => (prev ? { ...prev, weight_kg: roundedWeight } : prev));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowWeightModal(false);
      setWeightNotes('');
      showToast(`Logged ${roundedWeight} kg offline • Will sync when online`, 'success');
    };

    try {
      setSavingWeight(true);
      const user = await getAuthenticatedUser();
      if (!user) throw new Error('Please sign in to log measurements.');

      if (!useNetworkStore.getState().isOnline) {
        await saveWeightOffline(user.id);
        return;
      }

      const [measRes, profRes] = await Promise.all([
        supabase.from('body_measurements').insert({
          user_id: user.id,
          weight_kg: roundedWeight,
          measured_at: todayDate,
          notes: noteValue,
        }),
        supabase
          .from('profiles')
          .update({
            weight_kg: roundedWeight,
            updated_at: new Date().toISOString(),
          })
          .eq('id', user.id),
      ]);

      if (measRes.error) throw measRes.error;
      if (profRes.error) throw profRes.error;

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowWeightModal(false);
      setWeightNotes('');
      showToast(`Logged ${roundedWeight} kg for today`, 'success');
      fetchProfile(true);
    } catch (error) {
      const user = await getAuthenticatedUser();
      if (user && isNetworkError(error)) {
        await saveWeightOffline(user.id);
        return;
      }
      showToast(error.message || 'Could not save body weight', 'error');
    } finally {
      setSavingWeight(false);
    }
  };

  const handleOpenAnalyticsOrUpgrade = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (!isPremium) {
      navigation.navigate('Premium');
      return;
    }
    setShowAnalyticsModal(true);
  };

  const handleUpgrade = () => {
    navigation.navigate('Premium');
  };

  const handleSignOut = async () => {
    const user = await getAuthenticatedUser();
    const uid = user?.id || profile?.id || null;
    setShowSignOutModal(false);

    await Promise.allSettled([
      cancelAllSmartNotifications(uid),
      resetBillingSession(),
      purgeAllUserLocalData(uid),
    ]);
    useOnboardingStore.getState().reset();
    try {
      const { error } = await supabase.auth.signOut({
        scope: useNetworkStore.getState().isOnline ? 'global' : 'local',
      });
      if (error) {
        await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
      }
    } catch {
      await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText.trim() !== 'DELETE' || deletingAccount) return;

    if (!useNetworkStore.getState().isOnline) {
      showToast('Account deletion requires an internet connection', 'error');
      return;
    }

    try {
      setDeletingAccount(true);
      const user = await getAuthenticatedUser();
      const uid = user?.id || profile?.id || null;

      // Remove user's uploaded avatar files via Storage API prior to account deletion
      if (uid) {
        try {
          const { data: avatarFiles } = await supabase.storage
            .from('avatars')
            .list(uid, { limit: 100 });
          if (Array.isArray(avatarFiles) && avatarFiles.length > 0) {
            const paths = avatarFiles
              .map((item) => item?.name)
              .filter(Boolean)
              .map((name) => `${uid}/${name}`);
            if (paths.length > 0) {
              await supabase.storage.from('avatars').remove(paths);
            }
          }
        } catch {
          // Non-fatal if bucket folder is already empty
        }
      }

      const { error } = await supabase.rpc('delete_own_account');

      if (error && uid) {
        await Promise.allSettled([
          supabase
            .from('profiles')
            .update({
              first_name: 'Deleted',
              last_name: 'User',
              bio: null,
              avatar_url: null,
              phone: null,
              emergency_contact_name: null,
              emergency_contact_phone: null,
              address: null,
              city: null,
              zip_code: null,
              is_active: false,
              google_fit_connected: false,
              updated_at: new Date().toISOString(),
            })
            .eq('id', uid),
          supabase
            .from('fitness_goals')
            .update({ is_active: false, updated_at: new Date().toISOString() })
            .eq('user_id', uid),
          supabase
            .from('user_integrations')
            .update({
              is_active: false,
              disconnected_at: new Date().toISOString(),
              metadata: {},
              updated_at: new Date().toISOString(),
            })
            .eq('user_id', uid),
        ]);
      }

      await Promise.allSettled([
        cancelAllSmartNotifications(uid),
        resetBillingSession(),
        purgeAllUserLocalData(uid),
      ]);
      useOnboardingStore.getState().reset();

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowDeleteAccountModal(false);
      setDeleteConfirmText('');
      await supabase.auth.signOut();
    } catch (error) {
      showToast(error.message || 'Failed to delete account', 'error');
    } finally {
      setDeletingAccount(false);
    }
  };

  useEffect(() => {
    if (showEditModal) {
      editSlideAnim.setValue(500);
      Animated.timing(editSlideAnim, {
        toValue: 0,
        duration: 300,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    }
  }, [showEditModal, editSlideAnim]);

  // Safe chart datasets for react-native-chart-kit
  const chartWidth = Math.max(250, Math.round(windowWidth - 76));

  const safeVolumeLabels =
    Array.isArray(analytics?.weeklyVolume?.labels) && analytics.weeklyVolume.labels.length > 0
      ? analytics.weeklyVolume.labels.map((lbl) => String(lbl || ''))
      : ['W1', 'W2', 'W3', 'W4', 'W5', 'W6'];

  const safeVolumeValues =
    Array.isArray(analytics?.weeklyVolume?.data) &&
    analytics.weeklyVolume.data.length === safeVolumeLabels.length
      ? analytics.weeklyVolume.data.map((val) => {
          const num = Number(val);
          return Number.isFinite(num) && num >= 0 ? Math.round(num) : 0;
        })
      : safeVolumeLabels.map(() => 0);

  const sixWeekVolume = safeVolumeValues.reduce((sum, v) => sum + v, 0);

  const rawWeightPairs = [];
  if (
    Array.isArray(analytics?.weightTrend?.labels) &&
    Array.isArray(analytics?.weightTrend?.data)
  ) {
    const count = Math.min(analytics.weightTrend.labels.length, analytics.weightTrend.data.length);
    for (let i = 0; i < count; i += 1) {
      const val = Number(analytics.weightTrend.data[i]);
      if (Number.isFinite(val) && val > 0) {
        rawWeightPairs.push({
          label: String(analytics.weightTrend.labels[i] || ''),
          value: Number(val.toFixed(1)),
        });
      }
    }
  }

  const hasWeightTrendChart = rawWeightPairs.length >= 2;
  const weightDelta = hasWeightTrendChart
    ? Number((rawWeightPairs[rawWeightPairs.length - 1].value - rawWeightPairs[0].value).toFixed(1))
    : 0;

  const topPRs = Array.isArray(analytics?.topExercisePRs) ? analytics.topExercisePRs : [];

  const volumeChartConfig = {
    backgroundColor: '#FFFFFF',
    backgroundGradientFrom: '#FFFFFF',
    backgroundGradientTo: '#FFFFFF',
    decimalPlaces: 0,
    barPercentage: 0.56,
    fillShadowGradientFrom: '#FF5722',
    fillShadowGradientFromOpacity: 1,
    fillShadowGradientTo: '#FB923C',
    fillShadowGradientToOpacity: 0.85,
    color: (opacity = 1) => `rgba(255, 87, 34, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(100, 116, 139, ${opacity})`,
    propsForBackgroundLines: {
      strokeDasharray: '4 4',
      stroke: '#F1F5F9',
    },
    formatYLabel: (val) => {
      const n = Number(val);
      if (!Number.isFinite(n)) return '0';
      return n >= 1000 ? `${(n / 1000).toFixed(1)}k` : `${Math.round(n)}`;
    },
  };

  const weightChartConfig = {
    backgroundColor: '#FFFFFF',
    backgroundGradientFrom: '#FFFFFF',
    backgroundGradientTo: '#FFFFFF',
    decimalPlaces: 1,
    color: (opacity = 1) => `rgba(37, 99, 235, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(100, 116, 139, ${opacity})`,
    propsForDots: {
      r: '4.5',
      strokeWidth: '2',
      stroke: '#2563EB',
    },
    propsForBackgroundLines: {
      strokeDasharray: '4 4',
      stroke: '#F1F5F9',
    },
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>
      {/* HEADER */}
      <View className="px-6 py-4 flex-row items-center justify-between z-[100] bg-white">
        <Image
          source={require('../assets/4.png')}
          style={{ width: 130, height: 35, resizeMode: 'contain' }}
        />
        <View className="flex-row items-center">
          <TouchableOpacity activeOpacity={0.85}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              setShowMusicModal(true);
            }}
            className="p-2.5 rounded-xl border bg-gray-50 border-gray-100 mr-2"
          >
            <Music color="#111" size={20} />
          </TouchableOpacity>
          <TouchableOpacity activeOpacity={0.85} 
            onPress={() => setShowSignOutModal(true)}
            className="p-2.5 rounded-xl bg-red-50 border border-red-100"
          >
            <LogOut color="#EF4444" size={20} />
          </TouchableOpacity>
        </View>
      </View>

      {toast.visible && (
        <Animated.View
          style={{
            opacity: toastOpacity,
            position: 'absolute',
            top: 80,
            left: 20,
            right: 20,
            zIndex: 999,
          }}
        >
          <View
            className={`flex-row items-center p-4 rounded-2xl shadow-xl ${
              toast.type === 'success' ? 'bg-green-500' : 'bg-red-500'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 color="white" size={20} />
            ) : (
              <AlertCircle color="white" size={20} />
            )}
            <Text className="text-white font-bold ml-3 flex-1">{toast.message}</Text>
          </View>
        </Animated.View>
      )}

      {loading ? (
        <View className="flex-1 items-center justify-center bg-white z-50">
          <View className="items-center justify-center">
            <ActivityIndicator color="#FF5722" size="large" />
            <Text className="text-gray-400 font-bold mt-4 uppercase text-[10px] tracking-[3px]">
              SYNCING YOUR PROFILE...
            </Text>
          </View>
        </View>
      ) : (
        <ScrollView
          ref={scrollRef}
          className="flex-1"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 16 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FF5722" />
          }
        >
          {/* PROFILE HEADER CARD */}
          <FadeInView
            delay={100}
            trigger={refreshKey}
            style={{ paddingHorizontal: 24, marginTop: 24 }}
            ready={!loading}
          >
            <View className="flex-row items-center">
              <TouchableOpacity activeOpacity={0.85}
                onPress={() => setShowEditModal(true)}
                className="relative"
              >
                <View className="w-20 h-20 rounded-[32px] bg-gray-50 overflow-hidden border-2 border-gray-50 shadow-xl shadow-gray-100/50 items-center justify-center">
                  {profile?.avatar_url && !avatarLoadFailed ? (
                    <Image
                      source={{ uri: profile.avatar_url }}
                      className="w-full h-full"
                      onError={() => setAvatarLoadFailed(true)}
                    />
                  ) : (
                    <View className="bg-gray-100 w-full h-full items-center justify-center">
                      <User color="#D1D5DB" size={40} />
                    </View>
                  )}
                </View>
                {isPremium && (
                  <View className="absolute -bottom-1 -right-1 bg-[#FF5722] p-1.5 rounded-xl border-2 border-white shadow-sm">
                    <Crown color="white" size={12} />
                  </View>
                )}
              </TouchableOpacity>

              <View className="ml-6 flex-1">
                <Text
                  className="text-2xl font-black text-gray-900 tracking-tight mb-2"
                  numberOfLines={1}
                >
                  {profile?.first_name
                    ? `${profile.first_name} ${profile.last_name || ''}`.trim()
                    : 'Elite Athlete'}
                </Text>

                <View className="flex-row flex-wrap items-center">
                  <View
                    className={`h-7 px-2.5 rounded-lg justify-center mr-2 mb-1 ${
                      isPremium ? 'bg-orange-500' : 'bg-gray-100'
                    }`}
                  >
                    <Text
                      className={`text-[10px] font-black uppercase tracking-wider ${
                        isPremium ? 'text-white' : 'text-gray-400'
                      }`}
                    >
                      {isPremium ? 'PREMIUM' : 'FREE'}
                    </Text>
                  </View>

                  <TouchableOpacity activeOpacity={0.85} 
                    onPress={() => setShowEditModal(true)}
                    className="h-7 px-3 rounded-lg border border-gray-100 bg-gray-50 flex-row items-center justify-center mb-1"
                  >
                    <Edit3 color="#6B7280" size={10} />
                    <Text className="text-[10px] font-black text-gray-400 ml-1.5 uppercase tracking-widest">
                      EDIT
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </FadeInView>

          {/* BIOMETRIC STATS STRIP */}
          <FadeInView
            delay={200}
            trigger={refreshKey}
            style={{ paddingHorizontal: 24, marginTop: 16 }}
            ready={!loading}
          >
            <View className="bg-gray-50/80 rounded-[32px] px-2 py-4 flex-row items-center justify-between border border-gray-100 shadow-xl shadow-gray-100/30">
              <View className="items-center flex-1">
                <View className="flex-row items-center mb-1">
                  <MoveVertical color="#FF5722" size={14} />
                  <Text className="text-gray-400 text-[10px] font-black uppercase ml-1.5 tracking-widest">
                    Height
                  </Text>
                </View>
                <Text className="text-2xl font-black text-gray-900">
                  {profile?.height_cm || '--'}
                  <Text className="text-[12px] text-gray-400 font-bold"> cm</Text>
                </Text>
              </View>

              <View className="w-[1px] h-10 bg-gray-200" />

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={openWeightLoggerModal}
                className="items-center flex-1"
              >
                <View className="flex-row items-center mb-1">
                  <Scale color="#FF5722" size={14} />
                  <Text className="text-gray-400 text-[10px] font-black uppercase ml-1.5 tracking-widest">
                    Weight
                  </Text>
                </View>
                <Text className="text-2xl font-black text-gray-900">
                  {profile?.weight_kg || '--'}
                  <Text className="text-[12px] text-gray-400 font-bold"> kg</Text>
                </Text>
              </TouchableOpacity>

              <View className="w-[1px] h-10 bg-gray-200" />

              <View className="items-center flex-1">
                <View className="flex-row items-center mb-1">
                  <Flame color="#FF5722" size={14} fill="#FF5722" />
                  <Text className="text-gray-400 text-[10px] font-black uppercase ml-1.5 tracking-widest">
                    Streak
                  </Text>
                </View>
                <Text className="text-2xl font-black text-gray-900">
                  {stats.streak || 0}
                  <Text className="text-[12px] text-gray-400 font-bold"> days</Text>
                </Text>
              </View>
            </View>
          </FadeInView>

          {/* HEALTH CONNECT INTEGRATION */}
          <FadeInView
            delay={300}
            trigger={refreshKey}
            style={{ paddingHorizontal: 24, marginTop: 20 }}
            ready={!loading}
          >
            {healthConnectAvailable && profile?.google_fit_connected ? (
              <View className="bg-green-50 rounded-[32px] p-6 border border-green-200 shadow-lg shadow-green-100/30">
                <View className="flex-row items-center justify-between mb-4">
                  <View className="flex-row items-center">
                    <View className="bg-green-500/10 p-3 rounded-xl">
                      <Heart color="#10B981" size={20} fill="#10B98133" />
                    </View>
                    <View className="ml-3">
                      <Text className="text-xs font-black text-green-600 uppercase tracking-widest mb-1">
                        Health Connect
                      </Text>
                      <View className="flex-row items-center">
                        <CheckCircle2 color="#10B981" size={14} />
                        <Text className="text-[13px] font-bold text-green-700 ml-1.5">
                          Successfully Connected
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>

                <View className="flex-row mt-2" style={{ gap: 10 }}>
                  <View className="flex-1 bg-white rounded-2xl py-3.5 px-2.5 items-center border border-green-100">
                    <Text className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1.5" numberOfLines={1}>
                      Steps
                    </Text>
                    <Text
                      className="text-lg font-black text-gray-900"
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.75}
                    >
                      {Number(healthConnectData.daily_steps || 0).toLocaleString()}
                    </Text>
                    <Text className="text-[9px] font-bold text-green-600 mt-0.5">today</Text>
                  </View>

                  <View className="flex-1 bg-white rounded-2xl py-3.5 px-2.5 items-center border border-green-100">
                    <Text className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1.5" numberOfLines={1}>
                      Calories
                    </Text>
                    <Text
                      className="text-lg font-black text-gray-900"
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.75}
                    >
                      {Number(healthConnectData.daily_calories || 0).toLocaleString()}
                    </Text>
                    <Text className="text-[9px] font-bold text-green-600 mt-0.5">kcal</Text>
                  </View>

                  <View className="flex-1 bg-white rounded-2xl py-3.5 px-2.5 items-center border border-green-100">
                    <Text className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1.5" numberOfLines={1}>
                      Distance
                    </Text>
                    <Text
                      className="text-lg font-black text-gray-900"
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.75}
                    >
                      {Number(healthConnectData.daily_distance || 0).toFixed(2)}
                    </Text>
                    <Text className="text-[9px] font-bold text-green-600 mt-0.5">km</Text>
                  </View>
                </View>

                <View className="flex-row mt-4 space-x-2">
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={handleHealthConnectRefresh}
                    disabled={healthConnectConnecting}
                    className="flex-1 bg-white border border-green-200 py-2.5 px-3 rounded-xl flex-row items-center justify-center"
                  >
                    {healthConnectConnecting ? (
                      <ActivityIndicator size="small" color="#059669" />
                    ) : (
                      <>
                        <RefreshCw color="#059669" size={14} />
                        <Text className="text-green-700 font-black text-[11px] uppercase tracking-wider ml-1.5">
                          Sync
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={handleOpenHealthConnectManage}
                    className="flex-1 bg-white border border-green-200 py-2.5 px-3 rounded-xl flex-row items-center justify-center"
                  >
                    <Settings color="#059669" size={14} />
                    <Text className="text-green-700 font-black text-[11px] uppercase tracking-wider ml-1.5">
                      Manage
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={handleHealthConnectDisconnect}
                    disabled={healthConnectConnecting}
                    className="bg-red-50 border border-red-200 py-2.5 px-3 rounded-xl items-center justify-center"
                  >
                    <Text className="text-red-600 font-black text-[11px] uppercase tracking-wider">
                      Unlink
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : healthConnectAvailable ? (
              <TouchableOpacity activeOpacity={0.85}
                onPress={handleHealthConnectConnect}
                disabled={healthConnectConnecting}
                className="bg-blue-50 rounded-[32px] p-6 border border-blue-200"
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center flex-1">
                    <View className="bg-blue-500/10 p-3 rounded-xl">
                      <Heart color="#3B82F6" size={20} fill="#3B82F633" />
                    </View>
                    <View className="ml-3 flex-1">
                      <Text className="text-xs font-black text-blue-600 uppercase tracking-widest mb-1">
                        Health Data
                      </Text>
                      <Text className="text-sm font-bold text-blue-900">Connect Health Connect</Text>
                    </View>
                  </View>
                  {healthConnectConnecting ? (
                    <ActivityIndicator color="#3B82F6" />
                  ) : (
                    <ChevronRight color="#3B82F6" size={20} />
                  )}
                </View>
              </TouchableOpacity>
            ) : (
              <View className="bg-amber-50 rounded-[32px] p-4 border border-amber-200">
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center flex-1 pr-2">
                    <View className="bg-amber-500/10 p-2 rounded-xl">
                      <Heart color="#F59E0B" size={16} fill="#F59E0B33" />
                    </View>
                    <Text className="text-[11px] font-black text-amber-700 uppercase tracking-wider ml-3 flex-1" numberOfLines={1}>
                      Health Connect: Unavailable
                    </Text>
                  </View>
                  {Platform.OS === 'android' && (
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={handleHealthConnectConnect}
                      disabled={healthConnectConnecting}
                      className="bg-white border border-amber-300 px-3 py-1.5 rounded-xl"
                    >
                      <Text className="text-amber-700 font-black text-[10px] uppercase tracking-wider">
                        Retry
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            )}
          </FadeInView>

          {/* SMART NOTIFICATIONS (FOLDABLE) */}
          <FadeInView
            delay={350}
            trigger={refreshKey}
            style={{ paddingHorizontal: 24, marginTop: 18 }}
            ready={!loading}
          >
            <View className="bg-white rounded-[32px] p-5 border border-gray-100 shadow-lg shadow-gray-100/60">
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                  setNotifExpanded((prev) => !prev);
                }}
                className="flex-row items-center justify-between"
              >
                <View className="flex-row items-center flex-1 pr-2">
                  <View className="bg-orange-500/10 p-3 rounded-xl">
                    <Bell color="#FF5722" size={20} />
                  </View>
                  <View className="ml-3 flex-1">
                    <Text className="text-[10px] font-black text-[#FF5722] uppercase tracking-wider mb-0.5" numberOfLines={1}>
                      Smart Alerts
                    </Text>
                    <Text className="text-base font-black text-gray-900" numberOfLines={1}>
                      Notifications
                    </Text>
                    <Text className="text-gray-400 text-[11px] font-semibold mt-0.5" numberOfLines={1}>
                      {notifPrefs.enabled
                        ? notifPrefs.reminderHour === null
                          ? `Active • Auto ~${String(learnedWorkoutHour).padStart(2, '0')}:30`
                          : `Active • ${String(notifPrefs.reminderHour).padStart(2, '0')}:${String(
                              notifPrefs.reminderMinute || 0
                            ).padStart(2, '0')}`
                        : 'Paused • Tap to configure'}
                    </Text>
                  </View>
                </View>

                <View className="flex-row items-center shrink-0">
                  <Switch
                    value={Boolean(notifPrefs.enabled)}
                    onValueChange={(val) => {
                      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                      handleUpdateNotifPrefs({ enabled: val });
                    }}
                    trackColor={{ false: '#E2E8F0', true: '#FF5722' }}
                    thumbColor="#FFFFFF"
                  />
                  <View
                    style={{
                      transform: [{ rotate: notifExpanded ? '180deg' : '0deg' }],
                    }}
                    className="ml-2 bg-gray-100 p-2 rounded-xl"
                  >
                    <ChevronDown color="#64748B" size={16} />
                  </View>
                </View>
              </TouchableOpacity>

              {notifExpanded && (
                <View className="mt-4 pt-4 border-t border-gray-100">
                  <Text className="text-gray-400 text-xs font-medium mb-3 leading-5">
                    Adaptive alerts for streak protection, muscle recovery readiness, and daily water & calorie targets.
                  </Text>

                  {notifPrefs.enabled ? (
                    <>
                      <View className="flex-row items-center justify-between py-2">
                        <View className="flex-1 pr-3">
                          <Text className="text-gray-900 font-bold text-sm">Workout & Streak Saver</Text>
                          <Text className="text-gray-400 text-[11px] font-medium">
                            Adapts to your training rhythm and recovery
                          </Text>
                        </View>
                        <Switch
                          value={Boolean(notifPrefs.workoutReminders)}
                          onValueChange={(val) => handleUpdateNotifPrefs({ workoutReminders: val })}
                          trackColor={{ false: '#E2E8F0', true: '#FF5722' }}
                          thumbColor="#FFFFFF"
                        />
                      </View>

                      <View className="flex-row items-center justify-between py-2">
                        <View className="flex-1 pr-3">
                          <Text className="text-gray-900 font-bold text-sm">Hydration & Calorie Nudges</Text>
                          <Text className="text-gray-400 text-[11px] font-medium">
                            Only alerts when you fall behind daily targets
                          </Text>
                        </View>
                        <Switch
                          value={Boolean(notifPrefs.hydrationAndFuel)}
                          onValueChange={(val) => handleUpdateNotifPrefs({ hydrationAndFuel: val })}
                          trackColor={{ false: '#E2E8F0', true: '#FF5722' }}
                          thumbColor="#FFFFFF"
                        />
                      </View>

                      <View className="flex-row items-center justify-between py-2">
                        <View className="flex-1 pr-3">
                          <Text className="text-gray-900 font-bold text-sm">Muscle Recovery Ready</Text>
                          <Text className="text-gray-400 text-[11px] font-medium">
                            Notifies when fatigued muscles hit 85%+ readiness
                          </Text>
                        </View>
                        <Switch
                          value={Boolean(notifPrefs.recoveryAlerts)}
                          onValueChange={(val) => handleUpdateNotifPrefs({ recoveryAlerts: val })}
                          trackColor={{ false: '#E2E8F0', true: '#FF5722' }}
                          thumbColor="#FFFFFF"
                        />
                      </View>

                      <View className="mt-3 pt-3 border-t border-gray-100">
                        <View className="flex-row items-center mb-2.5">
                          <Clock color="#64748B" size={13} />
                          <Text className="text-gray-500 font-black text-[10px] uppercase tracking-widest ml-1.5">
                            Reminder Time{' '}
                            {notifPrefs.reminderHour === null
                              ? `(Auto ~${String(learnedWorkoutHour).padStart(2, '0')}:30)`
                              : ''}
                          </Text>
                        </View>
                        <View className="flex-row space-x-2 mb-2">
                          {REMINDER_SLOTS.map((slot) => {
                            const isSelected = notifPrefs.reminderHour === slot.hour;
                            return (
                              <TouchableOpacity
                                key={slot.id}
                                activeOpacity={0.85}
                                onPress={() =>
                                  handleUpdateNotifPrefs({
                                    reminderHour: slot.hour,
                                    reminderMinute: slot.minute,
                                  })
                                }
                                className={`flex-1 py-2.5 rounded-xl items-center border ${
                                  isSelected
                                    ? 'bg-[#1A1C1E] border-[#1A1C1E]'
                                    : 'bg-gray-50 border-gray-200'
                                }`}
                              >
                                <Text
                                  className={`text-[11px] font-black ${
                                    isSelected ? 'text-white' : 'text-gray-600'
                                  }`}
                                  numberOfLines={1}
                                >
                                  {slot.label}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>

                        <TouchableOpacity
                          activeOpacity={0.85}
                          onPress={handleSendTestNotification}
                          disabled={sendingTestNotif}
                          className="mt-2 bg-orange-50 border border-orange-200 py-3 rounded-2xl items-center flex-row justify-center"
                        >
                          {sendingTestNotif ? (
                            <ActivityIndicator size="small" color="#FF5722" />
                          ) : (
                            <>
                              <Bell color="#FF5722" size={14} />
                              <Text className="text-[#FF5722] font-black text-xs uppercase tracking-widest ml-2">
                                Send Test Notification
                              </Text>
                            </>
                          )}
                        </TouchableOpacity>
                      </View>
                    </>
                  ) : (
                    <Text className="text-gray-400 text-xs font-semibold">
                      Turn on the switch above to customize reminders and recovery alerts.
                    </Text>
                  )}
                </View>
              )}
            </View>
          </FadeInView>

          {/* BANNER AD BELOW HEALTH CONNECT & SMART ALERTS */}
          <View className="px-6 mt-5">
            <AdBanner isPremium={isPremium} />
          </View>

          {/* PREMIUM UPGRADE BANNER */}
          {!isPremium && (
            <FadeInView
              delay={400}
              trigger={refreshKey}
              style={{ paddingHorizontal: 24, marginTop: 24 }}
              ready={!loading}
            >
              <TouchableOpacity activeOpacity={0.85} 
                onPress={handleUpgrade}
                className="bg-[#FF5722] rounded-[32px] p-6 shadow-2xl shadow-orange-500/40"
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-1 pr-3">
                    <View
                      style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
                      className="self-start px-3 py-1 rounded-full mb-2"
                    >
                      <Text className="text-white font-black text-[10px] uppercase">
                        7 Days Free Trial
                      </Text>
                    </View>
                    <Text className="text-white font-black text-2xl">Unlock Premium</Text>
                    <Text
                      className="font-medium text-xs mt-1"
                      style={{ color: 'rgba(255, 255, 255, 0.9)' }}
                    >
                      Smart AI, Pro Analytics & Ad-Free
                    </Text>
                  </View>
                  <View
                    style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
                    className="p-4 rounded-full"
                  >
                    <Crown color="white" size={32} />
                  </View>
                </View>
              </TouchableOpacity>
            </FadeInView>
          )}

          {/* MY TRAINERS */}
          <FadeInView
            delay={500}
            trigger={refreshKey}
            style={{ paddingHorizontal: 24, marginTop: 32 }}
            ready={!loading}
          >
            <View className="flex-row justify-between items-center mb-5">
              <Text className="text-2xl font-black text-gray-900 tracking-tight">My Trainers</Text>
              <TouchableOpacity activeOpacity={0.85}
                onPress={() => navigation.navigate('Trainers')}
                className="flex-row items-center"
              >
                <Text className="text-[#FF5722] font-black text-xs mr-1 uppercase">Find More</Text>
                <ChevronRight color="#FF5722" size={14} />
              </TouchableOpacity>
            </View>

            <View>
              {trainersLoading ? (
                <View className="py-10 items-center justify-center bg-gray-50 rounded-[32px] border border-gray-100">
                  <ActivityIndicator color="#FF5722" />
                  <Text className="text-gray-400 font-bold mt-4">Loading trainers...</Text>
                </View>
              ) : trainersError ? (
                <View className="py-10 items-center justify-center bg-red-50 rounded-[32px] border border-red-100">
                  <AlertCircle color="#EF4444" size={32} />
                  <Text className="text-red-600 font-black mt-4 uppercase text-[10px] tracking-widest">
                    Connection Error
                  </Text>
                  <TouchableOpacity activeOpacity={0.85}  onPress={() => fetchProfile(true)} className="mt-2">
                    <Text className="text-gray-400 font-bold text-xs">Try again</Text>
                  </TouchableOpacity>
                </View>
              ) : trainers.length === 0 ? (
                <View className="py-5 items-center justify-center bg-gray-50 rounded-[32px] border border-dashed border-gray-200">
                  <View className="flex-row items-center mb-1">
                    <Users color="#D1D5DB" size={24} />
                    <Text className="text-gray-900 font-black text-lg ml-2">No Trainers</Text>
                  </View>
                  <Text className="text-gray-400 font-medium text-xs text-center px-8 mb-3">
                    Find your trainer and start an expert program.
                  </Text>
                  <TouchableOpacity activeOpacity={0.85}
                    onPress={() => navigation.navigate('Trainers')}
                    className="bg-white border border-gray-200 px-6 py-2 rounded-2xl"
                  >
                    <Text className="text-[#FF5722] font-black text-xs uppercase tracking-widest">
                      Find Your Trainer
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                trainers.map((trainer, index) => (
                  <FadeInView
                    key={trainer.id}
                    delay={550 + index * 80}
                    trigger={refreshKey}
                    ready={!loading}
                  >
                    <TouchableOpacity activeOpacity={0.85} 
                      onPress={() => navigation.navigate('TrainerDetail', { trainer })}
                      className="bg-white border border-gray-100 rounded-[32px] p-4 flex-row items-center shadow-xl shadow-gray-100/50 mb-4"
                    >
                      <Image
                        source={trainer.image ? { uri: trainer.image } : require('../assets/gymgo-team.jpg')}
                        className="w-16 h-16 rounded-2xl shrink-0"
                      />
                      <View className="ml-4 flex-1 pr-2">
                        <Text className="text-gray-900 font-black text-lg" numberOfLines={1}>
                          {trainer.name}
                        </Text>
                        <View className="flex-row items-center mt-0.5">
                          <View
                            className={`px-2 py-0.5 rounded-md mr-2 shrink-0 ${
                              trainer.status === 'Active' ? 'bg-green-100' : 'bg-gray-100'
                            }`}
                          >
                            <Text
                              className={`text-[10px] font-black uppercase tracking-widest ${
                                trainer.status === 'Active' ? 'text-green-600' : 'text-gray-500'
                              }`}
                            >
                              {trainer.status}
                            </Text>
                          </View>
                          <Text className="text-gray-400 font-medium text-xs flex-1" numberOfLines={1}>
                            {trainer.specialty}
                          </Text>
                        </View>
                      </View>
                      <ChevronRight color="#D1D5DB" size={20} className="shrink-0" />
                    </TouchableOpacity>
                  </FadeInView>
                ))
              )}
            </View>
          </FadeInView>

          {/* MY PROGRAMS */}
          <FadeInView
            delay={600}
            trigger={refreshKey}
            style={{ paddingHorizontal: 24, marginTop: 28 }}
            ready={!loading}
          >
            <View className="flex-row justify-between items-center mb-5">
              <Text className="text-2xl font-black text-gray-900 tracking-tight">My Programs</Text>
              <TouchableOpacity activeOpacity={0.85}
                onPress={() => navigation.navigate('Trainers')}
                className="flex-row items-center"
              >
                <Text className="text-[#FF5722] font-black text-xs mr-1 uppercase">Browse All</Text>
                <ChevronRight color="#FF5722" size={14} />
              </TouchableOpacity>
            </View>

            <View>
              {programsLoading ? (
                <ActivityIndicator color="#FF5722" />
              ) : myPrograms.length === 0 ? (
                <View className="py-5 items-center justify-center bg-gray-50 rounded-[32px] border border-dashed border-gray-200">
                  <View className="bg-white p-3 rounded-2xl mb-2">
                    <Play color="#D1D5DB" size={24} fill="#D1D5DB" />
                  </View>
                  <Text className="text-gray-400 font-bold text-xs">No active programs</Text>
                </View>
              ) : (
                myPrograms.map((prog, index) => (
                  <FadeInView
                    key={prog.id}
                    delay={650 + index * 80}
                    trigger={refreshKey}
                    ready={!loading}
                  >
                    <TouchableOpacity activeOpacity={0.85} 
                      onPress={() => navigation.navigate('VideoPlayer', { program: prog })}
                      className="bg-gray-900 rounded-[32px] p-6 mb-4 flex-row items-center shadow-xl shadow-black/20"
                    >
                      <View className="bg-[#FF5722] p-3 rounded-2xl mr-4 shrink-0">
                        <Play color="white" size={20} fill="white" />
                      </View>
                      <View className="flex-1 pr-3">
                        <Text className="text-white font-black text-base leading-tight mb-0.5" numberOfLines={2}>
                          {prog.title}
                        </Text>
                        <Text className="text-white/50 font-bold text-[10px] uppercase tracking-widest">
                          By {prog.trainer_profiles?.profiles?.first_name || 'Trainer'}
                        </Text>
                      </View>
                      <View className="bg-white/10 p-2 rounded-full shrink-0">
                        <ChevronRight color="white" size={16} />
                      </View>
                    </TouchableOpacity>
                  </FadeInView>
                ))
              )}
            </View>
          </FadeInView>

          {/* PERFORMANCE ANALYTICS & BODY WEIGHT LOGGER */}
          <FadeInView
            delay={700}
            trigger={refreshKey}
            style={{ paddingHorizontal: 24, marginTop: 28 }}
            ready={!loading}
          >
            <View className="flex-row items-center justify-between mb-5">
              <Text
                className="text-xl font-black text-gray-900 tracking-tight flex-1 mr-3"
                numberOfLines={1}
              >
                Analytics
              </Text>
              <TouchableOpacity activeOpacity={0.85}
                onPress={handleOpenAnalyticsOrUpgrade}
                className="flex-row items-center bg-orange-50 px-3 py-1.5 rounded-full border border-orange-100 shrink-0"
              >
                {!isPremium && <Lock color="#FF5722" size={11} />}
                <Text className="text-[#FF5722] font-black text-[11px] uppercase ml-1 mr-0.5">
                  {isPremium ? 'Open Hub' : 'Pro Hub'}
                </Text>
                <ChevronRight color="#FF5722" size={13} />
              </TouchableOpacity>
            </View>

            <View className="flex-row justify-between mb-3.5">
              <TouchableOpacity activeOpacity={0.85}
                onPress={handleOpenAnalyticsOrUpgrade}
                
                className="flex-1 bg-white p-5 rounded-[28px] border border-gray-100 shadow-xl shadow-gray-100/50 mr-2"
              >
                <View className="flex-row items-center justify-between mb-3">
                  <View className="bg-blue-500/10 p-3 rounded-2xl">
                    <TrendingUp color="#3B82F6" size={22} />
                  </View>
                  <View
                    className={`px-2 py-1 rounded-lg ${
                      isPremium ? 'bg-blue-50' : 'bg-orange-50'
                    }`}
                  >
                    <Text
                      className={`text-[9px] font-black uppercase tracking-widest ${
                        isPremium ? 'text-blue-600' : 'text-[#FF5722]'
                      }`}
                    >
                      {isPremium ? '6W Live' : 'Pro'}
                    </Text>
                  </View>
                </View>
                <Text className="text-xl font-black text-gray-900" numberOfLines={1}>
                  {sixWeekVolume.toLocaleString()} kg
                </Text>
                <Text className="text-gray-900 font-black text-xs mt-1">Volume Growth</Text>
                <Text className="text-gray-400 text-[10px] font-bold uppercase tracking-widest mt-0.5">
                  6-Week Tonnage
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleOpenAnalyticsOrUpgrade}
                activeOpacity={0.85}
                className="flex-1 bg-white p-5 rounded-[28px] border border-gray-100 shadow-xl shadow-gray-100/50 ml-2"
              >
                <View className="flex-row items-center justify-between mb-3">
                  <View className="bg-green-500/10 p-3 rounded-2xl">
                    <Activity color="#22C55E" size={22} />
                  </View>
                  <View
                    className={`px-2 py-1 rounded-lg ${
                      isPremium ? 'bg-green-50' : 'bg-orange-50'
                    }`}
                  >
                    <Text
                      className={`text-[9px] font-black uppercase tracking-widest ${
                        isPremium ? 'text-green-600' : 'text-[#FF5722]'
                      }`}
                    >
                      {isPremium ? '30D Score' : 'Pro'}
                    </Text>
                  </View>
                </View>
                <Text className="text-xl font-black text-gray-900">
                  {analytics?.consistencyScore ?? 0}%
                </Text>
                <Text className="text-gray-900 font-black text-xs mt-1">Consistency</Text>
                <Text className="text-gray-400 text-[10px] font-bold uppercase tracking-widest mt-0.5">
                  Monthly Target
                </Text>
              </TouchableOpacity>
            </View>

            {/* LOG BODY WEIGHT BUTTON (AVAILABLE TO ALL USERS) */}
            <TouchableOpacity
              onPress={openWeightLoggerModal}
              activeOpacity={0.85}
              className="bg-gray-900 rounded-[28px] p-5 flex-row items-center justify-between shadow-lg shadow-black/15"
            >
              <View className="flex-row items-center flex-1">
                <View className="bg-[#FF5722] p-3 rounded-2xl mr-4">
                  <Scale color="white" size={20} />
                </View>
                <View className="flex-1 pr-2">
                  <Text className="text-white font-black text-base">Log Body Weight</Text>
                  <Text className="text-white/60 font-bold text-[10px] uppercase tracking-wider mt-0.5" numberOfLines={1}>
                    {profile?.weight_kg ? `${profile.weight_kg} kg` : '-- kg'} • Auto TDEE
                  </Text>
                </View>
              </View>
              <View className="bg-white/15 px-3.5 py-2 rounded-xl flex-row items-center">
                <Plus color="white" size={14} />
                <Text className="text-white font-black text-[10px] uppercase tracking-widest ml-1">
                  Log
                </Text>
              </View>
            </TouchableOpacity>
          </FadeInView>

          {/* ADMOB BANNER */}
          <View className="px-6 mt-6">
            <AdBanner isPremium={isPremium} extraClass="mb-2" />
          </View>

          {/* ACCOUNT & DATA (GOOGLE PLAY MANDATORY DELETION) */}
          <FadeInView
            delay={800}
            trigger={refreshKey}
            style={{ paddingHorizontal: 24, marginTop: 20, marginBottom: 28 }}
            ready={!loading}
          >
            <Text className="text-gray-400 font-black text-[10px] uppercase tracking-[3px] mb-3 ml-1">
              Account & Data
            </Text>
            <View className="bg-gray-50 rounded-[28px] p-5 border border-gray-100">
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center flex-1 pr-3">
                  <View className="bg-red-500/10 p-3 rounded-2xl mr-3.5">
                    <Trash2 color="#EF4444" size={18} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-gray-900 font-black text-sm">Delete Account</Text>
                    <Text className="text-gray-400 font-medium text-xs mt-0.5">
                      Permanently erase your account, workouts, and personal data.
                    </Text>
                  </View>
                </View>
                <TouchableOpacity activeOpacity={0.85}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    setDeleteConfirmText('');
                    setShowDeleteAccountModal(true);
                  }}
                  className="bg-red-50 border border-red-200 px-4 py-2.5 rounded-xl"
                >
                  <Text className="text-red-600 font-black text-[10px] uppercase tracking-widest">
                    Delete
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </FadeInView>

          {/* FOOTER LINKS */}
          <FadeInView delay={900} trigger={refreshKey} ready={!loading}>
            <View className="pb-6 items-center">
              <View className="flex-row items-center justify-center mb-3">
                <TouchableOpacity activeOpacity={0.85} 
                  onPress={() => safeOpenUrl('https://gymgo.milanwebportal.com/privacy.html')}
                  className="mx-4"
                >
                  <Text className="text-gray-900 font-black text-xs uppercase tracking-widest">
                    Privacy
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity activeOpacity={0.85}
                  onPress={() => safeOpenUrl('https://gymgo.milanwebportal.com/terms.html')}
                  className="mx-4"
                >
                  <Text className="text-gray-900 font-black text-xs uppercase tracking-widest">
                    Terms
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity activeOpacity={0.85} 
                  onPress={() => safeOpenUrl('https://gymgo.milanwebportal.com/support.html')}
                  className="mx-4"
                >
                  <Text className="text-gray-900 font-black text-xs uppercase tracking-widest">
                    Support
                  </Text>
                </TouchableOpacity>
              </View>

              <View className="items-center">
                <Text className="text-gray-400 font-bold text-[10px] mb-1">Version 1.0.2</Text>
                <Text className="text-gray-400 font-bold text-[10px]">
                  Copyright 2026 milanwebportal.com
                </Text>
              </View>
            </View>
          </FadeInView>
        </ScrollView>
      )}

      {/* PRO PERFORMANCE ANALYTICS MODAL */}
      <Modal
        visible={showAnalyticsModal}
        animationType="slide"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => setShowAnalyticsModal(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: '#FFFFFF',
            paddingTop: insets.top,
            paddingBottom: insets.bottom,
          }}
        >
          <View className="flex-1 bg-gray-50">
          <View className="bg-white px-6 py-4 border-b border-gray-100 flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <View className="flex-row items-center">
                <BarChart3 color="#FF5722" size={16} />
                <Text className="text-[#FF5722] font-black text-[10px] uppercase tracking-[2px] ml-1.5">
                  Pro Performance Lab
                </Text>
              </View>
              <Text className="text-2xl font-black text-gray-900 tracking-tight mt-0.5" numberOfLines={1}>
                Analytics & Recovery
              </Text>
            </View>
            <TouchableOpacity activeOpacity={0.85}
              onPress={() => setShowAnalyticsModal(false)}
              className="bg-gray-100 p-3 rounded-2xl shrink-0"
            >
              <X color="#111827" size={20} />
            </TouchableOpacity>
          </View>

          <ScrollView
            className="flex-1 px-5"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingTop: 18, paddingBottom: 36 }}
          >
            {/* SUMMARY KPI ROW */}
            <View className="flex-row justify-between mb-5">
              <View className="flex-1 bg-white rounded-2xl p-4 border border-gray-100 mr-1.5">
                <Text className="text-gray-400 font-black text-[9px] uppercase tracking-widest">
                  6W Tonnage
                </Text>
                <Text className="text-gray-900 font-black text-base mt-1" numberOfLines={1}>
                  {sixWeekVolume.toLocaleString()} kg
                </Text>
              </View>
              <View className="flex-1 bg-white rounded-2xl p-4 border border-gray-100 mx-1.5">
                <Text className="text-gray-400 font-black text-[9px] uppercase tracking-widest">
                  Consistency
                </Text>
                <Text className="text-gray-900 font-black text-base mt-1">
                  {analytics?.consistencyScore ?? 0}%
                </Text>
              </View>
              <View className="flex-1 bg-white rounded-2xl p-4 border border-gray-100 ml-1.5">
                <Text className="text-gray-400 font-black text-[9px] uppercase tracking-widest">
                  Active Streak
                </Text>
                <Text className="text-gray-900 font-black text-base mt-1">
                  {analytics?.streakDays ?? 0} days
                </Text>
              </View>
            </View>

            {/* 1. 6-WEEK VOLUME GROWTH BAR CHART */}
            <View className="bg-white rounded-[28px] p-5 border border-gray-100 mb-5 overflow-hidden">
              <View className="flex-row items-center justify-between mb-3">
                <View className="flex-1 pr-2">
                  <Text className="text-gray-900 font-black text-lg tracking-tight" numberOfLines={1}>
                    6-Week Volume Growth
                  </Text>
                  <Text className="text-gray-400 font-bold text-[10px] uppercase tracking-widest mt-0.5">
                    Weekly Working Load (kg)
                  </Text>
                </View>
                <View className="bg-orange-50 px-3 py-1.5 rounded-xl shrink-0">
                  <Text className="text-[#FF5722] font-black text-[10px] uppercase tracking-widest">
                    {stats.workouts} Sessions
                  </Text>
                </View>
              </View>

              <View className="items-center overflow-hidden">
                <BarChart
                  data={{
                    labels: safeVolumeLabels,
                    datasets: [{ data: safeVolumeValues }],
                  }}
                  width={chartWidth}
                  height={205}
                  fromZero
                  yAxisLabel=""
                  yAxisSuffix=""
                  chartConfig={volumeChartConfig}
                  style={{ borderRadius: 16, marginLeft: -8 }}
                />
              </View>

              {sixWeekVolume === 0 && (
                <Text className="text-gray-400 font-medium text-xs text-center mt-2">
                  Complete workouts with logged sets to populate weekly tonnage bars.
                </Text>
              )}
            </View>

            {/* 2. BODY WEIGHT TREND CHART */}
            <View className="bg-white rounded-[28px] p-5 border border-gray-100 mb-5 overflow-hidden">
              <View className="flex-row items-center justify-between mb-3">
                <View className="flex-1 pr-2">
                  <Text className="text-gray-900 font-black text-lg tracking-tight">
                    Body Weight Trend
                  </Text>
                  <Text className="text-gray-400 font-bold text-[10px] uppercase tracking-widest mt-0.5">
                    Recent Check-In Trajectory
                  </Text>
                </View>
                <TouchableOpacity activeOpacity={0.85} 
                  onPress={() => {
                    setShowAnalyticsModal(false);
                    setTimeout(() => {
                      openWeightLoggerModal();
                    }, 220);
                  }}
                  className="bg-blue-50 px-3 py-2 rounded-xl flex-row items-center"
                >
                  <Plus color="#2563EB" size={12} />
                  <Text className="text-blue-600 font-black text-[10px] uppercase tracking-widest ml-1">
                    Log Weight
                  </Text>
                </TouchableOpacity>
              </View>

              {hasWeightTrendChart ? (
                <View>
                  <View className="flex-row items-center mb-3 bg-gray-50 rounded-2xl p-3 justify-between">
                    <View>
                      <Text className="text-gray-400 font-black text-[9px] uppercase tracking-widest">
                        Start
                      </Text>
                      <Text className="text-gray-900 font-black text-sm mt-0.5">
                        {rawWeightPairs[0].value} kg
                      </Text>
                    </View>
                    <View>
                      <Text className="text-gray-400 font-black text-[9px] uppercase tracking-widest">
                        Latest
                      </Text>
                      <Text className="text-gray-900 font-black text-sm mt-0.5">
                        {rawWeightPairs[rawWeightPairs.length - 1].value} kg
                      </Text>
                    </View>
                    <View>
                      <Text className="text-gray-400 font-black text-[9px] uppercase tracking-widest">
                        Net Change
                      </Text>
                      <Text
                        className={`font-black text-sm mt-0.5 ${
                          weightDelta > 0
                            ? 'text-blue-600'
                            : weightDelta < 0
                            ? 'text-green-600'
                            : 'text-gray-700'
                        }`}
                      >
                        {weightDelta > 0 ? `+${weightDelta}` : weightDelta} kg
                      </Text>
                    </View>
                  </View>

                  <View className="items-center overflow-hidden">
                    <LineChart
                      data={{
                        labels: rawWeightPairs.map((pt) => pt.label),
                        datasets: [
                          {
                            data: rawWeightPairs.map((pt) => pt.value),
                            strokeWidth: 3,
                          },
                        ],
                      }}
                      width={chartWidth}
                      height={195}
                      yAxisLabel=""
                      yAxisSuffix=" kg"
                      bezier={rawWeightPairs.length >= 3}
                      chartConfig={weightChartConfig}
                      style={{ borderRadius: 16, marginLeft: -8 }}
                    />
                  </View>
                </View>
              ) : (
                <View className="bg-gray-50 rounded-2xl p-5 items-center border border-dashed border-gray-200">
                  <Scale color="#94A3B8" size={26} />
                  <Text className="text-gray-900 font-black text-base mt-2">
                    Baseline:{' '}
                    {rawWeightPairs[0]?.value
                      ? `${rawWeightPairs[0].value} kg`
                      : profile?.weight_kg
                      ? `${profile.weight_kg} kg`
                      : '-- kg'}
                  </Text>
                  <Text className="text-gray-500 font-medium text-xs text-center mt-1.5 leading-5">
                    Log at least 2 body weight check-ins to unlock your trend curve and adaptive TDEE calibration.
                  </Text>
                </View>
              )}
            </View>

            {/* 3. ESTIMATED 1RM STRENGTH LEADERBOARD */}
            <View className="bg-white rounded-[28px] p-5 border border-gray-100 mb-5">
              <View className="flex-row items-center justify-between mb-4">
                <View className="flex-1 pr-2">
                  <Text className="text-gray-900 font-black text-lg tracking-tight" numberOfLines={1}>
                    Estimated 1RM Leaderboard
                  </Text>
                  <Text className="text-gray-400 font-bold text-[10px] uppercase tracking-widest mt-0.5">
                    Top 5 Lifts
                  </Text>
                </View>
                <View className="bg-amber-50 p-2.5 rounded-xl shrink-0">
                  <Award color="#F59E0B" size={18} />
                </View>
              </View>

              {topPRs.length === 0 ? (
                <View className="bg-gray-50 rounded-2xl p-5 items-center border border-dashed border-gray-200">
                  <Text className="text-gray-500 font-medium text-xs text-center">
                    Log weighted working sets during your workouts to rank your top strength PRs.
                  </Text>
                </View>
              ) : (
                topPRs.map((lift, idx) => (
                  <View
                    key={`${lift.name}-${idx}`}
                    className={`flex-row items-center justify-between py-3.5 ${
                      idx < topPRs.length - 1 ? 'border-b border-gray-100' : ''
                    }`}
                  >
                    <View className="flex-row items-center flex-1 pr-3">
                      <View
                        className={`w-8 h-8 rounded-xl items-center justify-center mr-3 ${
                          idx === 0 ? 'bg-[#FF5722]' : 'bg-gray-100'
                        }`}
                      >
                        <Text
                          className={`font-black text-xs ${
                            idx === 0 ? 'text-white' : 'text-gray-600'
                          }`}
                        >
                          #{idx + 1}
                        </Text>
                      </View>
                      <View className="flex-1">
                        <Text className="text-gray-900 font-black text-sm" numberOfLines={1}>
                          {lift.name}
                        </Text>
                        <Text className="text-gray-400 font-bold text-[11px] mt-0.5">
                          {lift.bestWeight} kg x {lift.bestReps}
                        </Text>
                      </View>
                    </View>

                    <View className="bg-gray-900 px-3 py-2 rounded-xl items-end">
                      <Text className="text-white/60 font-black text-[8px] uppercase tracking-widest">
                        Est. 1RM
                      </Text>
                      <Text className="text-white font-black text-xs mt-0.5">
                        {lift.est1RM} kg
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </View>

            {/* 4. 96-HOUR MUSCLE RECOVERY MAP */}
            <View className="bg-white rounded-[28px] p-5 border border-gray-100">
              <Text className="text-gray-900 font-black text-lg tracking-tight">
                96-Hour Muscle Recovery Map
              </Text>
              <Text className="text-gray-400 font-bold text-[10px] uppercase tracking-widest mt-0.5 mb-4">
                Readiness Across All 10 Muscle Groups
              </Text>

              <View className="flex-row items-center justify-between bg-gray-50 rounded-2xl px-3.5 py-2.5 mb-4">
                <View className="flex-row items-center">
                  <View
                    style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#10B981' }}
                  />
                  <Text className="text-gray-600 font-bold text-[10px] ml-1.5">
                    Ready 80%+
                  </Text>
                </View>
                <View className="flex-row items-center">
                  <View
                    style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#F59E0B' }}
                  />
                  <Text className="text-gray-600 font-bold text-[10px] ml-1.5">
                    Mid 65-79%
                  </Text>
                </View>
                <View className="flex-row items-center">
                  <View
                    style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#F43F5E' }}
                  />
                  <Text className="text-gray-600 font-bold text-[10px] ml-1.5">
                    Low &lt;65%
                  </Text>
                </View>
              </View>

              {RECOVERY_MUSCLE_LIST.map((muscle, idx) => {
                const rawPct = Number(muscleRecovery?.[muscle.key] ?? 100);
                const pct = Number.isFinite(rawPct)
                  ? Math.max(0, Math.min(100, Math.round(rawPct)))
                  : 100;
                const meta = getRecoveryMeta(pct);

                return (
                  <View
                    key={muscle.key}
                    className={idx < RECOVERY_MUSCLE_LIST.length - 1 ? 'mb-3.5' : ''}
                  >
                    <View className="flex-row items-center justify-between mb-1.5">
                      <Text className="text-gray-900 font-black text-xs uppercase tracking-wider">
                        {muscle.label}
                      </Text>
                      <View className="flex-row items-center">
                        <View
                          style={{ backgroundColor: meta.badgeBg }}
                          className="px-2 py-0.5 rounded-md mr-2"
                        >
                          <Text
                            style={{ color: meta.badgeText }}
                            className="font-black text-[9px] uppercase tracking-widest"
                          >
                            {meta.status}
                          </Text>
                        </View>
                        <Text className="text-gray-900 font-black text-xs w-10 text-right">
                          {pct}%
                        </Text>
                      </View>
                    </View>
                    <View className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                      <View
                        style={{
                          width: `${pct}%`,
                          height: '100%',
                          backgroundColor: meta.barColor,
                          borderRadius: 999,
                        }}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          </ScrollView>
          </View>
        </View>
      </Modal>

      {/* QUICK BODY WEIGHT LOGGER MODAL */}
      <Modal
        visible={showWeightModal}
        animationType="fade"
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => setShowWeightModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          className="flex-1 bg-black/60 justify-center items-center px-6"
        >
          <View className="bg-white w-full rounded-[32px] p-7 shadow-2xl shadow-black">
            <View className="flex-row items-center justify-between mb-5">
              <View className="flex-row items-center">
                <View className="bg-orange-500/10 p-3 rounded-2xl mr-3">
                  <Scale color="#FF5722" size={22} />
                </View>
                <View>
                  <Text className="text-xl font-black text-gray-900">Log Body Weight</Text>
                  <Text className="text-gray-400 font-bold text-[10px] uppercase tracking-widest">
                    Today ({getTodayDateString()})
                  </Text>
                </View>
              </View>
              <TouchableOpacity activeOpacity={0.85}
                onPress={() => setShowWeightModal(false)}
                className="bg-gray-100 p-2.5 rounded-full"
              >
                <X color="#6B7280" size={18} />
              </TouchableOpacity>
            </View>

            <View className="mb-4">
              <Text className="text-gray-400 text-[10px] font-black uppercase tracking-widest mb-2 ml-1">
                Weight (kg)
              </Text>
              <TextInput
                value={weightInput}
                onChangeText={setWeightInput}
                placeholder="e.g. 78.5"
                placeholderTextColor="#CBD5E1"
                keyboardType="decimal-pad"
                className="bg-gray-50 p-4 rounded-2xl border border-gray-100 font-black text-xl text-gray-900"
              />
            </View>

            <View className="mb-6">
              <Text className="text-gray-400 text-[10px] font-black uppercase tracking-widest mb-2 ml-1">
                Note (Optional)
              </Text>
              <TextInput
                value={weightNotes}
                onChangeText={setWeightNotes}
                placeholder="Morning fasted check-in"
                placeholderTextColor="#CBD5E1"
                className="bg-gray-50 p-3.5 rounded-2xl border border-gray-100 font-bold text-sm text-gray-900"
              />
            </View>

            <View className="flex-row">
              <TouchableOpacity activeOpacity={0.85} 
                onPress={() => setShowWeightModal(false)}
                className="flex-1 bg-gray-100 py-4 rounded-2xl items-center mr-2"
              >
                <Text className="text-gray-600 font-black">Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity activeOpacity={0.85}
                onPress={handleLogBodyWeight}
                disabled={savingWeight}
                className="flex-1 bg-[#FF5722] py-4 rounded-2xl items-center justify-center shadow-lg shadow-orange-500/30 ml-2"
              >
                {savingWeight ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text className="text-white font-black">Save Weight</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* EDIT PROFILE MODAL WITH GALLERY AVATAR UPLOAD */}
      <Modal
        visible={showEditModal}
        animationType="fade"
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => setShowEditModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          className="flex-1 bg-black/60 justify-end"
        >
          <Animated.View
            style={{
              transform: [{ translateY: editSlideAnim }],
              paddingBottom: Math.max(insets.bottom, 12) + 12,
            }}
            className="bg-white rounded-t-[40px] pt-8 px-8 h-[88%] shadow-2xl shadow-black overflow-visible"
          >
            <View
              style={{
                position: 'absolute',
                bottom: -500,
                left: 0,
                right: 0,
                height: 500,
                backgroundColor: 'white',
              }}
            />

            <View className="flex-row justify-between items-center mb-6">
              <Text className="text-2xl font-black text-gray-900 tracking-tight">Edit Profile</Text>
              <TouchableOpacity activeOpacity={0.85} 
                onPress={() => setShowEditModal(false)}
                className="bg-gray-100 p-2 rounded-full"
              >
                <X color="#6B7280" size={20} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
              {/* LIVE AVATAR PREVIEW & GALLERY PICKER */}
              <View className="items-center mb-6 bg-gray-50 rounded-[28px] p-5 border border-gray-100">
                <View className="w-24 h-24 rounded-[32px] bg-white overflow-hidden border-2 border-white shadow-md items-center justify-center mb-4">
                  {editData.avatar_url && !avatarLoadFailed ? (
                    <Image
                      source={{ uri: editData.avatar_url }}
                      className="w-full h-full"
                      onError={() => setAvatarLoadFailed(true)}
                    />
                  ) : (
                    <User color="#CBD5E1" size={44} />
                  )}
                </View>

                <TouchableOpacity activeOpacity={0.85}
                  onPress={handlePickAvatar}
                  disabled={uploadingAvatar}
                  className="bg-gray-900 px-5 py-3.5 rounded-2xl flex-row items-center justify-center w-full"
                >
                  {uploadingAvatar ? (
                    <ActivityIndicator color="white" size="small" />
                  ) : (
                    <>
                      <Camera color="white" size={18} />
                      <Text className="text-white font-black text-xs uppercase tracking-widest ml-2.5">
                        Change Photo
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>

              <View className="mb-5">
                <Text className="text-gray-400 text-[10px] font-black uppercase mb-2 ml-1">
                  First Name
                </Text>
                <TextInput
                  value={editData.first_name}
                  onChangeText={(val) => setEditData({ ...editData, first_name: val })}
                  placeholder="Enter first name"
                  placeholderTextColor="#CBD5E1"
                  className="bg-gray-50 p-4 rounded-2xl border border-gray-100 font-bold text-gray-900"
                />
              </View>

              <View className="mb-5">
                <Text className="text-gray-400 text-[10px] font-black uppercase mb-2 ml-1">
                  Last Name
                </Text>
                <TextInput
                  value={editData.last_name}
                  onChangeText={(val) => setEditData({ ...editData, last_name: val })}
                  placeholder="Enter last name"
                  placeholderTextColor="#CBD5E1"
                  className="bg-gray-50 p-4 rounded-2xl border border-gray-100 font-bold text-gray-900"
                />
              </View>

              <View className="flex-row mb-5">
                <View className="flex-1 mr-2">
                  <Text className="text-gray-400 text-[10px] font-black uppercase mb-2 ml-1">
                    Height (cm)
                  </Text>
                  <TextInput
                    value={editData.height_cm}
                    onChangeText={(val) => setEditData({ ...editData, height_cm: val })}
                    placeholder="cm"
                    placeholderTextColor="#CBD5E1"
                    keyboardType="numeric"
                    className="bg-gray-50 p-4 rounded-2xl border border-gray-100 font-bold text-gray-900"
                  />
                </View>
                <View className="flex-1 ml-2">
                  <Text className="text-gray-400 text-[10px] font-black uppercase mb-2 ml-1">
                    Weight (kg)
                  </Text>
                  <TextInput
                    value={editData.weight_kg}
                    onChangeText={(val) => setEditData({ ...editData, weight_kg: val })}
                    placeholder="kg"
                    placeholderTextColor="#CBD5E1"
                    keyboardType="numeric"
                    className="bg-gray-50 p-4 rounded-2xl border border-gray-100 font-bold text-gray-900"
                  />
                </View>
              </View>

              <View className="mb-2">
                <Text className="text-gray-400 text-[10px] font-black uppercase mb-2 ml-1">
                  Avatar URL (Optional)
                </Text>
                <TextInput
                  value={editData.avatar_url}
                  onChangeText={(val) => setEditData({ ...editData, avatar_url: val })}
                  placeholder="https://..."
                  placeholderTextColor="#CBD5E1"
                  autoCapitalize="none"
                  autoCorrect={false}
                  className="bg-gray-50 p-4 rounded-2xl border border-gray-100 font-bold text-gray-900"
                />
              </View>
            </ScrollView>

            <TouchableOpacity activeOpacity={0.85} 
              className="bg-[#FF5722] py-5 rounded-3xl items-center shadow-lg shadow-orange-500/40 mt-5 flex-row justify-center"
              onPress={handleUpdateProfile}
              disabled={updating || uploadingAvatar}
            >
              {updating ? (
                <ActivityIndicator color="white" />
              ) : (
                <>
                  <Save color="white" size={20} />
                  <Text className="text-white text-xl font-black ml-2">Save Changes</Text>
                </>
              )}
            </TouchableOpacity>
          </Animated.View>
        </KeyboardAvoidingView>
      </Modal>

      {/* SIGN OUT MODAL */}
      <Modal
        visible={showSignOutModal}
        animationType="fade"
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => setShowSignOutModal(false)}
      >
        <View className="flex-1 bg-black/60 justify-center items-center px-6">
          <View className="bg-white w-full rounded-[32px] p-8 items-center shadow-2xl shadow-black">
            <View className="bg-red-50 p-4 rounded-full mb-4">
              <LogOut color="#EF4444" size={32} />
            </View>
            <Text className="text-2xl font-black text-gray-900 text-center mb-2">Sign Out</Text>
            <Text className="text-gray-500 text-center mb-8 font-medium">
              Are you sure you want to exit? Your progress will be saved.
            </Text>

            <View className="flex-row w-full">
              <TouchableOpacity activeOpacity={0.85}
                onPress={() => setShowSignOutModal(false)}
                className="flex-1 bg-gray-100 py-4 rounded-2xl items-center mr-2"
              >
                <Text className="text-gray-600 font-black">Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity activeOpacity={0.85} 
                onPress={handleSignOut}
                className="flex-1 bg-red-500 py-4 rounded-2xl items-center shadow-lg shadow-red-500/30 ml-2"
              >
                <Text className="text-white font-black">Sign Out</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* TWO-STEP DELETE ACCOUNT CONFIRMATION MODAL */}
      <Modal
        visible={showDeleteAccountModal}
        animationType="fade"
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => {
          if (!deletingAccount) {
            setShowDeleteAccountModal(false);
            setDeleteConfirmText('');
          }
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          className="flex-1 bg-black/70 justify-center items-center px-6"
        >
          <View className="bg-white w-full rounded-[32px] p-7 shadow-2xl shadow-black">
            <View className="items-center mb-5">
              <View className="bg-red-50 p-4 rounded-full mb-3">
                <ShieldAlert color="#EF4444" size={32} />
              </View>
              <Text className="text-2xl font-black text-gray-900 text-center">
                Delete Account Permanently
              </Text>
              <Text className="text-gray-500 text-xs text-center mt-2 leading-5 font-medium">
                This action is irreversible. Your profile, workout sessions, personal records, nutrition logs, and body measurements will be permanently deleted.
              </Text>
            </View>

            <View className="bg-red-50/70 border border-red-100 rounded-2xl p-4 mb-6">
              <Text className="text-red-700 font-black text-[10px] uppercase tracking-widest mb-2">
                Type DELETE to confirm permanent removal
              </Text>
              <TextInput
                value={deleteConfirmText}
                onChangeText={setDeleteConfirmText}
                placeholder="Type DELETE"
                placeholderTextColor="#FCA5A5"
                autoCapitalize="characters"
                autoCorrect={false}
                editable={!deletingAccount}
                className="bg-white border border-red-200 rounded-xl px-4 py-3.5 font-black text-base text-gray-900 tracking-widest"
              />
            </View>

            <View className="flex-row">
              <TouchableOpacity activeOpacity={0.85}
                onPress={() => {
                  setShowDeleteAccountModal(false);
                  setDeleteConfirmText('');
                }}
                disabled={deletingAccount}
                className="flex-1 bg-gray-100 py-4 rounded-2xl items-center justify-center mr-2"
              >
                <Text className="text-gray-700 font-black text-xs uppercase tracking-widest">
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity activeOpacity={0.85} 
                onPress={handleDeleteAccount}
                disabled={deleteConfirmText.trim() !== 'DELETE' || deletingAccount}
                className={`flex-1 py-4 rounded-2xl items-center justify-center ml-2 ${
                  deleteConfirmText.trim() === 'DELETE'
                    ? 'bg-red-600 shadow-lg shadow-red-500/30'
                    : 'bg-gray-200'
                }`}
              >
                {deletingAccount ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text
                    className={`font-black text-xs uppercase tracking-widest ${
                      deleteConfirmText.trim() === 'DELETE' ? 'text-white' : 'text-gray-400'
                    }`}
                  >
                    Delete
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* SHARED SOUNDTRACK MODAL */}
      <SoundtrackModal visible={showMusicModal} onClose={() => setShowMusicModal(false)} />
    </SafeAreaView>
  );
}
