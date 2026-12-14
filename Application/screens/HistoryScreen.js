import React, { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Modal,
  ScrollView,
  useWindowDimensions,
  RefreshControl,
  Platform,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTopInset } from '../components/OfflineBanner';
import MainHeader from '../components/MainHeader';
import {
  Calendar,
  ChevronRight,
  Dumbbell,
  X,
  Crown,
  Flame,
  Timer,
  Trash2,
  Smile,
  Meh,
  Frown,
  Trophy,
} from 'lucide-react-native';
import { supabase, getAuthenticatedUser } from '../supabaseClient';
import { format, subDays, startOfDay, endOfDay, isSameDay, subYears, isValid } from 'date-fns';

const safeFormatDate = (val, fmt, fallback = '--') => {
  if (!val) return fallback;
  const d = new Date(val);
  return isValid(d) ? format(d, fmt) : fallback;
};
import { useFocusEffect, useScrollToTop } from '@react-navigation/native';
import AdBanner from '../components/AdBanner';
import FadeInView from '../components/FadeInView';
import SoundtrackModal from '../components/SoundtrackModal';
import { triggerTabLoadHaptic, triggerRefreshHaptic } from '../utils/haptics';
import { safeOpenUrl } from '../utils/linking';
import {
  readOfflineCache,
  writeOfflineCache,
  writeEntitlementCache,
} from '../services/offlineCache';
import {
  enqueueOfflineAction,
  getPendingOverlay,
  flushOfflineQueue,
  isOfflineId,
} from '../services/offlineQueue';
import {
  isNetworkError,
  onOfflineSyncComplete,
  useNetworkStore,
} from '../services/networkService';

const SUPPORT_URL = 'https://gymgo.milanwebportal.com/support.html';

function quick1RM(weightKg, reps) {
  const w = Number(weightKg) || 0;
  const r = Number(reps) || 0;
  if (w <= 0 || r <= 0) return 0;
  if (r === 1) return w;
  return Math.round(w * (1 + r / 30) * 2) / 2;
}

