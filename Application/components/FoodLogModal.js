import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  Animated,
  Easing,
  PanResponder,
  FlatList,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  X,
  Search,
  CheckCircle2,
  Sparkles,
  Calculator,
  Clock,
  Plus,
} from 'lucide-react-native';
import {
  FOOD_CATEGORIES,
  FOOD_DATABASE_COUNT,
  MEAL_STYLE_OPTIONS,
  searchFoods,
  calculateFoodMacros,
  calculateCaloriesFromMacros,
  estimateCustomMealNutrition,
} from '../data/foodDatabase';
import { loadRecentFoods, recordRecentFood } from '../services/recentFoodsStorage';

const PORTION_OPTIONS = [
  { id: 'small', label: 'Small' },
  { id: 'medium', label: 'Medium' },
  { id: 'large', label: 'Large' },
];

const SERVING_MULTIPLIERS = [
  { id: '0.5', label: '0.5x', factor: 0.5 },
  { id: '1', label: '1x', factor: 1.0 },
  { id: '1.5', label: '1.5x', factor: 1.5 },
  { id: '2', label: '2x', factor: 2.0 },
];

const CUSTOM_MEAL_PRESETS = [
  'Chicken & Rice',
  'Burek',
  '3 Eggs & Toast',
  'Burger & Fries',
  'Protein Shake',
  'Shopska Salad',
];

function getDefaultMealTypeByTime(date = new Date()) {
  const hour = date.getHours();
  if (hour >= 5 && hour < 11) return 'Breakfast';
  if (hour >= 11 && hour < 17) return 'Lunch';
  if (hour >= 17 && hour < 22) return 'Dinner';
  return 'Snack';
}

