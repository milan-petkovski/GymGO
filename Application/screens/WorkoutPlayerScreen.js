import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  FlatList,
  TextInput,
  Modal,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
  AppState,
  BackHandler,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  X,
  Plus,
  Trash2,
  Check,
  Dumbbell,
  Search,
  Zap,
  Flame,
  ArrowRight,
  Smile,
  Frown,
  Meh,
  ShieldAlert,
  Play,
  Sparkles,
  Calendar,
  TrendingUp,
  Trophy,
  Timer,
  BookmarkCheck,
  CheckCircle2,
  Pause,
  Pencil,
  ChevronDown,
} from 'lucide-react-native';
import { supabase, getAuthenticatedUser } from '../supabaseClient';
import {
  format,
  parse,
  differenceInMinutes,
  subHours,
  subMinutes,
  addMinutes,
  isValid,
  startOfDay,
} from 'date-fns';
import DateTimePicker from '@react-native-community/datetimepicker';
import AdBanner from '../components/AdBanner';
import FadeInView from '../components/FadeInView';
import RestTimerBar from '../components/RestTimerBar';
import {
  estimate1RM,
  calculateProgressiveOverload,
  getRecommendedRestSeconds,
  calculateStreak,
} from '../services/smartEngine';
import {
  BUILTIN_WORKOUT_TEMPLATES,
  mergeExercisesWithCatalog,
} from '../data/workoutCatalog';
import {
  saveActiveWorkoutDraft,
  loadActiveWorkoutDraft,
  clearActiveWorkoutDraft,
} from '../services/activeWorkoutStorage';
import { syncSmartNotifications } from '../services/smartNotifications';
import { readOfflineCache, writeOfflineCache } from '../services/offlineCache';
import {
  enqueueOfflineAction,
  getPendingOverlay,
  createOfflineId,
} from '../services/offlineQueue';
import { isNetworkError, useNetworkStore } from '../services/networkService';
import { trackAppEvent } from '../services/analyticsService';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUuid(val) {
  return typeof val === 'string' && UUID_REGEX.test(val.trim());
}

const QUICK_DURATION_OPTIONS = [15, 30, 45, 60, 75, 90];
const HOURS_24 = Array.from({ length: 24 }, (_, i) => i);
const MINUTES_60 = Array.from({ length: 60 }, (_, i) => i);
const TIME_PICKER_ITEM_HEIGHT = 44;

