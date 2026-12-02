import React, { useRef, useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  Animated,
  TextInput,
  Easing,
  PanResponder,
  ActivityIndicator,
  Modal,
  RefreshControl,
  Linking,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase, getAuthenticatedUser } from '../supabaseClient';
import { fetchPublicProfileCards } from '../services/publicProfilesService';
import {
  Search,
  Star,
  ChevronRight,
  Filter,
  CheckCircle2,
  Crown,
  Headset,
  X,
  Music,
  BookOpen,
  Mail,
} from 'lucide-react-native';
import { useFocusEffect } from '@react-navigation/native';
import AdBanner from '../components/AdBanner';
import FadeInView from '../components/FadeInView';
import SoundtrackModal from '../components/SoundtrackModal';
import { triggerTabLoadHaptic, triggerRefreshHaptic } from '../utils/haptics';
import { readOfflineCache, writeOfflineCache } from '../services/offlineCache';
import { useNetworkStore } from '../services/networkService';
import { safeOpenUrl } from '../utils/linking';

const SUPPORT_URL = 'https://gymgo.milanwebportal.com/support.html';
const COACH_EMAIL = 'contact@milanwebportal.com';
const GYMGO_TEAM_IMG = require('../assets/gymgo-team.jpg');

export default function TrainersScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState('');
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isPremium, setIsPremium] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [filterRendered, setFilterRendered] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [showMusicModal, setShowMusicModal] = useState(false);
  const filterProgress = useRef(new Animated.Value(0)).current;
  const filterDragY = useRef(new Animated.Value(0)).current;
  const [refreshKey, setRefreshKey] = useState(0);
  const isFetchingRef = useRef(false);
  const isFocusedRef = useRef(false);
  const hasLoadedOnceRef = useRef(false);
  const lastFetchAtRef = useRef(0);

  const filterPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_evt, gesture) =>
        gesture.dy > 6 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
      onPanResponderMove: (_evt, gesture) => {
        if (gesture.dy > 0) filterDragY.setValue(gesture.dy);
      },
      onPanResponderRelease: (_evt, gesture) => {
        if (gesture.dy > 90 || gesture.vy > 0.7) {
          Animated.timing(filterDragY, {
            toValue: 460,
            duration: 180,
            easing: Easing.in(Easing.cubic),
            useNativeDriver: true,
          }).start(() => setShowFilterModal(false));
        } else {
          Animated.spring(filterDragY, {
            toValue: 0,
            tension: 120,
            friction: 14,
            useNativeDriver: true,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(filterDragY, {
          toValue: 0,
          tension: 120,
          friction: 14,
          useNativeDriver: true,
        }).start();
      },
    })
  ).current;

  useEffect(() => {
    if (showFilterModal) {
      setFilterRendered(true);
      filterDragY.setValue(0);
      filterProgress.stopAnimation();
      filterProgress.setValue(0);
      Animated.timing(filterProgress, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    } else if (filterRendered) {
      filterProgress.stopAnimation();
      Animated.timing(filterProgress, {
        toValue: 0,
        duration: 190,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          filterDragY.setValue(0);
          setFilterRendered(false);
        }
      });
    }
  }, [showFilterModal, filterRendered, filterProgress, filterDragY]);

  const hydrateTrainersFromCache = (cached) => {
    if (!cached || !Array.isArray(cached.trainers)) return false;
    setIsPremium(Boolean(cached.isPremium));
    setTrainers(
      cached.trainers.map((t) => ({
        ...t,
        image: t.imageUrl ? { uri: t.imageUrl } : GYMGO_TEAM_IMG,
      }))
    );
    return true;
  };

  const fetchTrainers = async () => {
    try {
      const user = await getAuthenticatedUser();
      const cached = user ? await readOfflineCache(user.id, 'trainers') : null;

      if (!hasLoadedOnceRef.current) {
        if (hydrateTrainersFromCache(cached)) {
          setLoading(false);
          hasLoadedOnceRef.current = true;
        } else {
          setLoading(true);
        }
      }

      if (!useNetworkStore.getState().isOnline) {
        if (cached) {
          hydrateTrainersFromCache(cached);
        }
        return;
      }

      const [profileRes, trainersRes, programsRes] = await Promise.all([
        user
          ? supabase.from('profiles').select('is_premium, role').eq('id', user.id).single()
          : Promise.resolve({ data: null }),
        supabase
          .from('trainer_profiles')
          .select('*')
          .eq('is_active', true),
        supabase.from('training_programs').select('id, trainer_id').eq('is_active', true),
      ]);

      if (trainersRes.error && !trainersRes.data) {
        if (cached) hydrateTrainersFromCache(cached);
        return;
      }

      const profileData = profileRes?.data;
      const premiumStatus = Boolean(
        profileData?.is_premium ||
          profileData?.role === 'trainer' ||
          profileData?.role === 'admin'
      );
      if (profileData) {
        setIsPremium(premiumStatus);
      }

      const rawTrainersData = trainersRes.data || [];
      const trainerUserIds = rawTrainersData.map((t) => t.user_id).filter(Boolean);
      const trainerCardsMap = await fetchPublicProfileCards(trainerUserIds);
      const trainersData = rawTrainersData.map((t) => ({
        ...t,
        profiles: trainerCardsMap.get(t.user_id) || null,
      }));
      const allPrograms = programsRes.data || [];

      const programCountsByTrainer = {};
      allPrograms.forEach((p) => {
        if (p.trainer_id) {
          programCountsByTrainer[p.trainer_id] = (programCountsByTrainer[p.trainer_id] || 0) + 1;
        }
      });

      const mappedTrainers = trainersData.map((t) => {
        const fullName = t.profiles
          ? `${t.profiles.first_name || ''} ${t.profiles.last_name || ''}`.trim()
          : '';
        return {
          id: t.id,
          isGymGoTeam: false,
          name: fullName || 'Certified Coach',
          specialty: t.specializations?.[0] || 'Performance Coach',
          specializations: Array.isArray(t.specializations) ? t.specializations : [],
          rating: Number(t.rating_avg || 5.0).toFixed(1),
          reviews: Number(t.total_reviews) || 0,
          imageUrl: t.profiles?.avatar_url || null,
          image: t.profiles?.avatar_url ? { uri: t.profiles.avatar_url } : GYMGO_TEAM_IMG,
          bio: t.biography || 'Certified GymGo performance coach.',
          currency: t.currency || 'USD',
          rate: t.hourly_rate ? `${t.hourly_rate} ${t.currency || 'USD'}/hr` : 'Courses Available',
          programsCount: programCountsByTrainer[t.id] || 0,
          is_verified: Boolean(t.profiles?.is_verified),
        };
      });

      const finalList = [
        {
          id: 'gymgo-team',
          isGymGoTeam: true,
          name: 'GymGo Team',
          specialty: 'Pro Video Courses',
          specializations: ['Strength', 'Hypertrophy', 'Athletic Conditioning'],
          rating: '5.0',
          reviews: trainersData.reduce((sum, t) => sum + (Number(t.total_reviews) || 0), 0),
          imageUrl: null,
          image: GYMGO_TEAM_IMG,
          bio: 'Official GymGo Pro Team curriculum featuring structured strength, hypertrophy, and athletic performance video courses.',
          currency: 'USD',
          rate: 'Courses Available',
          programsCount: allPrograms.length,
          is_verified: true,
        },
        ...mappedTrainers,
      ];

      setTrainers(finalList);

      if (user) {
        writeOfflineCache(user.id, 'trainers', {
          isPremium: premiumStatus,
          trainers: finalList.map(({ image, ...rest }) => rest),
        }).catch(() => {});
      }
    } catch (e) {
      if (__DEV__) console.error('Error loading trainers:', e);
    } finally {
      const shouldBump = !hasLoadedOnceRef.current;
      setLoading(false);
      setRefreshing(false);
      if (shouldBump) {
        setRefreshKey((prev) => prev + 1);
      }
      isFetchingRef.current = false;
      lastFetchAtRef.current = Date.now();
      hasLoadedOnceRef.current = true;
      triggerTabLoadHaptic(isFocusedRef.current);
    }
  };

  const dynamicCategories = useMemo(() => {
    const specs = new Set(['All']);
    trainers.forEach((t) => {
      (t.specializations || []).forEach((s) => {
        if (s) specs.add(s);
      });
    });
    return Array.from(specs);
  }, [trainers]);

  useFocusEffect(
    useCallback(() => {
      isFocusedRef.current = true;
      const now = Date.now();
      if (!isFetchingRef.current && (!hasLoadedOnceRef.current || now - lastFetchAtRef.current >= 1500)) {
        isFetchingRef.current = true;
        fetchTrainers();
      }
      return () => {
        isFocusedRef.current = false;
      };
    }, [])
  );

  const onRefresh = () => {
    if (refreshing || isFetchingRef.current) return;
    triggerRefreshHaptic();
    setRefreshing(true);
    isFetchingRef.current = true;
    fetchTrainers();
  };

  const filteredTrainers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return trainers.filter((t) => {
      const matchesSearch =
        !q ||
        t.name.toLowerCase().includes(q) ||
        (t.specializations || []).some((s) => s.toLowerCase().includes(q));
      const matchesCategory =
        selectedCategory === 'All' ||
        (t.specializations || []).some((s) => s.toLowerCase() === selectedCategory.toLowerCase());
      return matchesSearch && matchesCategory;
    });
  }, [trainers, searchQuery, selectedCategory]);

  return (
    <SafeAreaView className="flex-1 bg-[#FBFBFB]" edges={['top']}>
      <View className="px-6 py-4 flex-row items-center justify-between z-50 bg-[#FBFBFB]">
        <Image
          source={require('../assets/4.png')}
          style={{ width: 130, height: 35, resizeMode: 'contain' }}
        />
        <View className="flex-row items-center space-x-2">
          <TouchableOpacity activeOpacity={0.85}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              setShowMusicModal(true);
            }}
            className="p-2.5 rounded-xl border bg-white border-gray-100"
          >
            <Music color="#111" size={20} />
          </TouchableOpacity>
          <TouchableOpacity activeOpacity={0.85} 
            onPress={() =>
              isPremium ? safeOpenUrl(SUPPORT_URL) : navigation.navigate('Premium')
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
          <ActivityIndicator color="#FF5722" size="large" />
          <Text className="text-gray-400 font-bold mt-4 uppercase text-[10px] tracking-[3px]">
            Loading Trainers & Courses...
          </Text>
        </View>
      ) : (
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FF5722" />
          }
        >
          <FadeInView delay={60} trigger={refreshKey} ready={!loading}>
            <View className="px-6 pt-4 pb-4">
              <Text className="text-gray-400 font-black text-[9px] uppercase tracking-[4px] mb-1">
                PRO TRAINERS
              </Text>
              <Text
                className="text-3xl font-black text-gray-900 tracking-tight"
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                Trainers
              </Text>
            </View>
          </FadeInView>

          <FadeInView delay={120} className="px-6 mb-5" trigger={refreshKey} ready={!loading}>
            <View className="flex-row items-center bg-white rounded-3xl px-5 h-14 shadow-sm border border-gray-100">
              <Search color="#9CA3AF" size={18} />
              <TextInput
                placeholder="Search trainers..."
                className="flex-1 ml-3 font-bold text-gray-900 text-base"
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholderTextColor="#9CA3AF"
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity activeOpacity={0.85} onPress={() => setSearchQuery('')} className="p-2">
                  <X color="#9CA3AF" size={16} />
                </TouchableOpacity>
              )}
              <TouchableOpacity activeOpacity={0.85} onPress={() => setShowFilterModal(true)} className="p-2 -mr-2">
                <Filter color={selectedCategory !== 'All' ? '#FF5722' : '#9CA3AF'} size={18} />
              </TouchableOpacity>
            </View>

            {selectedCategory !== 'All' && (
              <View className="flex-row items-center mt-3">
                <TouchableOpacity activeOpacity={0.85} 
                  onPress={() => setSelectedCategory('All')}
                  className="bg-gray-900 px-3.5 py-1.5 rounded-full flex-row items-center"
                >
                  <Text className="text-white font-black text-[10px] uppercase tracking-wider mr-1.5">
                    {selectedCategory}
                  </Text>
                  <X color="white" size={12} />
                </TouchableOpacity>
              </View>
            )}
          </FadeInView>

          <View className="px-6">
            {filteredTrainers.map((trainer, idx) => (
              <FadeInView
                key={trainer.id}
                delay={180 + idx * 80}
                trigger={refreshKey}
                ready={!loading}
              >
                <TouchableOpacity activeOpacity={0.85}
                  onPress={() => navigation.navigate('TrainerDetail', { trainer })}
                  
                  className="bg-white rounded-[28px] mb-4 shadow-sm flex-row p-4 items-center border border-gray-100"
                >
                  <Image
                    source={typeof trainer.image === 'string' ? { uri: trainer.image } : trainer.image}
                    className="w-20 h-20 rounded-2xl bg-gray-900"
                    resizeMode="cover"
                  />

                  <View className="flex-1 ml-4">
                    <Text className="text-[#FF5722] font-black text-[9px] uppercase tracking-widest mb-1" numberOfLines={1}>
                      {trainer.specialty}
                    </Text>
                    <View className="flex-row items-center mb-1.5">
                      <Text
                        className="text-gray-900 font-black text-[16px] mr-1.5 shrink"
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.82}
                      >
                        {trainer.name}
                      </Text>
                      {trainer.is_verified && <CheckCircle2 color="#3B82F6" size={15} />}
                    </View>

                    <View className="flex-row flex-wrap items-center">
                      <View className="flex-row items-center mr-3 mb-1">
                        <Star color="#FBBF24" size={12} fill="#FBBF24" />
                        <Text className="text-gray-600 font-bold text-xs ml-1">
                          {trainer.rating} ({trainer.reviews})
                        </Text>
                      </View>
                      <View className="flex-row items-center bg-gray-50 px-2.5 py-1 rounded-lg border border-gray-100 mb-1">
                        <BookOpen color="#FF5722" size={11} />
                        <Text className="text-gray-700 font-black text-[9px] uppercase ml-1">
                          {trainer.programsCount}{' '}
                          {trainer.programsCount === 1 ? 'Course' : 'Courses'}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View className="bg-gray-50 p-2.5 rounded-xl ml-2 shrink-0">
                    <ChevronRight color="#9CA3AF" size={16} />
                  </View>
                </TouchableOpacity>

                {(idx + 1) % 2 === 0 && idx + 1 < filteredTrainers.length && !isPremium && (
                  <AdBanner isPremium={isPremium} extraClass="mb-4" />
                )}
              </FadeInView>
            ))}

            {!isPremium && filteredTrainers.length > 0 && (
              <AdBanner isPremium={isPremium} extraClass="mb-6" />
            )}

            <FadeInView delay={260} trigger={refreshKey} ready={!loading}>
              <TouchableOpacity activeOpacity={0.85}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  safeOpenUrl(
                    `mailto:${COACH_EMAIL}?subject=GymGo%20Trainer%20Application`
                  );
                }}
                
                className="bg-[#1A1C1E] rounded-[30px] p-6 mb-6 border border-white/10 shadow-xl shadow-black/15"
              >
                <View className="flex-row items-center justify-between mb-3">
                  <View className="bg-[#FF5722]/15 px-3 py-1.5 rounded-xl border border-[#FF5722]/30">
                    <Text className="text-[#FF5722] font-black text-[9px] uppercase tracking-widest">
                      Join GymGo Team
                    </Text>
                  </View>
                  <View className="bg-white/10 p-2.5 rounded-xl">
                    <Mail color="#FF5722" size={18} />
                  </View>
                </View>
                <Text className="text-white font-black text-xl tracking-tight mb-1.5">
                  Become a Trainer
                </Text>
                <Text className="text-white/60 font-medium text-xs leading-5 mb-3">
                  Publish your video courses on GymGo. Send your portfolio:
                </Text>
                <View className="flex-row items-center justify-between pt-3 border-t border-white/10">
                  <Text className="text-[#FF5722] font-black text-xs flex-1 pr-2" numberOfLines={1}>
                    {COACH_EMAIL}
                  </Text>
                  <ChevronRight color="#FF5722" size={16} />
                </View>
              </TouchableOpacity>
            </FadeInView>

            {filteredTrainers.length === 0 && (
              <View className="items-center py-16 bg-white rounded-[32px] border border-dashed border-gray-200">
                <Text className="text-gray-900 font-black text-base">No Trainers Found</Text>
                <Text className="text-gray-400 font-medium text-xs mt-1">
                  Try clearing your search or category filter.
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
      )}

      {filterRendered && (
        <Modal
          visible={filterRendered}
          animationType="none"
          transparent
          statusBarTranslucent
          navigationBarTranslucent
          onRequestClose={() => setShowFilterModal(false)}
        >
          <View className="flex-1 justify-end">
            <Animated.View
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: 'rgba(0,0,0,0.55)',
                opacity: filterProgress,
              }}
            >
              <TouchableOpacity
                activeOpacity={1}
                className="flex-1"
                onPress={() => setShowFilterModal(false)}
              />
            </Animated.View>
            <Animated.View
              style={{
                transform: [
                  {
                    translateY: Animated.add(
                      filterProgress.interpolate({
                        inputRange: [0, 1],
                        outputRange: [440, 0],
                      }),
                      filterDragY
                    ),
                  },
                ],
                paddingBottom: Math.max(insets.bottom, 12) + 14,
              }}
              className="bg-white rounded-t-[40px] pt-3.5 px-7 shadow-2xl"
            >
              <View {...filterPanResponder.panHandlers}>
                <View className="w-10 h-1 bg-gray-200 rounded-full self-center mb-4" />
                <View className="flex-row justify-between items-center mb-6">
                  <View>
                    <Text className="text-2xl font-black text-gray-900">Filter Specialties</Text>
                    <Text className="text-gray-400 font-bold text-[10px] uppercase tracking-widest mt-1">
                      Select Training Discipline
                    </Text>
                  </View>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => setShowFilterModal(false)}
                    className="bg-gray-100 p-2.5 rounded-full"
                  >
                    <X color="#6B7280" size={20} />
                  </TouchableOpacity>
                </View>
              </View>

              <View className="flex-row flex-wrap">
                {dynamicCategories.map((cat) => (
                  <TouchableOpacity
                    activeOpacity={0.85}
                    key={cat}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => {});
                      setSelectedCategory(cat);
                      setShowFilterModal(false);
                    }}
                    className={`px-4 py-2.5 rounded-2xl mr-2 mb-3 border ${
                      selectedCategory === cat
                        ? 'bg-gray-900 border-gray-900'
                        : 'bg-gray-50 border-gray-100'
                    }`}
                  >
                    <Text
                      className={`font-black text-xs uppercase tracking-widest ${
                        selectedCategory === cat ? 'text-white' : 'text-gray-500'
                      }`}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setSelectedCategory('All');
                  setShowFilterModal(false);
                }}
                className="mt-4 py-4 rounded-2xl bg-orange-50 items-center border border-orange-100"
              >
                <Text className="text-[#FF5722] font-black uppercase tracking-[2px] text-xs">
                  Reset Filter
                </Text>
              </TouchableOpacity>
            </Animated.View>
          </View>
        </Modal>
      )}

      <SoundtrackModal visible={showMusicModal} onClose={() => setShowMusicModal(false)} />
    </SafeAreaView>
  );
}