export default function FoodLogModal({ visible, onClose, onLogMeal }) {
  const insets = useSafeAreaInsets();
  const [foodModalTab, setFoodModalTab] = useState('database');
  const [foodSearchQuery, setFoodSearchQuery] = useState('');
  const [selectedFoodCategory, setSelectedFoodCategory] = useState('All');
  const [selectedFood, setSelectedFood] = useState(null);
  const [servingGrams, setServingGrams] = useState('100');
  const [submittingFood, setSubmittingFood] = useState(false);
  const [recentFoods, setRecentFoods] = useState([]);

  const [portionSize, setPortionSize] = useState('medium');
  const [mealStyle, setMealStyle] = useState('balanced');
  const [foodData, setFoodData] = useState(() => ({
    name: '',
    calories: '',
    type: getDefaultMealTypeByTime(),
    protein: '',
    carbs: '',
    fats: '',
  }));

  const [rendered, setRendered] = useState(visible);
  const progress = useRef(new Animated.Value(0)).current;
  const dragY = useRef(new Animated.Value(0)).current;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_evt, gesture) =>
        gesture.dy > 6 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
      onPanResponderMove: (_evt, gesture) => {
        if (gesture.dy > 0) {
          dragY.setValue(gesture.dy);
        }
      },
      onPanResponderRelease: (_evt, gesture) => {
        if (gesture.dy > 110 || gesture.vy > 0.75) {
          Animated.timing(dragY, {
            toValue: 560,
            duration: 180,
            easing: Easing.in(Easing.cubic),
            useNativeDriver: true,
          }).start(() => {
            onCloseRef.current?.();
          });
        } else {
          Animated.spring(dragY, {
            toValue: 0,
            tension: 120,
            friction: 14,
            useNativeDriver: true,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(dragY, {
          toValue: 0,
          tension: 120,
          friction: 14,
          useNativeDriver: true,
        }).start();
      },
    })
  ).current;

  useEffect(() => {
    if (visible) {
      setRendered(true);
      setFoodData((prev) => ({ ...prev, type: getDefaultMealTypeByTime() }));
      dragY.setValue(0);
      progress.stopAnimation();
      progress.setValue(0);
      Animated.timing(progress, {
        toValue: 1,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
      loadRecentFoods().then(setRecentFoods).catch(() => {});
    } else if (rendered) {
      progress.stopAnimation();
      Animated.timing(progress, {
        toValue: 0,
        duration: 200,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          dragY.setValue(0);
          setRendered(false);
        }
      });
    }
  }, [visible, rendered, progress, dragY]);

  const filteredFoods = useMemo(
    () => searchFoods(foodSearchQuery, selectedFoodCategory, 60),
    [foodSearchQuery, selectedFoodCategory]
  );

  const liveFoodMacros = useMemo(() => {
    if (!selectedFood) return null;
    if (!String(servingGrams || '').trim()) {
      return { calories: 0, protein: 0, carbs: 0, fats: 0, grams: 0 };
    }
    return calculateFoodMacros(selectedFood, servingGrams);
  }, [selectedFood, servingGrams]);

  const gramPresets = useMemo(() => {
    if (!selectedFood) return [50, 100, 150, 200];
    const defG = Number(selectedFood.defaultServingGrams) || 100;
    const base = [50, 100, 150, 200];
    if (base.includes(defG)) return base;
    return [defG, ...base].sort((a, b) => a - b);
  }, [selectedFood]);

  const smartEstimate = useMemo(
    () => estimateCustomMealNutrition(foodData.name, portionSize, mealStyle),
    [foodData.name, portionSize, mealStyle]
  );

  const macroCalories = useMemo(
    () => calculateCaloriesFromMacros(foodData.protein, foodData.carbs, foodData.fats),
    [foodData.protein, foodData.carbs, foodData.fats]
  );

  const handleApplyEstimate = (
    nextPortion = portionSize,
    nextStyle = mealStyle,
    overrideName = null
  ) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const targetName = overrideName !== null ? overrideName : foodData.name;
    const est = estimateCustomMealNutrition(targetName, nextPortion, nextStyle);
    setFoodData((prev) => ({
      ...prev,
      name: overrideName !== null ? overrideName : prev.name,
      calories: String(est.calories),
      protein: String(est.protein),
      carbs: String(est.carbs),
      fats: String(est.fats),
    }));
  };

  const handleMacroChange = (key, rawVal) => {
    const firstPass = rawVal.replace(/[^0-9.]/g, '');
    const dotIdx = firstPass.indexOf('.');
    const singleDot =
      dotIdx === -1
        ? firstPass
        : firstPass.slice(0, dotIdx + 1) + firstPass.slice(dotIdx + 1).replace(/\./g, '');
    const cleaned = singleDot.slice(0, 7);
    const numVal = parseFloat(cleaned);
    const bounded =
      cleaned && Number.isFinite(numVal) && numVal > 1500 ? '1500' : cleaned;
    setFoodData((prev) => {
      const next = { ...prev, [key]: bounded };
      const autoCal = calculateCaloriesFromMacros(next.protein, next.carbs, next.fats);
      if (!prev.calories || prev.calories === String(macroCalories)) {
        next.calories = autoCal > 0 ? String(Math.min(15000, autoCal)) : '';
      }
      return next;
    });
  };

  const handleQuickLogRecent = async (recentItem) => {
    if (!recentItem || submittingFood) return;
    setSubmittingFood(true);
    try {
      const payload = {
        name: recentItem.name,
        type: foodData.type,
        calories: recentItem.calories,
        protein: recentItem.protein,
        carbs: recentItem.carbs,
        fats: recentItem.fats,
      };
      const ok = await onLogMeal(payload);
      if (ok !== false) {
        const updated = await recordRecentFood({
          ...payload,
          foodId: recentItem.foodId,
          grams: recentItem.grams,
        });
        setRecentFoods(updated);
        onClose();
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
    } catch (e) {
      if (__DEV__) console.error(e);
    } finally {
      setSubmittingFood(false);
    }
  };

  const handleLogDatabaseFood = async () => {
    if (!selectedFood || !liveFoodMacros || liveFoodMacros.grams <= 0 || submittingFood) return;
    setSubmittingFood(true);
    try {
      const payload = {
        name: `${selectedFood.name} (${liveFoodMacros.grams}g)`,
        type: foodData.type,
        calories: liveFoodMacros.calories,
        protein: liveFoodMacros.protein,
        carbs: liveFoodMacros.carbs,
        fats: liveFoodMacros.fats,
      };
      const ok = await onLogMeal(payload);
      if (ok !== false) {
        const updated = await recordRecentFood({
          ...payload,
          foodId: selectedFood.id,
          grams: liveFoodMacros.grams,
        });
        setRecentFoods(updated);
        setSelectedFood(null);
        setFoodSearchQuery('');
        onClose();
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
    } catch (e) {
      if (__DEV__) console.error(e);
    } finally {
      setSubmittingFood(false);
    }
  };

  const handleAddCustomMeal = async () => {
    const cleanName = foodData.name.trim().slice(0, 120);
    if (!cleanName || submittingFood) return;
    const resolvedCalories = Math.min(15000, parseInt(foodData.calories, 10) || macroCalories);
    if (!resolvedCalories || resolvedCalories <= 0) return;

    const prot = Math.min(1500, Math.max(0, parseFloat(foodData.protein) || 0));
    const carb = Math.min(1500, Math.max(0, parseFloat(foodData.carbs) || 0));
    const fat = Math.min(1500, Math.max(0, parseFloat(foodData.fats) || 0));

    setSubmittingFood(true);
    try {
      const payload = {
        name: cleanName,
        type: foodData.type,
        calories: resolvedCalories,
        protein: prot,
        carbs: carb,
        fats: fat,
      };
      const ok = await onLogMeal(payload);
      if (ok !== false) {
        const updated = await recordRecentFood(payload);
        setRecentFoods(updated);
        setFoodData((prev) => ({
          name: '',
          calories: '',
          type: prev.type,
          protein: '',
          carbs: '',
          fats: '',
        }));
        onClose();
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
    } catch (e) {
      if (__DEV__) console.error(e);
    } finally {
      setSubmittingFood(false);
    }
  };

  const canSubmitCustom = Boolean(
    foodData.name.trim() && (parseInt(foodData.calories, 10) > 0 || macroCalories > 0)
  );

  const showRecentStrip =
    recentFoods.length > 0 && !foodSearchQuery.trim() && !selectedFood && selectedFoodCategory === 'All';

  if (!rendered) return null;

  return (
    <Modal
      visible={rendered}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="none"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 justify-end"
      >
        <Animated.View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            opacity: progress,
          }}
        >
          <TouchableOpacity activeOpacity={1} className="flex-1" onPress={onClose} />
        </Animated.View>
        <Animated.View
          style={{
            transform: [
              {
                translateY: Animated.add(
                  progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [520, 0],
                  }),
                  dragY
                ),
              },
            ],
            opacity: progress.interpolate({
              inputRange: [0, 0.25, 1],
              outputRange: [0.4, 1, 1],
            }),
            height: '90%',
            paddingBottom: Math.max(insets.bottom, 12) + 6,
          }}
          className="bg-white rounded-t-[40px] pt-3.5 px-6 shadow-2xl"
        >
          <View {...panResponder.panHandlers}>
            <View className="w-10 h-1 bg-gray-200 rounded-full self-center mb-4" />
            {/* Modal Header */}
            <View className="flex-row items-center justify-between mb-4">
              <View className="flex-1 pr-3">
                <Text className="text-gray-900 text-2xl font-black tracking-tight">Add Food</Text>
                <Text className="text-gray-400 text-[10px] font-black uppercase tracking-wider mt-0.5">
                  {FOOD_DATABASE_COUNT}+ Foods (EN / SR) & Smart Estimator
                </Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={onClose}
                className="bg-gray-100 p-3 rounded-2xl"
              >
                <X color="#111" size={20} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Top Mode Tabs: Food Database vs Custom Meal */}
          <View className="flex-row bg-gray-100 p-1.5 rounded-2xl mb-3">
            {[
              { id: 'database', label: 'Food Database' },
              { id: 'custom', label: 'Custom Meal' },
            ].map((tab) => {
              const active = foodModalTab === tab.id;
              return (
                <TouchableOpacity
                  activeOpacity={0.85}
                  key={tab.id}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setFoodModalTab(tab.id);
                  }}
                  className={`flex-1 py-3 rounded-xl items-center ${active ? 'bg-white shadow-sm' : ''}`}
                >
                  <Text
                    className={`font-black text-[10px] uppercase tracking-widest ${
                      active ? 'text-[#FF5722]' : 'text-gray-400'
                    }`}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Meal Type Selector */}
          <View className="flex-row bg-gray-50 border border-gray-100 p-1.5 rounded-2xl mb-3">
            {['Breakfast', 'Lunch', 'Dinner', 'Snack'].map((type) => {
              const active = foodData.type === type;
              return (
                <TouchableOpacity
                  activeOpacity={0.85}
                  key={type}
                  onPress={() => setFoodData((prev) => ({ ...prev, type }))}
                  className={`flex-1 py-2.5 rounded-xl items-center ${active ? 'bg-[#1A1C1E]' : ''}`}
                >
                  <Text
                    className={`font-black text-[9px] uppercase tracking-wider ${
                      active ? 'text-white' : 'text-gray-400'
                    }`}
                  >
                    {type}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {foodModalTab === 'database' ? (
            <View className="flex-1">
              {/* Search Input */}
              <View className="flex-row items-center bg-gray-50 border border-gray-100 rounded-2xl px-4 py-3 mb-3">
                <Search color="#94A3B8" size={18} />
                <TextInput
                  className="flex-1 ml-3 text-gray-900 font-bold text-sm"
                  placeholder={`Search ${FOOD_DATABASE_COUNT}+ foods`}
                  placeholderTextColor="#94A3B8"
                  value={foodSearchQuery}
                  onChangeText={setFoodSearchQuery}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                {foodSearchQuery.length > 0 && (
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => setFoodSearchQuery('')}
                    className="p-1"
                  >
                    <X color="#94A3B8" size={16} />
                  </TouchableOpacity>
                )}
              </View>

              {/* Category Chips */}
              <View className="mb-3">
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {FOOD_CATEGORIES.map((category) => {
                    const active = selectedFoodCategory === category;
                    return (
                      <TouchableOpacity
                        activeOpacity={0.85}
                        key={category}
                        onPress={() => {
                          Haptics.selectionAsync().catch(() => {});
                          setSelectedFoodCategory(category);
                        }}
                        className={`px-3.5 py-2 rounded-xl mr-2 border ${
                          active
                            ? 'bg-[#FF5722] border-[#FF5722]'
                            : 'bg-gray-50 border-gray-100'
                        }`}
                      >
                        <Text
                          className={`font-black text-[10px] uppercase tracking-wider ${
                            active ? 'text-white' : 'text-gray-500'
                          }`}
                        >
                          {category}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              <FlatList
                data={filteredFoods}
                keyExtractor={(item) => item.id}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                removeClippedSubviews={Platform.OS === 'android'}
                updateCellsBatchingPeriod={16}
                initialNumToRender={12}
                maxToRenderPerBatch={14}
                windowSize={5}
                className="flex-1"
                contentContainerStyle={{ paddingBottom: 8 }}
                ListHeaderComponent={
                  selectedFood && liveFoodMacros ? (
                    <View className="bg-[#1A1C1E] rounded-[28px] p-5 mb-4 border border-white/10">
                      <View className="flex-row items-start justify-between mb-3">
                        <View className="flex-1 pr-3">
                          <Text className="text-[#FF5722] font-black text-[9px] uppercase tracking-[2px]">
                            Selected Portion
                          </Text>
                          <Text className="text-white font-black text-base tracking-tight mt-0.5">
                            {selectedFood.name}
                          </Text>
                          <Text className="text-white/50 font-bold text-[10px] mt-0.5">
                            Standard serving: {selectedFood.servingLabel}
                          </Text>
                        </View>
                        <TouchableOpacity
                          activeOpacity={0.85}
                          onPress={() => setSelectedFood(null)}
                          className="bg-white/10 p-2 rounded-xl"
                        >
                          <X color="white" size={14} />
                        </TouchableOpacity>
                      </View>

                      {/* Serving Multipliers (0.5x, 1x, 1.5x, 2x) */}
                      <View className="flex-row space-x-2 mb-2.5">
                        {SERVING_MULTIPLIERS.map((mult) => {
                          const targetGrams = Math.max(
                            1,
                            Math.round((Number(selectedFood.defaultServingGrams) || 100) * mult.factor)
                          );
                          const isActive = Number(servingGrams) === targetGrams;
                          return (
                            <TouchableOpacity
                              activeOpacity={0.85}
                              key={mult.id}
                              onPress={() => {
                                Haptics.selectionAsync().catch(() => {});
                                setServingGrams(String(targetGrams));
                              }}
                              className={`flex-1 py-2 rounded-xl items-center border ${
                                isActive
                                  ? 'bg-[#FF5722] border-[#FF5722]'
                                  : 'bg-white/5 border-white/10'
                              }`}
                            >
                              <Text className="text-white font-black text-[10px]">
                                {mult.label}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>

                      {/* Quick Gram Presets */}
                      <View className="flex-row flex-wrap mb-3">
                        {gramPresets.map((g) => {
                          const isSelectedGram = Number(servingGrams) === g;
                          const isDefaultServing =
                            g === Number(selectedFood.defaultServingGrams) &&
                            ![50, 100, 150, 200].includes(g);
                          return (
                            <TouchableOpacity
                              activeOpacity={0.85}
                              key={g}
                              onPress={() => {
                                Haptics.selectionAsync().catch(() => {});
                                setServingGrams(String(g));
                              }}
                              className={`px-3 py-1.5 rounded-xl mr-2 mb-1.5 border ${
                                isSelectedGram
                                  ? 'bg-white border-white'
                                  : 'bg-white/5 border-white/10'
                              }`}
                            >
                              <Text
                                className={`font-black text-[10px] ${
                                  isSelectedGram ? 'text-[#1A1C1E]' : 'text-white/80'
                                }`}
                              >
                                {isDefaultServing ? `${g}g (1x)` : `${g}g`}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>

                      {/* Exact Grams Input + Live Macro Strip */}
                      <View className="flex-row items-center space-x-3 mb-4">
                        <View className="bg-white/10 border border-white/15 rounded-2xl px-4 py-2.5 flex-row items-center w-28">
                          <TextInput
                            className="flex-1 text-white font-black text-base p-0"
                            keyboardType="numeric"
                            value={servingGrams}
                            onChangeText={(val) => {
                              const digits = val.replace(/[^0-9]/g, '').slice(0, 4);
                              if (!digits) {
                                setServingGrams('');
                                return;
                              }
                              setServingGrams(String(Math.min(5000, parseInt(digits, 10))));
                            }}
                            placeholder="100"
                            placeholderTextColor="rgba(255,255,255,0.3)"
                          />
                          <Text className="text-white/50 font-black text-[10px] uppercase ml-1">g</Text>
                        </View>

                        <View className="flex-1 bg-white/5 rounded-2xl px-3 py-2.5 flex-row items-center justify-around">
                          <View className="items-center">
                            <Text className="text-white font-black text-xs">{liveFoodMacros.calories}</Text>
                            <Text className="text-white/40 font-bold text-[8px] uppercase">kcal</Text>
                          </View>
                          <View className="items-center">
                            <Text className="text-orange-400 font-black text-xs">
                              {liveFoodMacros.protein}g
                            </Text>
                            <Text className="text-white/40 font-bold text-[8px] uppercase">Prot</Text>
                          </View>
                          <View className="items-center">
                            <Text className="text-emerald-400 font-black text-xs">
                              {liveFoodMacros.carbs}g
                            </Text>
                            <Text className="text-white/40 font-bold text-[8px] uppercase">Carb</Text>
                          </View>
                          <View className="items-center">
                            <Text className="text-blue-400 font-black text-xs">
                              {liveFoodMacros.fats}g
                            </Text>
                            <Text className="text-white/40 font-bold text-[8px] uppercase">Fat</Text>
                          </View>
                        </View>
                      </View>

                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={handleLogDatabaseFood}
                        disabled={liveFoodMacros.grams <= 0 || submittingFood}
                        className={`py-4 rounded-2xl items-center ${
                          liveFoodMacros.grams > 0 ? 'bg-[#FF5722]' : 'bg-white/10'
                        }`}
                      >
                        <Text
                          className="text-white font-black text-xs uppercase tracking-wider px-2"
                          numberOfLines={1}
                        >
                          {submittingFood
                            ? 'Logging...'
                            : `Add ${liveFoodMacros.calories} kcal • ${foodData.type}`}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ) : showRecentStrip ? (
                    <View className="mb-4">
                      <View className="flex-row items-center mb-2">
                        <Clock color="#94A3B8" size={12} />
                        <Text className="text-gray-400 font-black text-[10px] uppercase tracking-wider ml-1.5">
                          Recent Quick-Add (1 Tap)
                        </Text>
                      </View>
                      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                        {recentFoods.map((item) => (
                          <TouchableOpacity
                            activeOpacity={0.85}
                            key={item.id}
                            disabled={submittingFood}
                            onPress={() => handleQuickLogRecent(item)}
                            className="bg-orange-50/80 border border-orange-100 rounded-2xl px-3.5 py-2.5 mr-2.5 flex-row items-center"
                          >
                            <View style={{ maxWidth: 165 }} className="mr-2.5">
                              <Text
                                className="text-gray-900 font-black text-xs"
                                numberOfLines={1}
                              >
                                {item.name}
                              </Text>
                              <Text className="text-[#FF5722] font-bold text-[10px] mt-0.5" numberOfLines={1}>
                                {item.calories} kcal • P {item.protein}g
                              </Text>
                            </View>
                            <View className="bg-[#FF5722] w-6 h-6 rounded-full items-center justify-center shrink-0">
                              <Plus color="white" size={13} strokeWidth={3} />
                            </View>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </View>
                  ) : null
                }
                renderItem={({ item }) => {
                  const isSelected = selectedFood?.id === item.id;
                  return (
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setSelectedFood(item);
                        setServingGrams(String(item.defaultServingGrams || 100));
                      }}
                      className={`p-4 rounded-[22px] mb-2.5 border flex-row items-center justify-between ${
                        isSelected
                          ? 'bg-orange-50/70 border-[#FF5722]'
                          : 'bg-gray-50/70 border-gray-100'
                      }`}
                    >
                      <View className="flex-1 pr-3">
                        <Text
                          className="text-gray-900 font-black text-sm leading-tight tracking-tight"
                          numberOfLines={2}
                        >
                          {item.name}
                        </Text>
                        <Text className="text-gray-400 font-bold text-[10px] mt-0.5">
                          {item.servingLabel} • {item.category}
                        </Text>
                        <Text className="text-gray-500 font-black text-[10px] mt-1">
                          Per 100g: P {item.per100g.protein}g • C {item.per100g.carbs}g • F{' '}
                          {item.per100g.fats}g
                        </Text>
                      </View>
                      <View className="items-end">
                        <Text className="text-gray-900 font-black text-sm">
                          {item.per100g.calories}
                        </Text>
                        <Text className="text-gray-400 font-bold text-[8px] uppercase">
                          kcal/100g
                        </Text>
                        {isSelected && (
                          <View className="mt-1">
                            <CheckCircle2 color="#FF5722" size={16} />
                          </View>
                        )}
                      </View>
                    </TouchableOpacity>
                  );
                }}
                ListEmptyComponent={
                  <View className="py-10 items-center px-4">
                    <Text className="text-gray-500 font-bold text-xs text-center mb-3">
                      No matching foods found for &quot;{foodSearchQuery}&quot;.
                    </Text>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => {
                        const query = foodSearchQuery.trim();
                        setFoodModalTab('custom');
                        if (query) {
                          handleApplyEstimate(portionSize, mealStyle, query);
                        }
                      }}
                      className="bg-[#1A1C1E] px-5 py-3 rounded-2xl flex-row items-center"
                    >
                      <Sparkles color="#FF5722" size={14} />
                      <Text className="text-white font-black text-[10px] uppercase tracking-wider ml-2">
                        Estimate as Custom Meal
                      </Text>
                    </TouchableOpacity>
                  </View>
                }
              />
            </View>
          ) : (
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              className="flex-1"
            >
              <View className="space-y-4 pb-3">
                {/* Meal Name + Quick Presets */}
                <View className="bg-gray-50 border border-gray-100 rounded-[28px] p-5">
                  <Text className="text-gray-900 font-black text-xs uppercase tracking-wider mb-3">
                    Meal Name
                  </Text>
                  <TextInput
                    className="bg-white border border-gray-100 rounded-2xl px-4 py-3.5 text-gray-900 font-bold mb-3"
                    placeholder="e.g. Piletina i pirinac, Burek, Pasta..."
                    placeholderTextColor="#94A3B8"
                    value={foodData.name}
                    onChangeText={(val) => setFoodData((prev) => ({ ...prev, name: val }))}
                  />
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {CUSTOM_MEAL_PRESETS.map((preset) => (
                      <TouchableOpacity
                        activeOpacity={0.85}
                        key={preset}
                        onPress={() => handleApplyEstimate(portionSize, mealStyle, preset)}
                        className="bg-white border border-gray-200 px-3 py-1.5 rounded-xl mr-2"
                      >
                        <Text className="text-gray-600 font-bold text-[10px]">{preset}</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>

                {/* Smart Calorie & Macro Estimator */}
                <View className="bg-[#1A1C1E] rounded-[28px] p-5 border border-white/10">
                  <View className="flex-row items-center justify-between mb-3">
                    <View className="flex-row items-center flex-1 pr-2">
                      <View className="bg-[#FF5722]/20 p-2 rounded-xl mr-2.5">
                        <Sparkles color="#FF5722" size={16} />
                      </View>
                      <View className="flex-1">
                        <Text className="text-white font-black text-xs uppercase tracking-wider">
                          Smart Calorie Estimator
                        </Text>
                        <Text className="text-white/50 font-bold text-[10px] mt-0.5" numberOfLines={1}>
                          Not sure? Pick portion & style to auto-calculate
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Portion Size */}
                  <View className="flex-row space-x-2 mb-2.5">
                    {PORTION_OPTIONS.map((opt) => {
                      const active = portionSize === opt.id;
                      return (
                        <TouchableOpacity
                          activeOpacity={0.85}
                          key={opt.id}
                          onPress={() => {
                            setPortionSize(opt.id);
                            handleApplyEstimate(opt.id, mealStyle);
                          }}
                          className={`flex-1 py-2.5 rounded-xl items-center border ${
                            active
                              ? 'bg-[#FF5722] border-[#FF5722]'
                              : 'bg-white/5 border-white/10'
                          }`}
                        >
                          <Text className="text-white font-black text-[10px] uppercase tracking-wider">
                            {opt.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {/* Meal Style Selector */}
                  <View className="flex-row space-x-1.5 mb-3">
                    {MEAL_STYLE_OPTIONS.map((opt) => {
                      const active = mealStyle === opt.id;
                      return (
                        <TouchableOpacity
                          activeOpacity={0.85}
                          key={opt.id}
                          onPress={() => {
                            setMealStyle(opt.id);
                            handleApplyEstimate(portionSize, opt.id);
                          }}
                          className={`flex-1 py-2 rounded-xl items-center border ${
                            active
                              ? 'bg-white border-white'
                              : 'bg-white/5 border-white/10'
                          }`}
                        >
                          <Text
                            className={`font-black text-[9px] uppercase tracking-wider ${
                              active ? 'text-[#1A1C1E]' : 'text-white/70'
                            }`}
                            numberOfLines={1}
                          >
                            {opt.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <View className="bg-white/5 rounded-2xl p-3.5 mb-3 flex-row items-center justify-between">
                    <View className="flex-1 pr-2">
                      <Text className="text-white/50 font-bold text-[9px] uppercase tracking-wider" numberOfLines={1}>
                        {smartEstimate.matchedLabel}
                      </Text>
                      <Text className="text-white font-black text-sm mt-0.5">
                        ~{smartEstimate.calories} kcal • P {smartEstimate.protein}g • C {smartEstimate.carbs}g • F {smartEstimate.fats}g
                      </Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => handleApplyEstimate(portionSize, mealStyle)}
                    className="bg-white/10 border border-white/15 py-3 rounded-2xl items-center"
                  >
                    <Text className="text-white font-black text-[10px] uppercase tracking-widest">
                      Use Estimated {smartEstimate.calories} kcal
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Total Calories */}
                <View className="bg-gray-50 border border-gray-100 rounded-[28px] p-5">
                  <View className="flex-row items-center justify-between mb-3">
                    <Text className="text-gray-900 font-black text-xs uppercase tracking-wider">
                      Total Calories (kcal)
                    </Text>
                    {macroCalories > 0 && (
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => {
                          Haptics.selectionAsync().catch(() => {});
                          setFoodData((prev) => ({ ...prev, calories: String(macroCalories) }));
                        }}
                        className="bg-orange-50 border border-orange-100 px-3 py-1 rounded-full flex-row items-center"
                      >
                        <Calculator color="#FF5722" size={11} />
                        <Text className="text-[#FF5722] font-black text-[9px] uppercase tracking-wider ml-1">
                          From Macros: {macroCalories}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  <TextInput
                    className="bg-white border border-gray-100 rounded-2xl px-4 py-3.5 text-gray-900 font-bold"
                    placeholder={macroCalories > 0 ? String(macroCalories) : '0'}
                    placeholderTextColor="#94A3B8"
                    keyboardType="numeric"
                    value={foodData.calories}
                    onChangeText={(val) =>
                      setFoodData((prev) => ({ ...prev, calories: val.replace(/[^0-9]/g, '') }))
                    }
                  />
                </View>

                {/* Macros */}
                <View className="bg-gray-50 border border-gray-100 rounded-[28px] p-5">
                  <Text className="text-gray-900 font-black text-xs uppercase tracking-wider mb-4">
                    Macronutrients (grams, optional)
                  </Text>
                  <View className="flex-row space-x-3">
                    {[
                      { label: 'Prot', key: 'protein', color: 'bg-orange-500' },
                      { label: 'Carb', key: 'carbs', color: 'bg-green-500' },
                      { label: 'Fat', key: 'fats', color: 'bg-blue-500' },
                    ].map((macro) => (
                      <View key={macro.key} className="flex-1">
                        <View className={`${macro.color} w-8 h-1 rounded-full mb-2.5`} />
                        <Text className="text-gray-400 font-black text-[9px] uppercase tracking-widest mb-2">
                          {macro.label}
                        </Text>
                        <TextInput
                          className="bg-white border border-gray-100 rounded-xl px-3 py-3 text-gray-900 font-black text-center"
                          placeholder="0"
                          placeholderTextColor="#94A3B8"
                          keyboardType="numeric"
                          value={foodData[macro.key]}
                          onChangeText={(val) => handleMacroChange(macro.key, val)}
                        />
                      </View>
                    ))}
                  </View>
                </View>

                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={handleAddCustomMeal}
                  disabled={!canSubmitCustom || submittingFood}
                  className={`py-5 rounded-[28px] items-center mt-2 ${
                    canSubmitCustom ? 'bg-[#1A1C1E] shadow-xl shadow-gray-900/20' : 'bg-gray-200'
                  }`}
                >
                  <Text className="text-white font-black uppercase tracking-[3px] text-xs">
                    {submittingFood ? 'Saving...' : `Log Custom ${foodData.type}`}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          )}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