function TimeSelectModal({ visible, title, value, onClose, onConfirm }) {
  const insets = useSafeAreaInsets();
  const hourListRef = useRef(null);
  const minuteListRef = useRef(null);

  const parsed = useMemo(() => {
    const parts = String(value || '12:00').split(':');
    const h = Math.max(0, Math.min(23, parseInt(parts[0], 10) || 0));
    const m = Math.max(0, Math.min(59, parseInt(parts[1], 10) || 0));
    return { h, m };
  }, [value]);

  const [hour, setHour] = useState(parsed.h);
  const [minute, setMinute] = useState(parsed.m);

  useEffect(() => {
    if (!visible) return undefined;
    setHour(parsed.h);
    setMinute(parsed.m);
    const timer = setTimeout(() => {
      hourListRef.current?.scrollToOffset({
        offset: Math.max(0, (parsed.h - 1.5) * TIME_PICKER_ITEM_HEIGHT),
        animated: false,
      });
      minuteListRef.current?.scrollToOffset({
        offset: Math.max(0, (parsed.m - 1.5) * TIME_PICKER_ITEM_HEIGHT),
        animated: false,
      });
    }, 60);
    return () => clearTimeout(timer);
  }, [visible, parsed.h, parsed.m]);

  const getItemLayout = (_, index) => ({
    length: TIME_PICKER_ITEM_HEIGHT,
    offset: TIME_PICKER_ITEM_HEIGHT * index,
    index,
  });

  const formatted = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;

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
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-1 pr-3">
              <Text className="text-xl font-black text-gray-900">{title || 'Select Time'}</Text>
              <Text className="text-gray-500 text-xs font-semibold mt-0.5">
                Choose hour and minute (24h format)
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
            <Text className="text-[#FF5722] font-black text-2xl tracking-widest">
              {formatted}
            </Text>
          </View>

          <View className="flex-row" style={{ gap: 10, height: 220 }}>
            <View className="flex-1 bg-gray-50 rounded-2xl border border-gray-100 overflow-hidden">
              <View className="bg-gray-100 py-2 items-center">
                <Text className="text-gray-600 font-black text-[10px] uppercase tracking-widest">
                  Hour
                </Text>
              </View>
              <FlatList
                ref={hourListRef}
                data={HOURS_24}
                keyExtractor={(item) => `hr-${item}`}
                getItemLayout={getItemLayout}
                showsVerticalScrollIndicator={false}
                initialNumToRender={24}
                renderItem={({ item }) => {
                  const active = item === hour;
                  return (
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setHour(item);
                      }}
                      style={{ height: TIME_PICKER_ITEM_HEIGHT }}
                      className={`items-center justify-center ${active ? 'bg-[#FF5722]' : ''}`}
                    >
                      <Text
                        className={`font-black text-base ${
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
                  Minute
                </Text>
              </View>
              <FlatList
                ref={minuteListRef}
                data={MINUTES_60}
                keyExtractor={(item) => `min-${item}`}
                getItemLayout={getItemLayout}
                showsVerticalScrollIndicator={false}
                initialNumToRender={60}
                renderItem={({ item }) => {
                  const active = item === minute;
                  return (
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setMinute(item);
                      }}
                      style={{ height: TIME_PICKER_ITEM_HEIGHT }}
                      className={`items-center justify-center ${active ? 'bg-[#FF5722]' : ''}`}
                    >
                      <Text
                        className={`font-black text-base ${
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
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              onConfirm(formatted);
            }}
            className="bg-[#FF5722] py-4 rounded-[24px] items-center justify-center mt-5 shadow-lg shadow-orange-500/30"
          >
            <Text className="text-white font-black text-base uppercase tracking-wider">
              Set Time ({formatted})
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const MUSCLE_FILTERS = [
  'All',
  'chest',
  'back',
  'shoulders',
  'quads',
  'hamstrings',
  'glutes',
  'biceps',
  'triceps',
  'core',
  'calves',
  'cardio',
];

function createSetId() {
  return `set_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function formatBadgeLabel(raw) {
  if (!raw) return '';
  if (raw === 'All') return 'All';
  return String(raw)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function inferIsCompound(ex) {
  if (typeof ex?.isCompound === 'boolean') return ex.isCompound;
  if (typeof ex?.is_compound === 'boolean') return ex.is_compound;
  const name = String(ex?.name || '').toLowerCase();
  const cat = String(ex?.category || '').toLowerCase();
  if (cat.includes('isolation') || cat.includes('recovery') || cat.includes('mobility')) {
    return false;
  }
  const isolationPatterns = [
    'curl',
    'extension',
    'raise',
    'fly',
    'pec deck',
    'pushdown',
    'kickback',
    'skullcrusher',
    'calf',
    'shrug',
    'crunch',
    'plank',
    'abduct',
    'adduct',
    'pullover',
    'face pull',
    'wrist',
  ];
  if (isolationPatterns.some((kw) => name.includes(kw))) {
    return false;
  }
  if (Array.isArray(ex?.secondary_muscles) && ex.secondary_muscles.length > 0) {
    return true;
  }
  if (Array.isArray(ex?.muscle_groups) && ex.muscle_groups.length > 1) {
    return true;
  }
  return true;
}

function deriveRepRange(templateReps) {
  if (templateReps === null || templateReps === undefined || templateReps === '') {
    return '8-12';
  }
  const text = String(templateReps).trim();
  if (text.includes('-')) return text;
  const num = parseInt(text, 10);
  if (!Number.isFinite(num) || num <= 0) return '8-12';
  if (num <= 5) return '3-5';
  if (num <= 7) return '6-8';
  if (num <= 12) return '8-12';
  return '12-15';
}

function matchesMuscleFilter(ex, filter) {
  if (filter === 'All') return true;
  const f = filter.toLowerCase();
  const primary = Array.isArray(ex?.muscle_groups)
    ? ex.muscle_groups.map((m) => String(m).toLowerCase())
    : [];
  const cat = String(ex?.category || '').toLowerCase();

  if (f === 'cardio') {
    return (
      primary.includes('cardio') ||
      cat === 'cardio' ||
      cat === 'hiit' ||
      cat === 'conditioning'
    );
  }
  if (primary.includes(f)) return true;
  if (f === 'quads' && (primary.includes('quadriceps') || primary.includes('legs'))) {
    return true;
  }
  return false;
}

const SessionExerciseCard = React.memo(function SessionExerciseCard({
  ex,
  exIdx,
  exerciseHistory,
  onRemoveExercise,
  onApplyOverload,
  onUpdateSet,
  onToggleSetComplete,
  onRemoveSet,
  onAddSet,
}) {
  const overload = useMemo(
    () =>
      calculateProgressiveOverload(
        exerciseHistory || [],
        ex.targetRepRange || '8-12',
        ex.equipment_type || 'free_weight',
        ex.isCompound !== false
      ),
    [exerciseHistory, ex.targetRepRange, ex.equipment_type, ex.isCompound]
  );

  const liveBest1RM = useMemo(
    () =>
      Math.max(
        0,
        ...ex.sets.map((s) => estimate1RM(parseFloat(s.weight) || 0, parseInt(s.reps, 10) || 0))
      ),
    [ex.sets]
  );

  const isNewPR = liveBest1RM > 0 && overload.best1RM > 0 && liveBest1RM > overload.best1RM;

  const actionType = overload.recommendation.action;
  const badgeBgClass =
    actionType === 'increase_weight' || actionType === 'increase_reps'
      ? 'bg-[#FF5722]'
      : actionType === 'deload'
        ? 'bg-amber-500'
        : 'bg-gray-900';

  const recRestSecs = useMemo(
    () =>
      Number(ex.templateRestSeconds) > 0
        ? Number(ex.templateRestSeconds)
        : getRecommendedRestSeconds(
            ex.targetRepRange || 10,
            ex.category || 'strength',
            ex.isCompound !== false
          ),
    [ex.templateRestSeconds, ex.targetRepRange, ex.category, ex.isCompound]
  );

  return (
    <View className="mb-6 bg-white border border-gray-100 rounded-[36px] p-5 shadow-sm">
      {/* EXERCISE HEADER */}
      <View className="flex-row justify-between items-start mb-4">
        <View className="flex-1 mr-3">
          <Text className="text-xl font-black text-gray-900">{ex.name}</Text>
          <View className="flex-row items-center flex-wrap mt-1.5">
            {ex.muscle_groups?.[0] ? (
              <View className="bg-orange-50 px-2.5 py-0.5 rounded-md mr-1.5 mb-1">
                <Text className="text-[#FF5722] font-black text-[9px] uppercase tracking-wider">
                  {formatBadgeLabel(ex.muscle_groups[0])}
                </Text>
              </View>
            ) : null}
            <View className="bg-gray-100 px-2.5 py-0.5 rounded-md mr-1.5 mb-1 flex-row items-center">
              <Timer color="#6B7280" size={10} />
              <Text className="text-gray-500 font-bold text-[9px] uppercase tracking-wider ml-1">
                {recRestSecs}s rest
              </Text>
            </View>
          </View>
        </View>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => onRemoveExercise(exIdx)}
          className="bg-red-50 p-2.5 rounded-xl"
        >
          <Trash2 color="#EF4444" size={17} />
        </TouchableOpacity>
      </View>

      {/* SMART OVERLOAD BANNER */}
      <View className="bg-gray-50 border border-gray-100 rounded-3xl p-4 mb-5">
        <View className="flex-row items-center justify-between flex-wrap mb-2">
          <View className={`${badgeBgClass} px-3 py-1 rounded-full flex-row items-center mb-1 mr-2`}>
            <TrendingUp color="white" size={12} />
            <Text className="text-white font-black text-[10px] uppercase tracking-wider ml-1.5">
              {overload.recommendation.badgeText}
            </Text>
          </View>

          {liveBest1RM > 0 ? (
            <View
              className={`px-2.5 py-1 rounded-full flex-row items-center mb-1 border ${
                isNewPR ? 'bg-green-50 border-green-200' : 'bg-orange-50 border-orange-100'
              }`}
            >
              <Trophy color={isNewPR ? '#16A34A' : '#FF5722'} size={11} />
              <Text
                className={`font-black text-[10px] uppercase tracking-wider ml-1 ${
                  isNewPR ? 'text-green-700' : 'text-[#FF5722]'
                }`}
              >
                Est. 1RM: {liveBest1RM} kg{isNewPR ? ' PR' : ''}
              </Text>
            </View>
          ) : null}
        </View>

        <Text className="text-gray-600 text-xs font-semibold leading-4 mb-3">
          {overload.recommendation.reason}
        </Text>

        <View className="flex-row items-center justify-between">
          <Text className="text-gray-400 font-bold text-[10px] flex-1 mr-2">
            {overload.lastBestSet
              ? `Last best: ${overload.lastBestSet.weight_kg} kg x ${overload.lastBestSet.reps_completed}`
              : `Target range: ${ex.targetRepRange || '8-12'} reps`}
          </Text>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => onApplyOverload(exIdx, overload.recommendation)}
            className="bg-white border border-gray-200 px-3.5 py-1.5 rounded-full flex-row items-center shadow-sm"
          >
            <Zap color="#FF5722" size={11} fill="#FF5722" />
            <Text className="text-gray-900 font-black text-[10px] uppercase tracking-wider ml-1">
              Apply Target
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* SETS LIST */}
      {ex.sets.map((s, si) => {
        const isDone = Boolean(s.completed);
        return (
          <View key={s.id || si} className="mb-3 flex-row items-center">
            <View
              className={`w-7 h-7 rounded-full items-center justify-center mr-2 ${
                isDone ? 'bg-green-500' : 'bg-gray-100'
              }`}
            >
              <Text className={`font-black text-[10px] ${isDone ? 'text-white' : 'text-gray-500'}`}>
                {si + 1}
              </Text>
            </View>

            <View
              className={`flex-1 rounded-2xl px-3 h-12 flex-row items-center mr-2 border ${
                isDone ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-transparent'
              }`}
            >
              <TextInput
                className="flex-1 font-black text-gray-900 text-sm p-0"
                keyboardType="decimal-pad"
                value={s.weight}
                onChangeText={(v) => onUpdateSet(exIdx, si, 'weight', v)}
                selectTextOnFocus
              />
              <Text className="text-gray-400 font-bold text-[9px] ml-1">KG</Text>
            </View>

            <View
              className={`flex-1 rounded-2xl px-3 h-12 flex-row items-center mr-2 border ${
                isDone ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-transparent'
              }`}
            >
              <TextInput
                className="flex-1 font-black text-gray-900 text-sm p-0"
                keyboardType="number-pad"
                value={s.reps}
                onChangeText={(v) => onUpdateSet(exIdx, si, 'reps', v)}
                selectTextOnFocus
              />
              <Text className="text-gray-400 font-bold text-[9px] ml-1">REPS</Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => onToggleSetComplete(exIdx, si)}
              className={`w-11 h-12 rounded-2xl items-center justify-center border ${
                isDone ? 'bg-green-500 border-green-500 shadow-sm' : 'bg-gray-100 border-gray-200'
              }`}
            >
              <Check color={isDone ? 'white' : '#9CA3AF'} size={18} strokeWidth={3} />
            </TouchableOpacity>

            {ex.sets.length > 1 ? (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => onRemoveSet(exIdx, si)}
                className="w-8 h-12 items-center justify-center ml-1"
              >
                <X color="#9CA3AF" size={15} />
              </TouchableOpacity>
            ) : null}
          </View>
        );
      })}

      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => onAddSet(exIdx)}
        className="mt-2 py-2.5 bg-gray-50 rounded-2xl items-center border border-dashed border-gray-200"
      >
        <Text className="text-gray-500 font-black text-[10px] uppercase tracking-widest">
          + Add Set
        </Text>
      </TouchableOpacity>
    </View>
  );
});

export default function WorkoutPlayerScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const {
    templateId,
    workoutId,
    workoutName,
    mode = 'standard',
    resumeDraft = false,
  } = route.params || {};
  const resolvedTemplateId = templateId || workoutId || null;

  const [activeWorkoutTitle, setActiveWorkoutTitle] = useState(workoutName || 'New Session');
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const titleInputRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sessionExercises, setSessionExercises] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [historyByExerciseId, setHistoryByExerciseId] = useState({});
  const recentSessionsRef = useRef([]);
  const [showExerciseSearch, setShowExerciseSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMuscleFilter, setSelectedMuscleFilter] = useState('All');
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [creatingCustom, setCreatingCustom] = useState(false);
  const [userProfile, setUserProfile] = useState(null);

  const [showExitModal, setShowExitModal] = useState(false);
  const [showRoutineModal, setShowRoutineModal] = useState(false);
  const [routineName, setRoutineName] = useState('');
  const [savingRoutine, setSavingRoutine] = useState(false);
  const hasHydratedRef = useRef(false);
  const allowExitRef = useRef(false);

  // SESSION INFO
  const [startTime, setStartTime] = useState(format(subHours(new Date(), 1), 'HH:mm'));
  const [endTime, setEndTime] = useState(format(new Date(), 'HH:mm'));
  const [activeTimePicker, setActiveTimePicker] = useState(null); // null | 'start' | 'end'
  const [workoutDate, setWorkoutDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [sessionNotes, setSessionNotes] = useState('');
  const [feeling, setFeeling] = useState('good');

  const sessionExercisesRef = useRef(sessionExercises);
  sessionExercisesRef.current = sessionExercises;

  // GUIDED MODE SPECIFIC (Step-based)
  const [currentStep, setCurrentStep] = useState(
    mode === 'guided' && !resumeDraft ? 0 : 2
  );
  const [countdown, setCountdown] = useState(null);
  const guidedStartRef = useRef(null);
  const hasEditedEndTimeRef = useRef(false);

  // SMART REST TIMER STATE
  const [restTimer, setRestTimer] = useState({
    visible: false,
    duration: 90,
    label: 'Smart Rest Timer',
    key: 0,
  });

  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    type: 'error',
    title: '',
    message: '',
  });

  const isUserPremium = Boolean(
    userProfile?.is_premium || userProfile?.role === 'trainer' || userProfile?.role === 'admin'
  );

  useEffect(() => {
    trackAppEvent('workout_started', { mode, is_resume: Boolean(resumeDraft) }).catch(() => {});
    fetchData();
  }, []);

  // GUIDED MODE COUNTDOWN TIMER
  useEffect(() => {
    if (countdown === null) return undefined;

    if (countdown > 0) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      const timer = setTimeout(() => {
        setCountdown((prev) => (prev !== null ? prev - 1 : null));
      }, 1000);
      return () => clearTimeout(timer);
    }

    if (countdown === 0) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      const now = new Date();
      guidedStartRef.current = now;
      setWorkoutDate(now);
      setStartTime(format(now, 'HH:mm'));
      if (!hasEditedEndTimeRef.current) {
        setEndTime(format(addMinutes(now, 1), 'HH:mm'));
      }
      setCountdown(null);
      setCurrentStep(2);
    }

    return undefined;
  }, [countdown]);

  // KEEP GUIDED END TIME IN SYNC WITH LIVE CLOCK UNLESS MANUALLY EDITED
  useEffect(() => {
    if (mode !== 'guided' || currentStep !== 2) return undefined;

    const ticker = setInterval(() => {
      if (hasEditedEndTimeRef.current || !guidedStartRef.current) return;
      const now = new Date();
      if (differenceInMinutes(now, guidedStartRef.current) >= 1) {
        setEndTime(format(now, 'HH:mm'));
      }
    }, 15000);

    return () => clearInterval(ticker);
  }, [mode, currentStep]);

  const parseInputTime = (timeStr) => {
    if (!timeStr || typeof timeStr !== 'string') return null;
    const cleaned = timeStr.trim();
    const baseDate = startOfDay(workoutDate);

    if (/^\d{2}:\d{2}$/.test(cleaned)) {
      const d = parse(cleaned, 'HH:mm', baseDate);
      return isValid(d) ? d : null;
    }

    if (/^\d{1}:\d{2}$/.test(cleaned)) {
      const d = parse(cleaned, 'H:mm', baseDate);
      return isValid(d) ? d : null;
    }

    if (/^\d{4}$/.test(cleaned)) {
      const d = parse(cleaned, 'HHmm', baseDate);
      return isValid(d) ? d : null;
    }

    if (/^\d{3}$/.test(cleaned)) {
      const d = parse(`0${cleaned}`, 'HHmm', baseDate);
      return isValid(d) ? d : null;
    }

    return null;
  };

  const durationMinutes = useMemo(() => {
    const start = parseInputTime(startTime);
    const end = parseInputTime(endTime);
    if (!start || !end) return 0;

    let diff = differenceInMinutes(end, start);
    if (diff < 0) diff += 1440;
    return diff;
  }, [startTime, endTime, workoutDate]);

  const totalVolume = useMemo(() => {
    let total = 0;
    sessionExercises.forEach((ex) => {
      ex.sets.forEach((set) => {
        total += (parseFloat(set.weight) || 0) * (parseInt(set.reps, 10) || 0);
      });
    });
    return total;
  }, [sessionExercises]);

  const calories = useMemo(() => {
    const durationMins = durationMinutes || 1;
    const burned = Math.round(totalVolume * 0.04 + durationMins * 3);
    return burned.toString();
  }, [totalVolume, durationMinutes]);

  // AUTO-SAVE IN-PROGRESS WORKOUT DRAFT FOR CRASH / BATTERY RECOVERY
  useEffect(() => {
    if (!hasHydratedRef.current) return undefined;
    if (sessionExercises.length === 0) return undefined;

    const timer = setTimeout(() => {
      saveActiveWorkoutDraft({
        workoutName: activeWorkoutTitle,
        resolvedTemplateId,
        mode,
        startTime,
        endTime,
        hasEditedEndTime: hasEditedEndTimeRef.current,
        workoutDateIso: workoutDate.toISOString(),
        sessionNotes,
        feeling,
        sessionExercises,
      });
    }, 400);

    return () => clearTimeout(timer);
  }, [
    activeWorkoutTitle,
    resolvedTemplateId,
    mode,
    startTime,
    endTime,
    workoutDate,
    sessionNotes,
    feeling,
    sessionExercises,
  ]);

  const buildHistoryMap = (sessionsData) => {
    const map = {};
    if (!Array.isArray(sessionsData)) return map;

    // Reverse descending sessions so each exercise's array is chronological (oldest to newest)
    const chronological = [...sessionsData].reverse();
    chronological.forEach((sess) => {
      const exList = sess?.workout_session_exercises;
      if (!Array.isArray(exList)) return;
      exList.forEach((exItem) => {
        const exId = exItem?.exercise_id;
        const rawSets = exItem?.exercise_sets;
        if (!exId || !Array.isArray(rawSets) || rawSets.length === 0) return;
        if (!map[exId]) {
          map[exId] = [];
        }
        map[exId].push({
          started_at: sess.started_at,
          sets: rawSets,
        });
      });
    });

    return map;
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const user = await getAuthenticatedUser();
      const overlay = user ? await getPendingOverlay(user.id) : null;
      const cachedPlayerData = user ? await readOfflineCache(user.id, 'exercises') : null;
      const savedDraft = resumeDraft ? await loadActiveWorkoutDraft() : null;

      let fetchedExercises = cachedPlayerData?.exercises || [];
      let fetchedProfile = cachedPlayerData?.userProfile || null;
      let fetchedHistory = cachedPlayerData?.rawHistorySessions || [];
      let fetchedTemplateRows = [];

      const isDbTemplate = isValidUuid(resolvedTemplateId);

      if (useNetworkStore.getState().isOnline) {
        const results = await Promise.allSettled([
          supabase.from('exercises').select('*').eq('is_active', true).order('name', { ascending: true }),
          user
            ? supabase.from('profiles').select('*').eq('id', user.id).single()
            : Promise.resolve({ data: null }),
          user
            ? supabase
                .from('workout_sessions')
                .select(
                  'id, workout_id, started_at, completed_at, workout_session_exercises(exercise_id, exercises(name, muscle_groups), exercise_sets(weight_kg, reps_completed, is_warmup))'
                )
                .eq('user_id', user.id)
                .order('started_at', { ascending: false })
                .limit(25)
            : Promise.resolve({ data: [] }),
          isDbTemplate
            ? supabase
                .from('workout_exercises')
                .select('*, exercises(*)')
                .eq('workout_id', resolvedTemplateId)
                .order('order_index', { ascending: true })
            : Promise.resolve({ data: null }),
        ]);

        const exData = results[0]?.status === 'fulfilled' ? results[0].value?.data : null;
        const profData = results[1]?.status === 'fulfilled' ? results[1].value?.data : null;
        const histData = results[2]?.status === 'fulfilled' ? results[2].value?.data : null;
        const tplData = results[3]?.status === 'fulfilled' ? results[3].value?.data : null;

        if (Array.isArray(exData) && exData.length > 0) fetchedExercises = exData;
        if (profData) fetchedProfile = profData;
        if (Array.isArray(histData)) fetchedHistory = histData;
        if (Array.isArray(tplData) && tplData.length > 0) fetchedTemplateRows = tplData;

        if (user && (profData || (Array.isArray(exData) && exData.length > 0))) {
          writeOfflineCache(user.id, 'exercises', {
            exercises: fetchedExercises,
            userProfile: fetchedProfile,
            rawHistorySessions: fetchedHistory,
          }).catch(() => {});
        }
      }

      if (fetchedProfile) {
        setUserProfile(fetchedProfile);
      }
      const mergedCatalogExercises = mergeExercisesWithCatalog(fetchedExercises || []);
      setExercises(mergedCatalogExercises);

      const rawHistorySessions = [
        ...(overlay?.pendingWorkouts || []),
        ...(fetchedHistory || []),
      ];
      recentSessionsRef.current = rawHistorySessions;
      const historyMap = buildHistoryMap(rawHistorySessions);
      setHistoryByExerciseId(historyMap);

      if (resumeDraft && Array.isArray(savedDraft?.sessionExercises) && savedDraft.sessionExercises.length > 0) {
        setSessionExercises(savedDraft.sessionExercises);
        if (savedDraft.workoutName) setActiveWorkoutTitle(savedDraft.workoutName);
        if (savedDraft.startTime) setStartTime(savedDraft.startTime);
        if (savedDraft.endTime) setEndTime(savedDraft.endTime);
        if (typeof savedDraft.hasEditedEndTime === 'boolean') {
          hasEditedEndTimeRef.current = savedDraft.hasEditedEndTime;
        }
        if (savedDraft.workoutDateIso) {
          const parsedDate = new Date(savedDraft.workoutDateIso);
          if (isValid(parsedDate)) setWorkoutDate(parsedDate);
        }
        if (typeof savedDraft.sessionNotes === 'string') setSessionNotes(savedDraft.sessionNotes);
        if (savedDraft.feeling) setFeeling(savedDraft.feeling);
        setCurrentStep(2);
        return;
      }

      let templateRows = Array.isArray(fetchedTemplateRows) ? fetchedTemplateRows : [];

      // Fallback to cached training templates or pending offline routines when offline
      if (templateRows.length === 0 && resolvedTemplateId && user) {
        const pendingRoutine = (overlay?.pendingRoutines || []).find(
          (r) => r.id === resolvedTemplateId
        );
        if (pendingRoutine && Array.isArray(pendingRoutine.workout_exercises)) {
          templateRows = pendingRoutine.workout_exercises;
        } else {
          const cachedTraining = await readOfflineCache(user.id, 'training');
          const cachedTpl = (cachedTraining?.templates || []).find(
            (t) => t.id === resolvedTemplateId
          );
          if (cachedTpl && Array.isArray(cachedTpl.workout_exercises)) {
            templateRows = cachedTpl.workout_exercises;
          }
        }
      }

      if (templateRows.length === 0 && resolvedTemplateId) {
        const builtinTpl = BUILTIN_WORKOUT_TEMPLATES.find(
          (t) =>
            t.id === resolvedTemplateId ||
            (workoutName && t.name.toLowerCase() === String(workoutName).toLowerCase())
        );
        if (builtinTpl && Array.isArray(builtinTpl.workout_exercises)) {
          const byName = new Map(
            mergedCatalogExercises.map((item) => [String(item.name || '').toLowerCase().trim(), item])
          );
          templateRows = builtinTpl.workout_exercises.map((we) => {
            const targetName = String(we?.exercises?.name || '').toLowerCase().trim();
            const matchedEx = byName.get(targetName) || {
              id: `builtin-${targetName.replace(/[^a-z0-9]+/g, '-')}`,
              ...we.exercises,
            };
            return {
              ...we,
              exercises: matchedEx,
            };
          });
        }
      }

      if (templateRows.length > 0) {
        const mappedTemplateExercises = templateRows
          .filter((te) => Boolean(te?.exercises))
          .map((te) => {
            const exObj = te.exercises;
            const isCompound = inferIsCompound(exObj);
            const targetRepRange = deriveRepRange(te.reps);
            const equipmentType = exObj.equipment_type || 'free_weight';
            const overload = calculateProgressiveOverload(
              historyMap[exObj.id] || [],
              targetRepRange,
              equipmentType,
              isCompound
            );

            const prefillWeight =
              overload.recommendation.suggestedWeightKg > 0
                ? String(overload.recommendation.suggestedWeightKg)
                : Number(te.weight_kg) > 0
                  ? String(te.weight_kg)
                  : '0';

            const prefillReps =
              overload.recommendation.suggestedReps > 0
                ? String(overload.recommendation.suggestedReps)
                : te.reps?.toString() || '10';

            const setCount = Math.max(1, Number(te.sets) || 3);

            return {
              id: exObj.id,
              name: exObj.name,
              category: exObj.category || 'strength',
              equipment_type: equipmentType,
              muscle_groups: Array.isArray(exObj.muscle_groups) ? exObj.muscle_groups : [],
              secondary_muscles: Array.isArray(exObj.secondary_muscles)
                ? exObj.secondary_muscles
                : [],
              isCompound,
              targetRepRange,
              templateRestSeconds: Number(te.rest_seconds) > 0 ? Number(te.rest_seconds) : null,
              sets: Array.from({ length: setCount }).map(() => ({
                id: createSetId(),
                reps: prefillReps,
                weight: prefillWeight,
                completed: false,
              })),
            };
          });

        setSessionExercises(mappedTemplateExercises);
      }
    } catch (e) {
      if (__DEV__) console.error('WorkoutPlayer fetchData error:', e);
    } finally {
      hasHydratedRef.current = true;
      setLoading(false);
    }
  };

  const refreshExerciseHistory = async () => {
    try {
      const user = await getAuthenticatedUser();
      if (!user) return null;

      const { data: historySessions } = await supabase
        .from('workout_sessions')
        .select(
          'id, started_at, workout_session_exercises(exercise_id, exercise_sets(weight_kg, reps_completed, is_warmup))'
        )
        .eq('user_id', user.id)
        .order('started_at', { ascending: false })
        .limit(25);

      if (historySessions) {
        const nextMap = buildHistoryMap(historySessions);
        setHistoryByExerciseId(nextMap);
        return nextMap;
      }
      return null;
    } catch {
      return null;
    }
  };

  const showAlert = useCallback((title, message, type = 'error') => {
    Haptics.notificationAsync(
      type === 'success'
        ? Haptics.NotificationFeedbackType.Success
        : Haptics.NotificationFeedbackType.Error
    ).catch(() => {});
    setAlertConfig({ visible: true, type, title, message });
  }, []);

  const buildCurrentDraftPayload = useCallback(
    () => ({
      workoutName: activeWorkoutTitle,
      resolvedTemplateId,
      mode,
      startTime,
      endTime,
      hasEditedEndTime: hasEditedEndTimeRef.current,
      workoutDateIso: workoutDate.toISOString(),
      sessionNotes,
      feeling,
      sessionExercises: sessionExercisesRef.current,
    }),
    [activeWorkoutTitle, resolvedTemplateId, mode, startTime, endTime, workoutDate, sessionNotes, feeling]
  );

  // Immediately flush workout draft when app goes to background so last-second edits are never lost
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (
        (nextState === 'background' || nextState === 'inactive') &&
        hasHydratedRef.current &&
        sessionExercisesRef.current.length > 0
      ) {
        saveActiveWorkoutDraft(buildCurrentDraftPayload());
      }
    });
    return () => sub?.remove?.();
  }, [buildCurrentDraftPayload]);

  // Guard Android hardware back button & iOS swipe-back during active workout
  useEffect(() => {
    const onHardwareBack = () => {
      if (saving) return true;
      if (showExerciseSearch) {
        setShowExerciseSearch(false);
        return true;
      }
      if (showRoutineModal) {
        setShowRoutineModal(false);
        return true;
      }
      if (showExitModal) {
        setShowExitModal(false);
        return true;
      }
      if (currentStep === 0 && mode === 'guided') {
        allowExitRef.current = true;
        return false;
      }
      if (sessionExercisesRef.current.length > 0 && !allowExitRef.current) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        setShowExitModal(true);
        return true;
      }
      return false;
    };

    const backSub = BackHandler.addEventListener('hardwareBackPress', onHardwareBack);
    const unsubBeforeRemove = navigation.addListener('beforeRemove', (e) => {
      if (allowExitRef.current || sessionExercisesRef.current.length === 0 || (currentStep === 0 && mode === 'guided')) return;
      e.preventDefault();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      setShowExitModal(true);
    });

    return () => {
      backSub.remove();
      unsubBeforeRemove();
    };
  }, [navigation, saving, showExerciseSearch, showRoutineModal, showExitModal, currentStep, mode]);

  const handleClosePress = () => {
    if (saving) return;
    if (sessionExercises.length === 0) {
      allowExitRef.current = true;
      navigation.goBack();
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setShowExitModal(true);
  };

  const handlePauseAndSaveDraft = async () => {
    await saveActiveWorkoutDraft(buildCurrentDraftPayload());
    setRestTimer((prev) => ({ ...prev, visible: false }));
    setShowExitModal(false);
    allowExitRef.current = true;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    navigation.goBack();
  };

  const handleDiscardWorkout = async () => {
    await clearActiveWorkoutDraft();
    setRestTimer((prev) => ({ ...prev, visible: false }));
    setShowExitModal(false);
    allowExitRef.current = true;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    navigation.goBack();
  };

  const openSaveRoutineModal = () => {
    if (sessionExercises.length === 0) {
      showAlert('Empty Session', 'Add at least one exercise before saving a routine.');
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const genericTitles = new Set(['new session', 'new workout', 'quick workout', 'guided session']);
    if (!routineName.trim()) {
      const candidate = String(activeWorkoutTitle || '').trim();
      if (candidate && !genericTitles.has(candidate.toLowerCase())) {
        setRoutineName(candidate);
      }
    }
    setShowRoutineModal(true);
  };

  const handleSaveAsRoutine = async () => {
    const cleanTitle = routineName.trim();
    if (!cleanTitle || savingRoutine) {
      showAlert('Routine Name', 'Enter a name for your custom workout routine.');
      return;
    }
    if (sessionExercises.length === 0) return;

    setSavingRoutine(true);
    const muscleSet = new Set();
    sessionExercises.forEach((ex) => {
      (ex.muscle_groups || []).forEach((m) => {
        if (m) muscleSet.add(String(m).toLowerCase());
      });
    });

    const queueRoutineOffline = async (uid) => {
      await enqueueOfflineAction(uid, 'SAVE_ROUTINE', {
        localId: createOfflineId('routine'),
        name: cleanTitle,
        description: `${sessionExercises.length} exercises • Custom Routine`,
        target_muscle_groups: Array.from(muscleSet).slice(0, 5),
        sessionExercises,
      });
      setActiveWorkoutTitle(cleanTitle);
      setShowRoutineModal(false);
      showAlert(
        'Routine Saved Offline',
        `"${cleanTitle}" is saved on your device and will sync automatically when you are back online.`,
        'success'
      );
    };

    try {
      const user = await getAuthenticatedUser();
      if (!user) throw new Error('Please sign in again to save routines.');

      if (!useNetworkStore.getState().isOnline) {
        await queueRoutineOffline(user.id);
        return;
      }

      const resolvedExerciseIds = await Promise.all(
        sessionExercises.map((ex) => ensureDatabaseExerciseId(ex, user.id))
      );

      const { data: createdWorkout, error: wErr } = await supabase
        .from('workouts')
        .insert({
          name: cleanTitle,
          description: `${sessionExercises.length} exercises • Custom Routine`,
          difficulty: 'intermediate',
          estimated_duration_minutes: Math.max(20, sessionExercises.length * 10),
          category: 'Strength',
          is_public: false,
          is_template: true,
          created_by: user.id,
          target_muscle_groups: Array.from(muscleSet).slice(0, 5),
        })
        .select('id')
        .single();

      if (wErr) throw wErr;

      const templateExercisesPayload = sessionExercises.map((ex, idx) => {
        const parsedW = parseFloat(ex.sets?.[0]?.weight);
        return {
          workout_id: createdWorkout.id,
          exercise_id: resolvedExerciseIds[idx],
          order_index: idx + 1,
          sets: Math.max(1, ex.sets.length),
          reps: String(ex.sets?.[0]?.reps || ex.targetRepRange || '10'),
          weight_kg: Number.isFinite(parsedW) && parsedW > 0 ? parsedW : null,
          rest_seconds:
            Number(ex.templateRestSeconds) > 0
              ? Number(ex.templateRestSeconds)
              : getRecommendedRestSeconds(
                  ex.targetRepRange || 10,
                  ex.category || 'strength',
                  ex.isCompound !== false
                ),
        };
      });

      const { error: teErr } = await supabase
        .from('workout_exercises')
        .insert(templateExercisesPayload);
      if (teErr) throw teErr;

      setActiveWorkoutTitle(cleanTitle);
      setShowRoutineModal(false);
      showAlert(
        'Routine Saved',
        `"${cleanTitle}" is now saved in your Workout Templates on the Track tab.`,
        'success'
      );
    } catch (err) {
      const user = await getAuthenticatedUser();
      if (user && isNetworkError(err)) {
        await queueRoutineOffline(user.id);
        return;
      }
      if (__DEV__) console.error('Save routine error:', err);
      showAlert('Could Not Save Routine', err?.message || 'Please check your connection and try again.');
    } finally {
      setSavingRoutine(false);
    }
  };

  const addExercise = (ex, latestHistoryMap = null) => {
    if (sessionExercises.length >= 50) {
      showAlert('Session Limit', 'A single workout session can include up to 50 exercises.');
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    const activeMap = latestHistoryMap || historyByExerciseId;
    const isCompound = inferIsCompound(ex);
    const targetRepRange = '8-12';
    const equipmentType = ex.equipment_type || 'free_weight';
    const overload = calculateProgressiveOverload(
      activeMap[ex.id] || [],
      targetRepRange,
      equipmentType,
      isCompound
    );

    const prefillWeight =
      overload.recommendation.suggestedWeightKg > 0
        ? String(overload.recommendation.suggestedWeightKg)
        : '0';
    const prefillReps =
      overload.recommendation.suggestedReps > 0
        ? String(overload.recommendation.suggestedReps)
        : '10';

    const newSessionEx = {
      id: ex.id,
      name: ex.name,
      category: ex.category || 'strength',
      equipment_type: equipmentType,
      muscle_groups: Array.isArray(ex.muscle_groups) ? ex.muscle_groups : [],
      secondary_muscles: Array.isArray(ex.secondary_muscles) ? ex.secondary_muscles : [],
      isCompound,
      targetRepRange,
      templateRestSeconds: null,
      sets: Array.from({ length: 3 }).map(() => ({
        id: createSetId(),
        reps: prefillReps,
        weight: prefillWeight,
        completed: false,
      })),
    };

    setSessionExercises((prev) => [...prev, newSessionEx]);
    setShowExerciseSearch(false);
    setSearchQuery('');
    setShowCustomForm(false);
    setCustomName('');

    if (Object.keys(activeMap).length === 0) {
      refreshExerciseHistory();
    }
  };

  const handleCreateCustomExercise = async (overrideName) => {
    const rawTitle = typeof overrideName === 'string' ? overrideName : customName;
    const trimmedName = String(rawTitle || '').trim().slice(0, 80);
    if (!trimmedName || creatingCustom) {
      showAlert('Exercise Name', 'Enter a valid name for your custom exercise.');
      return;
    }

    setCreatingCustom(true);
    const targetMuscle = selectedMuscleFilter !== 'All' ? selectedMuscleFilter : 'chest';

    const addLocalOfflineExercise = (uid) => {
      const localEx = {
        id: createOfflineId('ex'),
        name: trimmedName,
        category: 'strength',
        equipment_type: 'free_weight',
        muscle_groups: [targetMuscle],
        is_active: true,
        created_by: uid,
      };
      setExercises((prev) => {
        const next = [localEx, ...prev];
        next.sort((a, b) => String(a.name).localeCompare(String(b.name)));
        return next;
      });
      addExercise(localEx);
    };

    try {
      const user = await getAuthenticatedUser();
      if (!user) {
        showAlert('Authentication', 'Please sign in again to create custom exercises.');
        return;
      }

      if (!useNetworkStore.getState().isOnline) {
        addLocalOfflineExercise(user.id);
        return;
      }

      const { data: createdEx, error } = await supabase
        .from('exercises')
        .insert({
          name: trimmedName,
          category: 'strength',
          equipment_type: 'free_weight',
          muscle_groups: [targetMuscle],
          is_active: true,
          created_by: user.id,
        })
        .select()
        .single();

      if (error) throw error;

      if (createdEx) {
        setExercises((prev) => {
          const next = [createdEx, ...prev.filter((item) => item.id !== createdEx.id)];
          next.sort((a, b) => String(a.name).localeCompare(String(b.name)));
          return next;
        });
        addExercise(createdEx);
      }
    } catch (err) {
      const user = await getAuthenticatedUser();
      if (user && isNetworkError(err)) {
        addLocalOfflineExercise(user.id);
        return;
      }
      if (__DEV__) console.error('Custom exercise insert error:', err);
      showAlert('Could Not Create', err?.message || 'Unable to save custom exercise right now.');
    } finally {
      setCreatingCustom(false);
    }
  };

  const updateSet = useCallback((exIdx, setIdx, field, val) => {
    let sanitized = '';
    if (field === 'reps') {
      const digits = val.replace(/[^0-9]/g, '').slice(0, 4);
      const num = parseInt(digits, 10);
      sanitized = digits && Number.isFinite(num) && num > 1000 ? '1000' : digits;
    } else {
      const normalized = val.replace(/,/g, '.').replace(/[^0-9.]/g, '').slice(0, 7);
      const parts = normalized.split('.');
      const merged = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : normalized;
      const num = parseFloat(merged);
      sanitized = merged && Number.isFinite(num) && num > 1500 ? '1500' : merged;
    }

    setSessionExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s, si) => (si === setIdx ? { ...s, [field]: sanitized } : s)),
        };
      })
    );
  }, []);

  const addSetToExercise = useCallback((exIdx) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setSessionExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx || ex.sets.length >= 50) return ex;
        const lastSet = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              id: createSetId(),
              reps: lastSet?.reps || '10',
              weight: lastSet?.weight || '0',
              completed: false,
            },
          ],
        };
      })
    );
  }, []);

  const removeSetFromExercise = useCallback((exIdx, setIdx) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setSessionExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx || ex.sets.length <= 1) return ex;
        return {
          ...ex,
          sets: ex.sets.filter((_, si) => si !== setIdx),
        };
      })
    );
  }, []);

  const removeExercise = useCallback((exIdx) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setSessionExercises((prev) => prev.filter((_, i) => i !== exIdx));
  }, []);

  const toggleSetComplete = useCallback((exIdx, setIdx) => {
    const targetEx = sessionExercisesRef.current[exIdx];
    const targetSet = targetEx?.sets?.[setIdx];
    if (!targetEx || !targetSet) return;

    const nextCompleted = !targetSet.completed;

    setSessionExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s, si) =>
            si === setIdx ? { ...s, completed: nextCompleted } : s
          ),
        };
      })
    );

    if (nextCompleted) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      const resolvedRest =
        Number(targetEx.templateRestSeconds) > 0
          ? Number(targetEx.templateRestSeconds)
          : getRecommendedRestSeconds(
              parseInt(targetSet.reps, 10) || targetEx.targetRepRange || 10,
              targetEx.category || 'strength',
              targetEx.isCompound !== false
            );

      setRestTimer((prev) => ({
        visible: true,
        duration: resolvedRest,
        label: `Rest: ${targetEx.name} (Set ${setIdx + 1})`,
        key: prev.key + 1,
      }));
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  }, []);

  const applyOverloadTarget = useCallback((exIdx, recommendation) => {
    if (!recommendation) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});

    setSessionExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        const allCompleted = ex.sets.every((s) => s.completed);
        const hasWeightTarget = Number(recommendation.suggestedWeightKg) > 0;
        const hasRepsTarget = Number(recommendation.suggestedReps) > 0;

        return {
          ...ex,
          sets: ex.sets.map((s) => {
            if (s.completed && !allCompleted) return s;
            return {
              ...s,
              weight: hasWeightTarget ? String(recommendation.suggestedWeightKg) : s.weight,
              reps: hasRepsTarget ? String(recommendation.suggestedReps) : s.reps,
            };
          }),
        };
      })
    );
  }, []);

  const validateWorkout = () => {
    if (sessionExercises.length === 0) {
      showAlert('Empty Session', 'Add at least one exercise to your workout.');
      return false;
    }

    const start = parseInputTime(startTime);
    const end = parseInputTime(endTime);

    if (!start || !end) {
      showAlert('Invalid Time', 'Please enter time in HH:mm format (e.g., 20:30).');
      return false;
    }

    if (durationMinutes <= 0) {
      showAlert('Timing Error', 'End time cannot be the same as start time.');
      return false;
    }

    for (let i = 0; i < sessionExercises.length; i += 1) {
      const ex = sessionExercises[i];
      if (ex.sets.length === 0) {
        showAlert('Audit Error', `${ex.name} has no sets. Remove it or add a set.`);
        return false;
      }
      for (let s = 0; s < ex.sets.length; s += 1) {
        const reps = parseInt(ex.sets[s].reps, 10);
        if (!reps || reps <= 0) {
          showAlert('Invalid Data', `Set ${s + 1} of ${ex.name} is missing reps.`);
          return false;
        }
      }
    }
    return true;
  };

  const evaluateAndUnlockAchievements = async (userId, currentSessionVolumeKg) => {
    try {
      const [achRes, earnedRes, sessionsRes] = await Promise.all([
        supabase.from('achievements').select('*').eq('is_active', true),
        supabase.from('user_achievements').select('achievement_id').eq('user_id', userId),
        supabase
          .from('workout_sessions')
          .select(
            'id, started_at, workout_session_exercises(exercise_sets(weight_kg, reps_completed, is_warmup))'
          )
          .eq('user_id', userId),
      ]);

      const activeAchievements = achRes.data || [];
      if (activeAchievements.length === 0) return;

      const earnedIds = new Set((earnedRes.data || []).map((ua) => ua.achievement_id));
      const allSessions = sessionsRes.data || [];

      const totalWorkouts = allSessions.length;
      const nowMs = Date.now();
      const sevenDaysAgoMs = nowMs - 7 * 24 * 3600 * 1000;
      const thirtyDaysAgoMs = nowMs - 30 * 24 * 3600 * 1000;

      let workoutsInWeek = 0;
      let workoutsInMonth = 0;
      let morningWorkouts = 0;
      let lifetimeVolumeKg = 0;
      let maxSessionVolumeKg = Number(currentSessionVolumeKg) || 0;

      allSessions.forEach((sess) => {
        const startedDate = sess?.started_at ? new Date(sess.started_at) : null;
        if (startedDate && !Number.isNaN(startedDate.getTime())) {
          const ts = startedDate.getTime();
          if (ts >= sevenDaysAgoMs) workoutsInWeek += 1;
          if (ts >= thirtyDaysAgoMs) workoutsInMonth += 1;
          if (startedDate.getHours() < 9) morningWorkouts += 1;
        }

        let sessVol = 0;
        (sess?.workout_session_exercises || []).forEach((wse) => {
          (wse?.exercise_sets || []).forEach((st) => {
            if (st?.is_warmup === true) return;
            sessVol += (Number(st.weight_kg) || 0) * (Number(st.reps_completed) || 0);
          });
        });
        lifetimeVolumeKg += sessVol;
        if (sessVol > maxSessionVolumeKg) {
          maxSessionVolumeKg = sessVol;
        }
      });

      const currentStreak = calculateStreak(allSessions);

      const newlyEarnedRows = [];
      activeAchievements.forEach((ach) => {
        if (earnedIds.has(ach.id)) return;
        const reqVal = Number(ach.requirement_value) || 0;
        if (reqVal <= 0) return;

        let qualified = false;
        switch (ach.requirement_type) {
          case 'workouts_completed':
            qualified = totalWorkouts >= reqVal;
            break;
          case 'workouts_in_week':
            qualified = workoutsInWeek >= reqVal;
            break;
          case 'workouts_in_month':
            qualified = workoutsInMonth >= reqVal;
            break;
          case 'morning_workouts':
            qualified = morningWorkouts >= reqVal;
            break;
          case 'session_volume_kg':
            qualified = maxSessionVolumeKg >= reqVal;
            break;
          case 'lifetime_volume_kg':
            qualified = lifetimeVolumeKg >= reqVal;
            break;
          case 'streak_days':
            qualified = currentStreak >= reqVal;
            break;
          default:
            qualified = false;
        }

        if (qualified) {
          newlyEarnedRows.push({
            user_id: userId,
            achievement_id: ach.id,
            earned_at: new Date().toISOString(),
          });
        }
      });

      if (newlyEarnedRows.length > 0) {
        await supabase.from('user_achievements').insert(newlyEarnedRows);
      }
    } catch (achErr) {
      if (__DEV__) console.warn('Non-blocking achievement check skipped:', achErr?.message || achErr);
    }
  };

  const ensureDatabaseExerciseId = async (ex, userId) => {
    if (isValidUuid(ex?.id)) {
      return ex.id;
    }
    const cleanName = String(ex?.name || '').trim();
    const { data: existing } = await supabase
      .from('exercises')
      .select('id')
      .ilike('name', cleanName)
      .limit(1)
      .maybeSingle();

    if (existing?.id) {
      return existing.id;
    }

    const { data: created, error: createErr } = await supabase
      .from('exercises')
      .insert({
        name: cleanName || 'Custom Exercise',
        category: ex?.category || 'strength',
        equipment_type: ex?.equipment_type || 'free_weight',
        muscle_groups: Array.isArray(ex?.muscle_groups) ? ex.muscle_groups : [],
        secondary_muscles: Array.isArray(ex?.secondary_muscles) ? ex.secondary_muscles : [],
        is_active: true,
        created_by: userId,
      })
      .select('id')
      .single();

    if (createErr) throw createErr;
    return created.id;
  };

  const saveWorkout = async () => {
    if (!validateWorkout() || saving) return;
    setSaving(true);

    const startD = parseInputTime(startTime);
    const endD = parseInputTime(endTime);
    if (endD < startD) {
      if (mode === 'guided' && guidedStartRef.current) {
        endD.setDate(endD.getDate() + 1);
      } else {
        startD.setDate(startD.getDate() - 1);
      }
    }
    const durSeconds = durationMinutes * 60;
    const totalSessionVol = totalVolume;
    const cleanCalories = Math.min(25000, Math.max(0, parseInt(calories, 10) || 0));
    const cleanNotes = sessionNotes.trim().slice(0, 1000);

    const workoutQueuePayload = {
      localId: createOfflineId('workout'),
      workoutName: activeWorkoutTitle || workoutName || 'Workout Session',
      resolvedTemplateId: isValidUuid(resolvedTemplateId) ? resolvedTemplateId : null,
      started_at: startD.toISOString(),
      completed_at: endD.toISOString(),
      duration_seconds: Math.min(86400, Math.max(0, durSeconds)),
      notes: cleanNotes,
      feeling,
      calories_burned: cleanCalories,
      sessionExercises,
    };

    const finishSaveOffline = async (userId, partialSessionId = null) => {
      await enqueueOfflineAction(userId, 'SAVE_WORKOUT', workoutQueuePayload, {
        partialState: partialSessionId ? { createdSessionId: partialSessionId } : null,
      });
      trackAppEvent('workout_completed', {
        mode,
        exercise_count: sessionExercises.length,
        duration_minutes: durationMinutes,
        calories_burned: cleanCalories,
        saved_offline: true,
      }).catch(() => {});
      await clearActiveWorkoutDraft();
      setRestTimer((prev) => ({ ...prev, visible: false }));
      allowExitRef.current = true;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      navigation.reset({
        index: 0,
        routes: [{ name: 'MainTabs', params: { screen: 'History' } }],
      });
    };

    let createdSessionId = null;

    try {
      const user = await getAuthenticatedUser();
      if (!user) throw new Error('Auth expired');

      if (!useNetworkStore.getState().isOnline) {
        await finishSaveOffline(user.id);
        return;
      }

      const [resolvedExerciseIds, sessionRes] = await Promise.all([
        Promise.all(sessionExercises.map((ex) => ensureDatabaseExerciseId(ex, user.id))),
        supabase
          .from('workout_sessions')
          .insert({
            user_id: user.id,
            workout_id: isValidUuid(resolvedTemplateId) ? resolvedTemplateId : null,
            started_at: startD.toISOString(),
            completed_at: endD.toISOString(),
            duration_seconds: Math.min(86400, Math.max(0, durSeconds)),
            status: 'completed',
            notes: cleanNotes,
            feeling,
            calories_burned: cleanCalories,
          })
          .select()
          .single(),
      ]);

      const { data: session, error: sErr } = sessionRes;
      if (sErr) throw sErr;
      createdSessionId = session.id;

      const sessionExercisesPayload = sessionExercises.map((_, i) => ({
        session_id: session.id,
        exercise_id: resolvedExerciseIds[i],
        order_index: i,
      }));

      const { data: insertedSessionExRows, error: seErr } = await supabase
        .from('workout_session_exercises')
        .insert(sessionExercisesPayload)
        .select('id, order_index');

      if (seErr) throw seErr;

      const sessionExIdByOrder = new Map(
        (insertedSessionExRows || []).map((row) => [row.order_index, row.id])
      );

      const allSetsToInsert = [];
      sessionExercises.forEach((ex, i) => {
        const sExId = sessionExIdByOrder.get(i);
        if (!sExId) return;
        ex.sets.forEach((set, sIdx) => {
          allSetsToInsert.push({
            session_exercise_id: sExId,
            set_number: sIdx + 1,
            reps_completed: parseInt(set.reps, 10),
            weight_kg: parseFloat(set.weight) || 0,
          });
        });
      });

      if (allSetsToInsert.length > 0) {
        const { error: setsErr } = await supabase.from('exercise_sets').insert(allSetsToInsert);
        if (setsErr) throw setsErr;
      }

      await clearActiveWorkoutDraft();

      const currentCompletedSession = {
        started_at: startD.toISOString(),
        completed_at: endD.toISOString(),
        workout_id: isValidUuid(resolvedTemplateId) ? resolvedTemplateId : null,
        name: activeWorkoutTitle || workoutName || 'Workout Session',
        workout_session_exercises: sessionExercises.map((ex) => ({
          name: ex.name,
          exercises: { name: ex.name, muscle_groups: ex.muscle_groups },
          exercise_sets: (ex.sets || []).map((s) => ({
            reps_completed: parseInt(s.reps, 10) || 0,
            weight_kg: parseFloat(s.weight) || 0,
            is_warmup: false,
          })),
        })),
      };

      syncSmartNotifications({
        sessions: [currentCompletedSession, ...(recentSessionsRef.current || [])],
        goal: userProfile?.goal || 'muscle_gain',
        force: true,
      }).catch(() => {});

      // Safe non-blocking milestone check (bounded so navigation never stalls)
      await Promise.race([
        evaluateAndUnlockAchievements(user.id, totalSessionVol),
        new Promise((resolve) => setTimeout(resolve, 2000)),
      ]);

      setRestTimer((prev) => ({ ...prev, visible: false }));
      allowExitRef.current = true;
      trackAppEvent('workout_completed', {
        mode,
        exercise_count: sessionExercises.length,
        duration_minutes: durationMinutes,
        calories_burned: cleanCalories,
        saved_offline: false,
      }).catch(() => {});
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      navigation.reset({
        index: 0,
        routes: [{ name: 'MainTabs', params: { screen: 'History' } }],
      });
    } catch (e) {
      const user = await getAuthenticatedUser();
      if (user && isNetworkError(e)) {
        await finishSaveOffline(user.id, createdSessionId);
        return;
      }
      if (__DEV__) console.error('saveWorkout error:', e);
      showAlert('Error', 'Could not save workout. Try again.');
    } finally {
      setSaving(false);
    }
  };

  const filteredExercises = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (!matchesMuscleFilter(ex, selectedMuscleFilter)) return false;
      if (!q) return true;
      const nameMatch = String(ex.name || '').toLowerCase().includes(q);
      const eqMatch = String(ex.equipment_type || '').toLowerCase().replace(/_/g, ' ').includes(q);
      const mgMatch = Array.isArray(ex.muscle_groups)
        ? ex.muscle_groups.some((m) => String(m).toLowerCase().includes(q))
        : false;
      return nameMatch || eqMatch || mgMatch;
    });
  }, [exercises, searchQuery, selectedMuscleFilter]);

  const hasExactExerciseMatch = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return exercises.some((ex) => String(ex.name || '').trim().toLowerCase() === q);
  }, [exercises, searchQuery]);

  const completedSetsStats = useMemo(() => {
    let total = 0;
    let done = 0;
    sessionExercises.forEach((ex) => {
      ex.sets.forEach((s) => {
        total += 1;
        if (s.completed) done += 1;
      });
    });
    return { total, done };
  }, [sessionExercises]);

  if (loading) {
    return (
      <View className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator color="#FF5722" size="large" />
      </View>
    );
  }

  // GUIDED INTRO
  if (currentStep === 0 && mode === 'guided') {
    return (
      <SafeAreaView className="flex-1 bg-gray-900 justify-center items-center">
        {countdown !== null ? (
          <View className="items-center">
            <Text className="text-white text-[160px] font-black">{countdown}</Text>
            <Text className="text-orange-500 font-black text-2xl uppercase tracking-[12px]">
              Get Set
            </Text>
          </View>
        ) : (
          <View className="items-center px-10 w-full">
            <View className="bg-orange-500 w-24 h-24 rounded-[32px] items-center justify-center mb-10 shadow-2xl shadow-orange-500/40">
              <Play color="white" size={40} fill="white" />
            </View>
            <Text className="text-white text-4xl font-black text-center mb-2">Ready?</Text>
            <Text className="text-white/40 text-center text-lg mb-12 font-medium">
              {workoutName || 'Guided Session'}
            </Text>
            <TouchableOpacity activeOpacity={0.85}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
                setCountdown(3);
              }}
              className="bg-white w-full py-6 rounded-[32px] items-center"
            >
              <Text className="text-gray-900 font-black text-xl uppercase tracking-widest">
                Start Now
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => {
                allowExitRef.current = true;
                navigation.goBack();
              }}
              className="mt-8 p-4"
            >
              <Text className="text-white/30 font-black uppercase text-xs tracking-widest">
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </SafeAreaView>
    );
  }

  // UNIFIED LOG SCREEN
  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'bottom']}>
      <View className="px-6 py-4 flex-row items-center justify-between">
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleClosePress}
          className="bg-gray-100 p-3 rounded-2xl"
          disabled={saving}
        >
          <X color="#6B7280" size={24} />
        </TouchableOpacity>

        {completedSetsStats.total > 0 && (
          <View className="bg-gray-100 px-3.5 py-2 rounded-full flex-row items-center">
            <Check color={completedSetsStats.done > 0 ? '#22C55E' : '#9CA3AF'} size={14} />
            <Text className="text-gray-700 font-black text-[10px] uppercase tracking-wider ml-1.5">
              {completedSetsStats.done}/{completedSetsStats.total} Sets
            </Text>
          </View>
        )}

        <TouchableOpacity activeOpacity={0.85} 
          onPress={saveWorkout}
          disabled={saving}
          className={`w-12 h-12 rounded-2xl items-center justify-center shadow-lg ${
            saving ? 'bg-gray-200' : 'bg-orange-500 shadow-orange-500/30'
          }`}
        >
          {saving ? (
            <ActivityIndicator color="#9CA3AF" size="small" />
          ) : (
            <Check color="white" size={24} />
          )}
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
      <ScrollView
        className="flex-1 px-6 pt-2"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: restTimer.visible ? 40 : 80 }}
      >
        {/* GLOBAL HEADER */}
        <FadeInView delay={50} className="mb-6">
          {isEditingTitle ? (
            <View className="flex-row items-center bg-gray-50 border border-orange-300 rounded-2xl px-4 py-2">
              <TextInput
                ref={titleInputRef}
                value={activeWorkoutTitle}
                onChangeText={setActiveWorkoutTitle}
                placeholder="Workout name"
                placeholderTextColor="#9CA3AF"
                maxLength={60}
                autoFocus
                selectTextOnFocus
                returnKeyType="done"
                onSubmitEditing={() => {
                  setActiveWorkoutTitle((prev) => prev.trim() || workoutName || 'New Workout');
                  setIsEditingTitle(false);
                }}
                onBlur={() => {
                  setActiveWorkoutTitle((prev) => prev.trim() || workoutName || 'New Workout');
                  setIsEditingTitle(false);
                }}
                className="flex-1 text-2xl font-black text-gray-900 p-0"
              />
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setActiveWorkoutTitle((prev) => prev.trim() || workoutName || 'New Workout');
                  setIsEditingTitle(false);
                }}
                className="bg-[#FF5722] p-2 rounded-xl ml-2"
              >
                <Check color="white" size={16} strokeWidth={3} />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setIsEditingTitle(true);
              }}
              className="flex-row items-center"
            >
              <Text
                className="text-4xl font-black text-gray-900 shrink"
                numberOfLines={2}
              >
                {activeWorkoutTitle}
              </Text>
              <View className="bg-gray-100 p-2 rounded-xl ml-2.5 shrink-0">
                <Pencil color="#6B7280" size={16} />
              </View>
            </TouchableOpacity>
          )}
        </FadeInView>

        {/* 1. TOP STATS */}
        <FadeInView delay={120}>
          <View className="flex-row mb-6">
            <View className="bg-gray-900 flex-[1.5] p-6 rounded-[32px] justify-center shadow-xl shadow-gray-900/10 mr-3">
              <Text className="text-white/40 font-black text-[8px] uppercase tracking-widest mb-1">
                Total Weight
              </Text>
              <Text className="text-white text-3xl font-black">
                {totalVolume.toLocaleString()} kg
              </Text>
            </View>
            <View className="bg-orange-500 flex-1 p-6 rounded-[32px] justify-center shadow-xl shadow-orange-500/10">
              <Text className="text-white/60 font-black text-[8px] uppercase tracking-widest mb-1">
                Duration
              </Text>
              <Text className="text-white text-2xl font-black">{durationMinutes} min</Text>
            </View>
          </View>
        </FadeInView>

        {/* 2. DATE & TIME CONTROLS */}
        <FadeInView delay={200}>
          <View className="bg-gray-50 rounded-[32px] p-6 mb-8 border border-gray-100">
            <View className="mb-5">
              <Text className="text-gray-400 font-black text-[8px] uppercase tracking-widest mb-3 text-center">
                Workout Date
              </Text>
              <TouchableOpacity activeOpacity={0.85}
                onPress={() => setShowDatePicker(true)}
                className="bg-white border border-gray-100 rounded-2xl px-5 py-4 flex-row items-center justify-between shadow-sm"
              >
                <Text className="text-gray-900 text-base font-black">
                  {format(workoutDate, 'EEEE, dd MMM yyyy')}
                </Text>
                <Calendar color="#FF5722" size={20} />
              </TouchableOpacity>

              {showDatePicker && (
                <DateTimePicker
                  value={workoutDate}
                  mode="date"
                  display="default"
                  maximumDate={new Date()}
                  onChange={(event, selectedDate) => {
                    setShowDatePicker(false);
                    if (selectedDate) setWorkoutDate(selectedDate);
                  }}
                />
              )}
            </View>

            <View className="h-[1px] bg-gray-100 w-full mb-5" />

            <View className="flex-row items-center justify-between" style={{ gap: 10 }}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setActiveTimePicker('start');
                }}
                className="flex-1 bg-white border border-gray-200 rounded-2xl py-3.5 px-3 items-center shadow-sm"
              >
                <Text className="text-gray-400 font-black text-[9px] uppercase tracking-widest mb-1.5">
                  Start Time
                </Text>
                <View className="flex-row items-center">
                  <Text className="text-gray-900 text-2xl font-black mr-1">{startTime}</Text>
                  <ChevronDown color="#9CA3AF" size={16} />
                </View>
              </TouchableOpacity>

              <ArrowRight color="#CBD5E1" size={18} />

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setActiveTimePicker('end');
                }}
                className="flex-1 bg-white border border-gray-200 rounded-2xl py-3.5 px-3 items-center shadow-sm"
              >
                <Text className="text-gray-400 font-black text-[9px] uppercase tracking-widest mb-1.5">
                  End Time
                </Text>
                <View className="flex-row items-center">
                  <Text className="text-gray-900 text-2xl font-black mr-1">{endTime}</Text>
                  <ChevronDown color="#9CA3AF" size={16} />
                </View>
              </TouchableOpacity>
            </View>

            <View className="mt-4">
              <Text className="text-gray-400 font-black text-[9px] uppercase tracking-widest mb-2.5 text-center">
                Quick Duration
              </Text>
              <View className="flex-row flex-wrap justify-center" style={{ gap: 8 }}>
                {QUICK_DURATION_OPTIONS.map((mins) => {
                  const isActive = durationMinutes === mins;
                  return (
                    <TouchableOpacity
                      key={mins}
                      activeOpacity={0.85}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        const parsedEnd = parseInputTime(endTime) || new Date();
                        const nextStart = subMinutes(parsedEnd, mins);
                        setStartTime(format(nextStart, 'HH:mm'));
                      }}
                      className={`px-3.5 py-2 rounded-full border ${
                        isActive
                          ? 'bg-[#FF5722] border-[#FF5722]'
                          : 'bg-white border-gray-200'
                      }`}
                    >
                      <Text
                        className={`font-black text-xs ${
                          isActive ? 'text-white' : 'text-gray-700'
                        }`}
                      >
                        {mins} min
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <TimeSelectModal
              visible={activeTimePicker !== null}
              title={activeTimePicker === 'start' ? 'Select Start Time' : 'Select End Time'}
              value={activeTimePicker === 'start' ? startTime : endTime}
              onClose={() => setActiveTimePicker(null)}
              onConfirm={(picked) => {
                if (activeTimePicker === 'start') {
                  setStartTime(picked);
                } else if (activeTimePicker === 'end') {
                  hasEditedEndTimeRef.current = true;
                  setEndTime(picked);
                }
                setActiveTimePicker(null);
              }}
            />
          </View>
        </FadeInView>

        {/* 3. EXERCISES LIST WITH PROGRESSIVE OVERLOAD & 1RM ENGINE */}
        <FadeInView delay={280}>
          <View className="flex-row items-center justify-between mb-5 px-1">
            <Text className="text-gray-900 font-black text-xl tracking-tight flex-1 pr-2" numberOfLines={1}>
              Exercises
            </Text>
            <View className="flex-row items-center shrink-0">
              {sessionExercises.length > 0 && (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={openSaveRoutineModal}
                  className="bg-orange-50 border border-orange-200 px-3.5 py-2.5 rounded-full flex-row items-center mr-2"
                >
                  <BookmarkCheck color="#FF5722" size={14} />
                  <Text className="text-[#FF5722] font-black text-[10px] uppercase tracking-wider ml-1.5">
                    Save Routine
                  </Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setShowExerciseSearch(true)}
                className="bg-gray-900 px-4 py-2.5 rounded-full flex-row items-center"
              >
                <Plus color="white" size={14} />
                <Text className="text-white font-black text-[10px] uppercase tracking-wider ml-1.5">
                  Add Exercise
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {sessionExercises.map((ex, exIdx) => (
            <SessionExerciseCard
              key={`${ex.id}_${exIdx}`}
              ex={ex}
              exIdx={exIdx}
              exerciseHistory={historyByExerciseId[ex.id]}
              onRemoveExercise={removeExercise}
              onApplyOverload={applyOverloadTarget}
              onUpdateSet={updateSet}
              onToggleSetComplete={toggleSetComplete}
              onRemoveSet={removeSetFromExercise}
              onAddSet={addSetToExercise}
            />
          ))}

          {sessionExercises.length === 0 ? (
            <TouchableOpacity activeOpacity={0.85}
              onPress={() => setShowExerciseSearch(true)}
              className="bg-gray-50 py-10 rounded-[36px] items-center border border-dashed border-gray-200 mb-8"
            >
              <Plus color="#D1D5DB" size={32} />
              <Text className="text-gray-400 font-black text-[10px] uppercase tracking-[2px] mt-4">
                Add your first exercise
              </Text>
            </TouchableOpacity>
          ) : null}
        </FadeInView>

        {/* 4. FEELING, CALORIES & NOTES */}
        <FadeInView delay={360}>
          <View className="bg-gray-50 rounded-[36px] p-6 mb-8 border border-gray-100">
            <Text className="text-gray-900 font-black text-lg mb-5">How was it?</Text>
            <View className="flex-row mb-6">
              {[
                { id: 'good', icon: Smile, mr: 'mr-3' },
                { id: 'neutral', icon: Meh, mr: 'mr-3' },
                { id: 'bad', icon: Frown, mr: '' },
              ].map((item) => {
                const IconComp = item.icon;
                const active = feeling === item.id;
                return (
                  <TouchableOpacity activeOpacity={0.85} 
                    key={item.id}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                      setFeeling(item.id);
                    }}
                    className={`flex-1 py-4 rounded-3xl items-center ${item.mr} ${
                      active ? 'bg-white shadow-md border border-orange-100' : 'bg-transparent'
                    }`}
                  >
                    <IconComp color={active ? '#FF5722' : '#D1D5DB'} size={32} />
                  </TouchableOpacity>
                );
              })}
            </View>

            <View className="flex-row items-center justify-between mb-6 bg-white p-5 rounded-3xl border border-gray-100">
              <View>
                <Text className="text-gray-400 font-black text-[10px] uppercase tracking-widest mb-1">
                  Total Burn
                </Text>
                <Text className="text-gray-900 font-black text-3xl">{calories} kcal</Text>
              </View>
              <View className="bg-orange-500/10 p-4 rounded-2xl">
                <Flame color="#FF5722" size={30} fill="#FF5722" />
              </View>
            </View>

            <TextInput
              className="bg-white rounded-3xl p-5 font-bold text-gray-900 border border-gray-100 h-24"
              placeholder="Training notes..."
              placeholderTextColor="#9CA3AF"
              multiline
              textAlignVertical="top"
              value={sessionNotes}
              onChangeText={setSessionNotes}
              maxLength={500}
            />
          </View>
        </FadeInView>

        <FadeInView delay={440}>
          <View className="mb-4">
            <AdBanner isPremium={isUserPremium} />
          </View>
        </FadeInView>
      </ScrollView>
      </KeyboardAvoidingView>

      {/* PINNED SMART REST TIMER BAR ABOVE SAFE AREA */}
      <RestTimerBar
        visible={restTimer.visible}
        durationSeconds={restTimer.duration}
        label={restTimer.label}
        timerKey={restTimer.key}
        onClose={() => setRestTimer((prev) => ({ ...prev, visible: false }))}
      />

      {/* UPGRADED EXERCISE LIBRARY MODAL */}
      <Modal
        visible={showExerciseSearch}
        animationType="slide"
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => setShowExerciseSearch(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          className="flex-1 bg-black/60 justify-end"
        >
          <View
            style={{ paddingBottom: Math.max(insets.bottom, 16) + 16 }}
            className="bg-white rounded-t-[44px] pt-7 h-[88%]"
          >
            {/* MODAL HEADER */}
            <View className="px-6 flex-row justify-between items-center mb-5">
              <View className="flex-1 mr-3">
                <Text className="text-2xl font-black text-gray-900">Exercise Library</Text>
                <Text className="text-gray-400 font-bold text-[10px] uppercase tracking-widest mt-0.5">
                  {filteredExercises.length} movements available
                </Text>
              </View>

              <View className="flex-row items-center">
                <TouchableOpacity activeOpacity={0.85}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                    if (!showCustomForm && searchQuery.trim() && !customName.trim()) {
                      setCustomName(searchQuery.trim());
                    }
                    setShowCustomForm((prev) => !prev);
                  }}
                  className={`px-3.5 py-2.5 rounded-2xl mr-2 flex-row items-center border ${
                    showCustomForm
                      ? 'bg-orange-500 border-orange-500'
                      : 'bg-orange-50 border-orange-100'
                  }`}
                >
                  <Plus color={showCustomForm ? 'white' : '#FF5722'} size={15} />
                  <Text
                    className={`font-black text-[10px] uppercase tracking-wider ml-1 ${
                      showCustomForm ? 'text-white' : 'text-[#FF5722]'
                    }`}
                  >
                    Custom
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity activeOpacity={0.85} 
                  onPress={() => {
                    setShowExerciseSearch(false);
                    setShowCustomForm(false);
                  }}
                  className="bg-gray-100 p-2.5 rounded-full"
                >
                  <X color="#6B7280" size={20} />
                </TouchableOpacity>
              </View>
            </View>

            {/* INLINE CREATE CUSTOM EXERCISE FORM */}
            {showCustomForm ? (
              <View className="mx-6 mb-4 bg-gray-50 border border-gray-200 rounded-3xl p-4">
                <Text className="text-gray-900 font-black text-xs uppercase tracking-wider mb-1">
                  + Create Custom Exercise
                </Text>
                <Text className="text-gray-400 font-bold text-[10px] mb-3">
                  Primary muscle:{' '}
                  {formatBadgeLabel(
                    selectedMuscleFilter !== 'All' ? selectedMuscleFilter : 'chest'
                  )}{' '}
                  (select a filter pill below to change)
                </Text>
                <View className="flex-row items-center">
                  <TextInput
                    className="flex-1 bg-white border border-gray-200 rounded-2xl px-4 h-12 font-bold text-gray-900 mr-2"
                    placeholder="e.g. Pendlay Row"
                    placeholderTextColor="#9CA3AF"
                    value={customName}
                    onChangeText={setCustomName}
                  />
                  <TouchableOpacity activeOpacity={0.85}
                    onPress={() => handleCreateCustomExercise()}
                    disabled={creatingCustom || !customName.trim()}
                    className={`h-12 px-5 rounded-2xl items-center justify-center ${
                      customName.trim() && !creatingCustom ? 'bg-[#FF5722]' : 'bg-gray-200'
                    }`}
                  >
                    {creatingCustom ? (
                      <ActivityIndicator color="white" size="small" />
                    ) : (
                      <Text className="text-white font-black text-[10px] uppercase tracking-wider">
                        Add
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            ) : null}

            {/* SEARCH INPUT */}
            <View className="mx-6 bg-gray-50 rounded-2xl flex-row items-center px-4 h-12 py-3 border border-gray-100 mb-4">
              <Search color="#9CA3AF" size={20} />
              <TextInput
                className="flex-1 ml-3 font-bold text-gray-900 p-0"
                placeholder="Search exercise, muscle, or equipment..."
                placeholderTextColor="#9CA3AF"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery.length > 0 ? (
                <TouchableOpacity activeOpacity={0.85}  onPress={() => setSearchQuery('')} className="p-1">
                  <X color="#9CA3AF" size={16} />
                </TouchableOpacity>
              ) : null}
            </View>

            {/* HORIZONTAL MUSCLE GROUP FILTER PILLS */}
            <View className="mb-3">
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ paddingHorizontal: 24 }}
              >
                {MUSCLE_FILTERS.map((muscle) => {
                  const active = selectedMuscleFilter === muscle;
                  return (
                    <TouchableOpacity activeOpacity={0.85}
                      key={muscle}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                        setSelectedMuscleFilter(muscle);
                      }}
                      className={`px-4 py-2 rounded-full mr-2 border ${
                        active
                          ? 'bg-gray-900 border-gray-900'
                          : 'bg-gray-50 border-gray-100'
                      }`}
                    >
                      <Text
                        className={`font-black text-[10px] uppercase tracking-wider ${
                          active ? 'text-white' : 'text-gray-500'
                        }`}
                      >
                        {formatBadgeLabel(muscle)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* INLINE QUICK-CREATE CTA WHEN SEARCHING */}
            {searchQuery.trim().length > 1 && !hasExactExerciseMatch && !showCustomForm ? (
              <TouchableOpacity activeOpacity={0.85} 
                onPress={() => handleCreateCustomExercise(searchQuery.trim())}
                disabled={creatingCustom}
                className="mx-6 mb-3 bg-orange-50 border border-orange-200 rounded-2xl p-3.5 flex-row items-center justify-between"
              >
                <View className="flex-row items-center flex-1 mr-3">
                  <View className="bg-[#FF5722] p-2 rounded-xl mr-3">
                    <Sparkles color="white" size={15} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-gray-900 font-black text-xs" numberOfLines={1}>
                      + Create Custom Exercise: "{searchQuery.trim()}"
                    </Text>
                    <Text className="text-gray-500 font-bold text-[10px] mt-0.5">
                      Save to {formatBadgeLabel(selectedMuscleFilter !== 'All' ? selectedMuscleFilter : 'chest')} and add to session
                    </Text>
                  </View>
                </View>
                {creatingCustom ? (
                  <ActivityIndicator color="#FF5722" size="small" />
                ) : (
                  <Plus color="#FF5722" size={20} />
                )}
              </TouchableOpacity>
            ) : null}

            {/* EXERCISE LIST */}
            <FlatList
              data={filteredExercises}
              keyExtractor={(item) => String(item.id)}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              removeClippedSubviews={Platform.OS === 'android'}
              updateCellsBatchingPeriod={16}
              initialNumToRender={16}
              maxToRenderPerBatch={20}
              windowSize={7}
              contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 24 }}
              renderItem={({ item: ex }) => {
                const primaryMuscle = ex.muscle_groups?.[0] || ex.category || 'strength';
                const equipmentLabel = ex.equipment_type || 'free_weight';
                const hasHistory = Boolean(historyByExerciseId[ex.id]?.length);

                return (
                  <TouchableOpacity activeOpacity={0.85}
                    onPress={() => addExercise(ex)}
                    className="flex-row items-center py-4 border-b border-gray-100"
                  >
                    <View className="bg-orange-50 p-3.5 rounded-2xl mr-4">
                      <Dumbbell color="#FF5722" size={22} />
                    </View>
                    <View className="flex-1 mr-3">
                      <Text className="text-gray-900 font-black text-base" numberOfLines={1}>
                        {ex.name}
                      </Text>
                      <View className="flex-row items-center flex-wrap mt-1.5">
                        <View className="bg-orange-50 px-2 py-0.5 rounded-md mr-1.5">
                          <Text className="text-[#FF5722] font-black text-[9px] uppercase tracking-wider">
                            {formatBadgeLabel(primaryMuscle)}
                          </Text>
                        </View>
                        <View className="bg-gray-100 px-2 py-0.5 rounded-md mr-1.5">
                          <Text className="text-gray-500 font-bold text-[9px] uppercase tracking-wider">
                            {formatBadgeLabel(equipmentLabel)}
                          </Text>
                        </View>
                        {hasHistory ? (
                          <View className="bg-green-50 px-2 py-0.5 rounded-md">
                            <Text className="text-green-700 font-black text-[9px] uppercase tracking-wider">
                              Logged
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    </View>
                    <View className="bg-gray-50 p-2 rounded-xl">
                      <Plus color="#6B7280" size={20} />
                    </View>
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                <View className="py-12 items-center">
                  <Dumbbell color="#D1D5DB" size={34} />
                  <Text className="text-gray-900 font-black text-base mt-3">
                    No matching exercises
                  </Text>
                  <Text className="text-gray-400 font-bold text-xs mt-1 text-center px-6">
                    Try another muscle filter or create a custom exercise above.
                  </Text>
                </View>
              }
            />
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* EXIT / PAUSE DRAFT MODAL */}
      <Modal
        visible={showExitModal}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="fade"
        onRequestClose={() => setShowExitModal(false)}
      >
        <View className="flex-1 bg-black/60 items-center justify-center px-6">
          <View className="bg-white rounded-[40px] p-8 w-full shadow-2xl">
            <View className="items-center mb-6">
              <View className="bg-orange-50 p-4 rounded-[24px] mb-4">
                <Pause color="#FF5722" size={32} />
              </View>
              <Text className="text-gray-900 font-black text-2xl text-center mb-1.5">
                Pause or Discard?
              </Text>
              <Text className="text-gray-500 font-medium text-xs text-center leading-5 px-2">
                Save your logged sets as an active draft to resume anytime, or discard this session.
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handlePauseAndSaveDraft}
              className="bg-[#FF5722] w-full py-4 rounded-[24px] items-center mb-3 shadow-lg shadow-orange-500/25"
            >
              <Text className="text-white font-black text-xs uppercase tracking-widest">
                Save & Pause Workout
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleDiscardWorkout}
              className="bg-red-50 border border-red-100 w-full py-4 rounded-[24px] items-center mb-3"
            >
              <Text className="text-red-600 font-black text-xs uppercase tracking-widest">
                Discard Session
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setShowExitModal(false)}
              className="w-full py-3.5 rounded-[24px] items-center"
            >
              <Text className="text-gray-400 font-black text-xs uppercase tracking-widest">
                Keep Training
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* SAVE CUSTOM ROUTINE MODAL */}
      <Modal
        visible={showRoutineModal}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="fade"
        onRequestClose={() => setShowRoutineModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          className="flex-1 bg-black/60 items-center justify-center px-6"
        >
          <View className="bg-white rounded-[40px] p-8 w-full shadow-2xl">
            <View className="flex-row items-center justify-between mb-5">
              <View className="flex-1 pr-3">
                <Text className="text-gray-900 font-black text-2xl">Save as Routine</Text>
                <Text className="text-gray-400 font-black text-[10px] uppercase tracking-widest mt-1">
                  {sessionExercises.length} exercises • Reusable Template
                </Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setShowRoutineModal(false)}
                className="bg-gray-100 p-2.5 rounded-full shrink-0"
              >
                <X color="#6B7280" size={18} />
              </TouchableOpacity>
            </View>

            <TextInput
              className="bg-gray-50 border border-gray-100 rounded-2xl px-5 py-4 font-black text-gray-900 text-base mb-6"
              placeholder="e.g. Upper Body Power"
              placeholderTextColor="#9CA3AF"
              value={routineName}
              onChangeText={setRoutineName}
              maxLength={60}
              autoFocus
            />

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleSaveAsRoutine}
              disabled={!routineName.trim() || savingRoutine}
              className={`w-full py-4 rounded-[24px] items-center ${
                routineName.trim() && !savingRoutine
                  ? 'bg-[#FF5722] shadow-lg shadow-orange-500/25'
                  : 'bg-gray-200'
              }`}
            >
              {savingRoutine ? (
                <ActivityIndicator color="white" size="small" />
              ) : (
                <Text className="text-white font-black text-xs uppercase tracking-widest">
                  Save Routine Template
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ALERT / STATUS MODAL */}
      <Modal
        visible={alertConfig.visible}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="fade"
        onRequestClose={() => setAlertConfig((prev) => ({ ...prev, visible: false }))}
      >
        <View className="flex-1 bg-black/60 items-center justify-center px-10">
          <View className="bg-white rounded-[40px] p-10 w-full items-center shadow-2xl">
            <View
              className={`${
                alertConfig.type === 'success' ? 'bg-green-50' : 'bg-red-50'
              } p-5 rounded-[24px] mb-6`}
            >
              {alertConfig.type === 'success' ? (
                <CheckCircle2 color="#22C55E" size={40} />
              ) : (
                <ShieldAlert color="#EF4444" size={40} />
              )}
            </View>
            <Text className="text-gray-900 font-black text-2xl text-center mb-2">
              {alertConfig.title}
            </Text>
            <Text className="text-gray-400 font-bold text-center mb-10 leading-6">
              {alertConfig.message}
            </Text>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setAlertConfig((prev) => ({ ...prev, visible: false }))}
              className={`${
                alertConfig.type === 'success' ? 'bg-[#FF5722]' : 'bg-gray-900'
              } w-full py-5 rounded-[24px] items-center`}
            >
              <Text className="text-white font-black uppercase tracking-widest">
                {alertConfig.type === 'success' ? 'Continue' : 'Correct It'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