export default function HistoryScreen({ navigation }) {
  const { width: screenWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const topInset = useTopInset();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedSession, setSelectedSession] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isPremium, setIsPremium] = useState(false);
  const [stats, setStats] = useState({ today: 0, week: 0, month: 0 });
  const [heatmapData, setHeatmapData] = useState([]);
  const [selectedDay, setSelectedDay] = useState(null);
  const [hasHiddenSessions, setHasHiddenSessions] = useState(false);
  const [showMusicModal, setShowMusicModal] = useState(false);

  const SQUARE_SIZE = 12;
  const GAP = 2;
  const HORIZONTAL_PADDING = 48;
  const availableWidth = Math.max(200, screenWidth - HORIZONTAL_PADDING);
  const maxWeeks = Math.floor(availableWidth / (SQUARE_SIZE + GAP));

  const [listRefreshKey, setListRefreshKey] = useState(0);
  const [headerRefreshKey, setHeaderRefreshKey] = useState(0);
  const listRef = useRef(null);
  const pendingScrollTopRef = useRef(false);
  useScrollToTop(listRef);
  const isFocusedRef = useRef(false);
  const hasLoadedOnceRef = useRef(false);
  const lastFetchAtRef = useRef(0);
  const pageSize = 15;

  const computeSummaryFromHeatmap = (items) => {
    const now = new Date();
    const todayStartMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const weekStartMs = subDays(now, 7).getTime();
    const monthStartMs = subDays(now, 30).getTime();

    let todayCount = 0;
    let weekCount = 0;
    let monthCount = 0;
    let olderThanSevenDays = false;

    for (let i = 0; i < (items || []).length; i += 1) {
      const ts = new Date(items[i].started_at).getTime();
      if (!Number.isFinite(ts)) continue;
      if (ts >= todayStartMs) todayCount += 1;
      if (ts >= weekStartMs) weekCount += 1;
      else olderThanSevenDays = true;
      if (ts >= monthStartMs) monthCount += 1;
    }

    return {
      stats: { today: todayCount, week: weekCount, month: monthCount },
      olderThanSevenDays,
    };
  };

  const fetchProfileAndHistory = async (pageToFetch = 0, isRefresh = false, dayFilter = selectedDay) => {
    if (pageToFetch > 0 && loadingMore) return;
    if (pageToFetch > 0) setLoadingMore(true);
    try {
      const user = await getAuthenticatedUser();
      if (!user) {
        setLoading(false);
        return;
      }

      const overlayBefore = await getPendingOverlay(user.id);
      const cachedHistory = pageToFetch === 0 ? await readOfflineCache(user.id, 'history') : null;

      const applyCachedSnapshot = (cached, overlay) => {
        if (!cached) return false;
        const baseList = (cached.history || []).filter((s) => !overlay.deletedSessionIds.has(s.id));
        const pendingForFilter = dayFilter?.day
          ? overlay.pendingWorkouts.filter(
              (w) => w.started_at && isSameDay(new Date(w.started_at), dayFilter.day)
            )
          : overlay.pendingWorkouts;
        const baseForFilter = dayFilter?.day
          ? baseList.filter((w) => w.started_at && isSameDay(new Date(w.started_at), dayFilter.day))
          : baseList;
        const mergedList = [...pendingForFilter, ...baseForFilter];
        const mergedHeatmap = [
          ...overlay.pendingWorkouts.map((w) => ({ started_at: w.started_at })),
          ...(cached.heatmapData || []),
        ];
        const summary = computeSummaryFromHeatmap(mergedHeatmap);

        setIsPremium(Boolean(cached.isPremium));
        setStats(summary.stats);
        setHasHiddenSessions(summary.olderThanSevenDays);
        setHeatmapData(mergedHeatmap);
        setHistory(mergedList);
        setTotalPages(1);
        setPage(0);
        return true;
      };

      if (pageToFetch === 0 && !hasLoadedOnceRef.current) {
        const hydrated = applyCachedSnapshot(cachedHistory, overlayBefore);
        if (hydrated) {
          setLoading(false);
          hasLoadedOnceRef.current = true;
        } else {
          setLoading(true);
        }
      }

      if (!useNetworkStore.getState().isOnline) {
        if (pageToFetch === 0) {
          if (!applyCachedSnapshot(cachedHistory, overlayBefore)) {
            const pendingList = dayFilter?.day
              ? overlayBefore.pendingWorkouts.filter(
                  (w) => w.started_at && isSameDay(new Date(w.started_at), dayFilter.day)
                )
              : overlayBefore.pendingWorkouts;
            const pendingHeat = overlayBefore.pendingWorkouts.map((w) => ({
              started_at: w.started_at,
            }));
            const summary = computeSummaryFromHeatmap(pendingHeat);
            setStats(summary.stats);
            setHeatmapData(pendingHeat);
            setHistory(pendingList);
          }
        }
        return;
      }

      let freshStats = stats;
      let freshHeatmap = heatmapData;
      let freshIsPremium = isPremium;

      if (pageToFetch === 0 || isRefresh) {
        const now = new Date();
        const heatmapLimit = subYears(now, 1).toISOString();

        const [profileRes, heatmapRes] = await Promise.all([
          supabase.from('profiles').select('is_premium, role').eq('id', user.id).single(),
          supabase
            .from('workout_sessions')
            .select('started_at')
            .eq('user_id', user.id)
            .gte('started_at', heatmapLimit),
        ]);

        if (profileRes.error && isNetworkError(profileRes.error)) {
          throw profileRes.error;
        }

        if (profileRes.data) {
          freshIsPremium = Boolean(
            profileRes.data.is_premium ||
              profileRes.data.role === 'trainer' ||
              profileRes.data.role === 'admin'
          );
        }

        freshHeatmap = heatmapRes.data || [];
      }

      const sevenDaysAgo = subDays(new Date(), 7).toISOString();
      const twoYearAgo = subDays(new Date(), 730).toISOString();
      const activeLimit = freshIsPremium ? twoYearAgo : sevenDaysAgo;

      let query = supabase
        .from('workout_sessions')
        .select(
          `
          id,
          started_at,
          completed_at,
          duration_seconds,
          calories_burned,
          feeling,
          notes,
          status,
          workouts (name),
          workout_session_exercises (
            id,
            exercises (name),
            exercise_sets (weight_kg, reps_completed)
          )
        `,
          { count: 'exact' }
        )
        .eq('user_id', user.id);

      if (dayFilter?.day) {
        const dayStartIso = startOfDay(dayFilter.day).toISOString();
        const effectiveStartIso =
          !freshIsPremium && dayStartIso < activeLimit ? activeLimit : dayStartIso;
        query = query
          .gte('started_at', effectiveStartIso)
          .lte('started_at', endOfDay(dayFilter.day).toISOString());
      } else {
        query = query.gte('started_at', activeLimit);
      }

      const { data, count, error: historyError } = await query
        .order('started_at', { ascending: false })
        .order('created_at', { ascending: false })
        .range(pageToFetch * pageSize, (pageToFetch + 1) * pageSize - 1);

      if (historyError) throw historyError;

      const overlay = await getPendingOverlay(user.id);
      const serverPageItems = (data || []).filter((s) => !overlay.deletedSessionIds.has(s.id));

      if (pageToFetch === 0 || isRefresh) {
        const pendingForFilter = dayFilter?.day
          ? overlay.pendingWorkouts.filter(
              (w) => w.started_at && isSameDay(new Date(w.started_at), dayFilter.day)
            )
          : overlay.pendingWorkouts;

        const mergedHeatmap = [
          ...overlay.pendingWorkouts.map((w) => ({ started_at: w.started_at })),
          ...freshHeatmap,
        ];
        const summary = computeSummaryFromHeatmap(mergedHeatmap);
        freshStats = summary.stats;

        setIsPremium(freshIsPremium);
        setStats(freshStats);
        setHasHiddenSessions(summary.olderThanSevenDays);
        setHeatmapData(mergedHeatmap);
        setTotalPages(Math.ceil((count || 0) / pageSize));
        setHistory([...pendingForFilter, ...serverPageItems]);
        setPage(0);

        if (!dayFilter?.day) {
          writeOfflineCache(user.id, 'history', {
            isPremium: freshIsPremium,
            heatmapData: freshHeatmap,
            history: serverPageItems,
          }).catch(() => {});
          writeEntitlementCache(user.id, { isPremium: freshIsPremium }).catch(() => {});
        }

        if (!hasLoadedOnceRef.current || isRefresh) {
          setHeaderRefreshKey((prev) => prev + 1);
          setListRefreshKey((prev) => prev + 1);
        }
      } else {
        setHistory((prev) => {
          const seen = new Set(prev.map((item) => item.id));
          const uniqueNext = serverPageItems.filter((item) => !seen.has(item.id));
          return [...prev, ...uniqueNext];
        });
        setPage(pageToFetch);
      }
    } catch (e) {
      if (__DEV__) console.error('History fetch error:', e);
    } finally {
      setLoading(false);
      setLoadingMore(false);
      setRefreshing(false);
      lastFetchAtRef.current = Date.now();
      hasLoadedOnceRef.current = true;
      triggerTabLoadHaptic(isFocusedRef.current);
    }
  };

  useEffect(() => {
    return onOfflineSyncComplete(() => {
      fetchProfileAndHistory(0, true, selectedDay);
    });
  }, [selectedDay]);

  useEffect(() => {
    const unsubTabPress = navigation.addListener('tabPress', () => {
      pendingScrollTopRef.current = true;
      requestAnimationFrame(() => {
        listRef.current?.scrollToOffset({ offset: 0, animated: false });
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
          listRef.current?.scrollToOffset({ offset: 0, animated: false });
        });
      }
      const now = Date.now();
      if (!hasLoadedOnceRef.current || now - lastFetchAtRef.current >= 1500) {
        setSelectedDay(null);
        fetchProfileAndHistory(0, false, null);
      }
      return () => {
        isFocusedRef.current = false;
      };
    }, [])
  );

  const onRefresh = async () => {
    if (refreshing) return;
    triggerRefreshHaptic();
    setRefreshing(true);
    setPage(0);
    await flushOfflineQueue().catch(() => {});
    await fetchProfileAndHistory(0, true, selectedDay);
  };

  const handleToggleDayFilter = (d) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (!isPremium && d?.day && endOfDay(d.day).getTime() < subDays(new Date(), 7).getTime()) {
      navigation.navigate('Premium');
      return;
    }
    const isSame = selectedDay && isSameDay(selectedDay.day, d.day);
    const nextDay = isSame ? null : d;
    setSelectedDay(nextDay);
    fetchProfileAndHistory(0, false, nextDay);
  };

  const handleDeleteSession = async () => {
    if (!selectedSession || deleting) return;
    setDeleting(true);
    const targetId = selectedSession.id;
    const sessExIds = (selectedSession.workout_session_exercises || []).map((se) => se.id);

    try {
      const user = await getAuthenticatedUser();
      if (!user) throw new Error('Authentication required');

      if (!useNetworkStore.getState().isOnline || isOfflineId(targetId)) {
        await enqueueOfflineAction(user.id, 'DELETE_SESSION', {
          id: targetId,
          sessionExerciseIds: sessExIds,
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setHistory((prev) => prev.filter((s) => s.id !== targetId));
        setConfirmDelete(false);
        setSelectedSession(null);
        return;
      }

      if (sessExIds.length > 0) {
        await supabase.from('exercise_sets').delete().in('session_exercise_id', sessExIds);
        await supabase.from('workout_session_exercises').delete().eq('session_id', targetId);
      }
      const { error } = await supabase
        .from('workout_sessions')
        .delete()
        .eq('id', targetId)
        .eq('user_id', user.id);
      if (error) throw error;

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setConfirmDelete(false);
      setSelectedSession(null);
      await fetchProfileAndHistory(0, true, selectedDay);
    } catch (err) {
      const user = await getAuthenticatedUser();
      if (user && isNetworkError(err)) {
        await enqueueOfflineAction(user.id, 'DELETE_SESSION', {
          id: targetId,
          sessionExerciseIds: sessExIds,
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setHistory((prev) => prev.filter((s) => s.id !== targetId));
        setConfirmDelete(false);
        setSelectedSession(null);
        return;
      }
      if (__DEV__) console.error('Delete session error:', err);
    } finally {
      setDeleting(false);
    }
  };

  const calculateTotalWeight = (session) => {
    let total = 0;
    session.workout_session_exercises?.forEach((ex) => {
      ex.exercise_sets?.forEach((set) => {
        total += (set.weight_kg || 0) * (set.reps_completed || 0);
      });
    });
    return total;
  };

  const weeksGrid = useMemo(() => {
    const countByDateKey = new Map();
    for (let i = 0; i < heatmapData.length; i += 1) {
      const raw = heatmapData[i]?.started_at;
      if (!raw) continue;
      const d = new Date(raw);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      countByDateKey.set(key, (countByDateKey.get(key) || 0) + 1);
    }

    const today = startOfDay(new Date());
    const totalDaysToShow = maxWeeks * 7;
    const days = [];
    for (let i = 0; i < totalDaysToShow; i += 1) {
      const day = subDays(today, totalDaysToShow - 1 - i);
      const key = `${day.getFullYear()}-${day.getMonth()}-${day.getDate()}`;
      days.push({ day, count: countByDateKey.get(key) || 0 });
    }
    const weeks = [];
    for (let i = 0; i < days.length; i += 7) {
      weeks.push(days.slice(i, i + 7));
    }
    return weeks.slice(-maxWeeks);
  }, [heatmapData, maxWeeks]);

  const renderFeelingBadge = (feeling) => {
    if (!feeling) return null;
    const IconComp = feeling === 'good' ? Smile : feeling === 'bad' ? Frown : Meh;
    const label = feeling === 'good' ? 'Strong Session' : feeling === 'bad' ? 'Fatigued' : 'Steady Effort';
    return (
      <View className="flex-row items-center bg-orange-50 px-3 py-1.5 rounded-full border border-orange-100 mt-3">
        <IconComp color="#FF5722" size={14} />
        <Text className="text-[#FF5722] font-black text-[10px] uppercase tracking-wider ml-1.5">
          {label}
        </Text>
      </View>
    );
  };

  const renderHeatmap = () => {
    if (loading && history.length === 0) {
      return (
        <View className="h-32 bg-gray-50/50 rounded-3xl items-center justify-center border border-dashed border-gray-100">
          <ActivityIndicator size="small" color="#FF5722" />
        </View>
      );
    }

    return (
      <View className="relative">
        <View className="flex-row justify-between py-2 overflow-hidden">
          {weeksGrid.map((week, weekIdx) => (
            <View key={weekIdx} className="flex-col">
              {week.map((d, dayIdx) => {
                const isPicked = selectedDay && isSameDay(selectedDay.day, d.day);
                return (
                  <TouchableOpacity activeOpacity={0.85}
                    key={dayIdx}
                    onPress={() => handleToggleDayFilter(d)}
                    
                    className={`w-[12px] h-[12px] rounded-[3px] m-[1px] ${
                      d.count > 0 ? 'bg-orange-500' : 'bg-gray-100'
                    } ${isPicked ? 'border-2 border-gray-900 scale-125 z-50' : ''}`}
                    style={{ opacity: d.count > 0 ? Math.min(1, 0.45 + d.count * 0.22) : 1 }}
                  />
                );
              })}
            </View>
          ))}
        </View>

        <View className="flex-row items-center justify-between mt-2 px-1">
          <Text className="text-gray-300 font-bold text-[8px] uppercase tracking-widest">
            Tap any day to filter
          </Text>
          <View className="flex-row items-center space-x-1">
            <Text className="text-gray-300 font-bold text-[8px] uppercase tracking-widest mr-1">Less</Text>
            <View className="w-[10px] h-[10px] rounded-[2px] bg-gray-100" />
            <View className="w-[10px] h-[10px] rounded-[2px] bg-orange-500 opacity-45" />
            <View className="w-[10px] h-[10px] rounded-[2px] bg-orange-500 opacity-75" />
            <View className="w-[10px] h-[10px] rounded-[2px] bg-orange-500" />
            <Text className="text-gray-300 font-bold text-[8px] uppercase tracking-widest ml-1">More</Text>
          </View>
        </View>
      </View>
    );
  };

  const renderItem = ({ item: session, index: idx }) => {
    const title =
      session.workouts?.name ||
      session.workout_session_exercises?.[0]?.exercises?.name ||
      'Workout Session';
    const extraCount = (session.workout_session_exercises?.length || 0) - 1;

    return (
      <View key={session.id}>
        <FadeInView delay={120 + (idx % 10) * 60} trigger={listRefreshKey} ready={!loading}>
          <TouchableOpacity activeOpacity={0.85}
            onPress={() => {
              setConfirmDelete(false);
              setSelectedSession(session);
            }}
            
            className="bg-white p-4 rounded-[28px] border border-gray-100 shadow-sm shadow-gray-200 mb-3 flex-row items-center mx-6"
          >
            <View className="bg-orange-500/10 p-3 rounded-2xl mr-4 shrink-0">
              <Calendar color="#FF5722" size={20} />
            </View>
            <View className="flex-1 pr-3">
              <Text className="text-gray-900 font-black text-base leading-tight" numberOfLines={2}>
                {title}
                {!session.workouts?.name && extraCount > 0 ? ` +${extraCount}` : ''}
              </Text>
              <Text className="text-gray-400 font-bold text-xs mt-0.5" numberOfLines={1}>
                {safeFormatDate(session.started_at, 'MMM d, yyyy')} at{' '}
                {safeFormatDate(session.started_at, 'HH:mm')}
              </Text>
              {session.isPendingSync ? (
                <View className="self-start bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md mt-1">
                  <Text className="text-amber-700 font-black text-[9px] uppercase tracking-wider">
                    Saved Offline • Pending Sync
                  </Text>
                </View>
              ) : null}
            </View>
            <View className="items-end shrink-0">
              <Text className="text-[#FF5722] font-black text-base">
                {calculateTotalWeight(session).toLocaleString()}
              </Text>
              <Text className="text-gray-400 font-bold text-[10px] uppercase">kg vol</Text>
            </View>
            <ChevronRight color="#D1D5DB" size={16} className="ml-2 shrink-0" />
          </TouchableOpacity>
        </FadeInView>

        {(idx + 1) % 5 === 0 && idx + 1 !== history.length && !isPremium && (
          <View className="px-6 mb-4">
            <AdBanner isPremium={isPremium} />
          </View>
        )}
      </View>
    );
  };

  const renderFooter = () => {
    if (loadingMore) {
      return <ActivityIndicator className="my-8" color="#FF5722" size="small" />;
    }

    return (
      <View className="pb-12">
        {page < totalPages - 1 && !loading && !loadingMore && history.length > 0 && (
          <TouchableOpacity activeOpacity={0.85}
            disabled={loadingMore}
            onPress={() => fetchProfileAndHistory(page + 1, false, selectedDay)}
            className="mx-6 mt-4 mb-6 py-4 bg-gray-50 rounded-3xl border border-gray-100 items-center"
          >
            <Text className="text-gray-500 font-black text-[10px] uppercase tracking-widest">
              Load More Sessions
            </Text>
          </TouchableOpacity>
        )}

        {!isPremium && !loading && hasHiddenSessions && !selectedDay && (
          <View className="mx-6 mb-4 bg-orange-50 p-6 rounded-[32px] border border-orange-100 items-center">
            <Crown color="#FF5722" size={24} />
            <Text className="text-gray-900 font-black text-center text-sm mt-2 mb-1">
              Unlock Full History
            </Text>
            <Text className="text-gray-500 text-center text-xs font-bold leading-4">
              Upgrade to Premium to view workouts older than 7 days.
            </Text>
            <TouchableOpacity activeOpacity={0.85} 
              onPress={() => navigation.navigate('Premium')}
              className="mt-4 bg-[#FF5722] px-6 py-3 rounded-2xl shadow-sm"
            >
              <Text className="text-white font-black text-[10px] uppercase tracking-widest">
                Upgrade Now
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {!isPremium && !loading && history.length > 0 && (
          <View className="px-6 mb-4">
            <AdBanner isPremium={isPremium} />
          </View>
        )}
      </View>
    );
  };

  return (
    <View className="flex-1 bg-[#FBFBFB]" style={{ paddingTop: topInset }}>
      <MainHeader
        onPressMusic={() => setShowMusicModal(true)}
        onPressAddWorkout={() =>
          navigation.navigate('WorkoutPlayer', { mode: 'standard', workoutName: 'New Workout' })
        }
        isPremium={isPremium}
        onPressPremium={() =>
          isPremium ? safeOpenUrl(SUPPORT_URL) : navigation.navigate('Premium')
        }
      />

      {loading && page === 0 ? (
        <View className="flex-1 items-center justify-center bg-[#FBFBFB] z-50">
          <ActivityIndicator color="#FF5722" size="large" />
          <Text className="text-gray-400 font-bold mt-4 uppercase text-[10px] tracking-[3px]">
            Syncing Training Logs...
          </Text>
        </View>
      ) : (
        <FlatList
          ref={listRef}
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 0 }}
          data={history}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews={Platform.OS === 'android'}
          updateCellsBatchingPeriod={16}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={7}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FF5722" />
          }
          ListHeaderComponent={
            <View className="px-6">
              <FadeInView delay={100} className="mt-6 mb-6" trigger={headerRefreshKey} ready={!loading}>
                <Text className="text-2xl font-black text-gray-900 mb-4 tracking-tight">
                  Consistency
                </Text>
                <View className="flex-row space-x-3 mb-6">
                  <View className="bg-gray-50/80 p-4 rounded-[24px] border border-gray-100 items-center flex-1">
                    <Text className="text-gray-400 font-black text-[8px] uppercase tracking-widest mb-1">
                      Today
                    </Text>
                    <Text className="text-2xl font-black text-gray-900">{stats.today}</Text>
                  </View>
                  <View className="bg-gray-50/80 p-4 rounded-[24px] border border-gray-100 items-center flex-1">
                    <Text className="text-gray-400 font-black text-[8px] uppercase tracking-widest mb-1">
                      7 Days
                    </Text>
                    <Text className="text-2xl font-black text-gray-900">{stats.week}</Text>
                  </View>
                  <View className="bg-gray-50/80 p-4 rounded-[24px] border border-gray-100 items-center flex-1">
                    <Text className="text-gray-400 font-black text-[8px] uppercase tracking-widest mb-1">
                      30 Days
                    </Text>
                    <Text className="text-2xl font-black text-gray-900">{stats.month}</Text>
                  </View>
                </View>
                {renderHeatmap()}
              </FadeInView>

              <FadeInView delay={130} trigger={headerRefreshKey} ready={!loading}>
                <AdBanner isPremium={isPremium} extraClass="mt-4 mb-2" />
              </FadeInView>

              <FadeInView delay={140} trigger={headerRefreshKey} ready={!loading}>
                <View className="flex-row items-center justify-between mb-4 mt-2">
                  <Text className="text-2xl font-black text-gray-900 tracking-tight flex-1 pr-3" numberOfLines={1}>
                    Workout Log
                  </Text>
                  {selectedDay && (
                    <TouchableOpacity activeOpacity={0.85} 
                      onPress={() => {
                        setSelectedDay(null);
                        fetchProfileAndHistory(0, false, null);
                      }}
                      className="bg-gray-900 px-3.5 py-1.5 rounded-full flex-row items-center shrink-0"
                    >
                      <Text className="text-white font-black text-[10px] uppercase tracking-wider mr-1.5">
                        {format(selectedDay.day, 'MMM d')}
                      </Text>
                      <X color="white" size={12} />
                    </TouchableOpacity>
                  )}
                </View>
              </FadeInView>
            </View>
          }
          ListEmptyComponent={
            !loading && (
              <FadeInView delay={160} trigger={listRefreshKey} ready={!loading}>
                <View className="mx-6 py-16 items-center bg-gray-50 rounded-[32px] border border-dashed border-gray-200">
                  <Calendar color="#D1D5DB" size={38} />
                  <Text className="text-gray-900 font-black text-base mt-3">
                    {selectedDay ? 'No Sessions on This Date' : 'No Workouts Logged Yet'}
                  </Text>
                  <Text className="text-gray-400 font-medium text-xs mt-1 px-8 text-center">
                    {selectedDay
                      ? 'Tap the filter pill above to return to all workouts.'
                      : 'Start your first session to track volume and 1RM progression.'}
                  </Text>
                </View>
              </FadeInView>
            )
          }
          ListFooterComponent={renderFooter}
        />
      )}

      <Modal
        visible={Boolean(selectedSession)}
        animationType="fade"
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => {
          setConfirmDelete(false);
          setSelectedSession(null);
        }}
      >
        <View className="flex-1 bg-black/60 justify-end">
          <View
            style={{ paddingBottom: Math.max(insets.bottom, 16) + 16 }}
            className="bg-white rounded-t-[44px] p-7 h-[84%] shadow-2xl"
          >
            <View className="flex-row justify-between items-start mb-5">
              <View className="flex-1 mr-4">
                <Text className="text-gray-400 font-bold text-[10px] uppercase tracking-[3px] mb-1">
                  SESSION REPORT
                </Text>
                <Text className="text-2xl font-black text-gray-900 leading-tight" numberOfLines={2}>
                  {selectedSession?.workouts?.name || 'Training Summary'}
                </Text>
              </View>
              <View className="flex-row items-center space-x-2">
                <TouchableOpacity activeOpacity={0.85}
                  onPress={() => setConfirmDelete(!confirmDelete)}
                  className="bg-rose-50 p-2.5 rounded-full border border-rose-100"
                >
                  <Trash2 color="#EF4444" size={18} />
                </TouchableOpacity>
                <TouchableOpacity activeOpacity={0.85} 
                  onPress={() => {
                    setConfirmDelete(false);
                    setSelectedSession(null);
                  }}
                  className="bg-gray-100 p-2.5 rounded-full"
                >
                  <X color="#6B7280" size={18} />
                </TouchableOpacity>
              </View>
            </View>

            {confirmDelete && (
              <View className="bg-rose-50 border border-rose-200 rounded-2xl p-4 mb-5 flex-row items-center justify-between">
                <Text className="text-rose-800 font-bold text-xs flex-1 mr-3">
                  Delete this workout session permanently?
                </Text>
                <TouchableOpacity activeOpacity={0.85}
                  onPress={handleDeleteSession}
                  disabled={deleting}
                  className="bg-rose-600 px-4 py-2.5 rounded-xl"
                >
                  {deleting ? (
                    <ActivityIndicator color="white" size="small" />
                  ) : (
                    <Text className="text-white font-black text-[10px] uppercase tracking-wider">
                      Confirm
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            )}

            <ScrollView showsVerticalScrollIndicator={false}>
              <View className="mb-6 items-center">
                <Text className="text-gray-400 font-black text-[10px] uppercase tracking-widest mb-2">
                  {selectedSession ? format(new Date(selectedSession.started_at), 'EEEE, MMMM d, yyyy') : ''}
                </Text>
                <View className="flex-row items-center bg-gray-50 px-5 py-2.5 rounded-2xl border border-gray-100">
                  <Text className="text-gray-900 text-lg font-black">
                    {selectedSession ? format(new Date(selectedSession.started_at), 'HH:mm') : ''}
                  </Text>
                  {selectedSession?.completed_at && (
                    <>
                      <Text className="text-gray-300 font-black mx-3">to</Text>
                      <Text className="text-gray-900 text-lg font-black">
                        {format(new Date(selectedSession.completed_at), 'HH:mm')}
                      </Text>
                    </>
                  )}
                </View>
                {renderFeelingBadge(selectedSession?.feeling)}
              </View>

              <View className="flex-row space-x-3 mb-7">
                <View className="bg-[#1A1C1E] flex-1 p-4 rounded-3xl justify-center items-center">
                  <Dumbbell color="rgba(255,255,255,0.4)" size={15} />
                  <Text className="text-white text-lg font-black mt-1.5">
                    {selectedSession ? calculateTotalWeight(selectedSession).toLocaleString() : 0} kg
                  </Text>
                  <Text className="text-white/40 font-black text-[8px] uppercase tracking-widest mt-0.5">
                    Volume
                  </Text>
                </View>
                <View className="bg-[#FF5722] flex-1 p-4 rounded-3xl justify-center items-center">
                  <Timer color="rgba(255,255,255,0.6)" size={15} />
                  <Text className="text-white text-lg font-black mt-1.5">
                    {selectedSession ? Math.max(1, Math.floor((selectedSession.duration_seconds || 0) / 60)) : 0}m
                  </Text>
                  <Text className="text-white/70 font-black text-[8px] uppercase tracking-widest mt-0.5">
                    Duration
                  </Text>
                </View>
                <View className="bg-gray-50 flex-1 p-4 rounded-3xl justify-center items-center border border-gray-100">
                  <Flame color="#FF5722" size={15} />
                  <Text className="text-gray-900 text-lg font-black mt-1.5">
                    {selectedSession?.calories_burned || 0}
                  </Text>
                  <Text className="text-gray-400 font-black text-[8px] uppercase tracking-widest mt-0.5">
                    Kcal
                  </Text>
                </View>
              </View>

              <Text className="text-gray-400 font-bold text-[10px] uppercase tracking-[3px] mb-3 ml-1">
                EXERCISES & EST. 1RM
              </Text>
              {selectedSession?.workout_session_exercises?.map((ex, i) => {
                const best1RM = Math.max(
                  0,
                  ...(ex.exercise_sets || []).map((s) => quick1RM(s.weight_kg, s.reps_completed))
                );
                return (
                  <View key={i} className="mb-4 bg-white border border-gray-100 p-5 rounded-3xl">
                    <View className="flex-row items-center justify-between mb-3">
                      <Text className="text-base font-black text-gray-900 flex-1 mr-2">
                        {ex.exercises?.name || 'Exercise'}
                      </Text>
                      {best1RM > 0 && (
                        <View className="bg-orange-50 px-2.5 py-1 rounded-lg flex-row items-center border border-orange-100">
                          <Trophy color="#FF5722" size={11} />
                          <Text className="text-[#FF5722] font-black text-[9px] uppercase ml-1">
                            1RM: {best1RM} kg
                          </Text>
                        </View>
                      )}
                    </View>
                    <View className="space-y-1.5">
                      {ex.exercise_sets?.map((set, si) => (
                        <View
                          key={si}
                          className="flex-row justify-between items-center py-1.5 border-b border-gray-50"
                        >
                          <Text className="text-gray-400 font-bold text-[10px] uppercase tracking-widest">
                            Set {si + 1}
                          </Text>
                          <Text className="text-gray-900 font-black text-sm">
                            {set.weight_kg} kg{' '}
                            <Text className="text-gray-400 font-bold text-xs">x</Text>{' '}
                            {set.reps_completed} reps
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                );
              })}

              {selectedSession?.notes ? (
                <View className="bg-gray-50 p-5 rounded-3xl mt-2 mb-6 border border-gray-100">
                  <Text className="text-gray-400 font-black text-[9px] uppercase tracking-widest mb-1.5">
                    Session Notes
                  </Text>
                  <Text className="text-gray-800 font-semibold text-xs leading-5">
                    {selectedSession.notes}
                  </Text>
                </View>
              ) : null}

              <View className="h-6" />
            </ScrollView>

            <TouchableOpacity activeOpacity={0.85} 
              onPress={() => {
                setConfirmDelete(false);
                setSelectedSession(null);
              }}
              className="bg-gray-900 py-4 rounded-[24px] items-center mt-2"
            >
              <Text className="text-white font-black text-xs uppercase tracking-widest">
                Close Report
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <SoundtrackModal visible={showMusicModal} onClose={() => setShowMusicModal(false)} />
    </View>
  );
}
