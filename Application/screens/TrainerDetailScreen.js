import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
  Modal,
  TextInput,
  Linking,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import { supabase, getAuthenticatedUser } from '../supabaseClient';
import {
  fetchPublicProfileCards,
  fetchProgramEpisodeCounts,
} from '../services/publicProfilesService';
import {
  ChevronLeft,
  Star,
  Play,
  Lock,
  CheckCircle2,
  Clock,
  Flame,
  ShieldCheck,
  Award,
  Globe,
  Briefcase,
  MessageSquare,
  X,
  MapPin,
  AlertCircle,
  Crown,
  Zap,
  Film,
  Mail,
} from 'lucide-react-native';
import FadeInView from '../components/FadeInView';
import { readOfflineCache, writeOfflineCache } from '../services/offlineCache';
import { useNetworkStore, isNetworkError } from '../services/networkService';
import { safeOpenUrl } from '../utils/linking';

const SUPPORT_URL = 'https://gymgo.milanwebportal.com/support.html';
const COACH_EMAIL = 'contact@milanwebportal.com';
const GYMGO_TEAM_IMG = require('../assets/gymgo-team.jpg');
const FALLBACK_COACH_AVATAR = {
  uri: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=200&q=80',
};

const resolveImageSource = (img, fallback = FALLBACK_COACH_AVATAR) => {
  if (!img) return fallback;
  if (typeof img === 'number') return img;
  if (typeof img === 'string') return { uri: img };
  if (typeof img === 'object' && typeof img.uri === 'string' && img.uri) return img;
  return fallback;
};

export default function TrainerDetailScreen({ navigation, route }) {
  const { trainer } = route.params || {};
  const insets = useSafeAreaInsets();
  const [programs, setPrograms] = useState([]);
  const [episodeCounts, setEpisodeCounts] = useState({});
  const [reviewsList, setReviewsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const hasLoadedOnceRef = useRef(false);
  const [userPurchases, setUserPurchases] = useState([]);
  const [isUserPremium, setIsUserPremium] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [trainerDetails, setTrainerDetails] = useState(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusModal, setStatusModal] = useState({
    visible: false,
    type: 'success',
    title: '',
    message: '',
  });

  const showStatus = (type, title, message) => {
    setStatusModal({ visible: true, type, title, message });
  };

  const fetchTrainerContent = async () => {
    try {
      const user = await getAuthenticatedUser();
      setCurrentUser(user);

      const cacheNamespace = `trainer_detail_${trainer?.id || 'team'}`;
      const cached = user ? await readOfflineCache(user.id, cacheNamespace) : null;

      if (!hasLoadedOnceRef.current) {
        if (cached) {
          setIsUserPremium(Boolean(cached.isUserPremium));
          setTrainerDetails(cached.trainerDetails || null);
          setPrograms(cached.programs || []);
          setUserPurchases(cached.userPurchases || []);
          setEpisodeCounts(cached.episodeCounts || {});
          setReviewsList(cached.reviewsList || []);
          setLoading(false);
          hasLoadedOnceRef.current = true;
        } else {
          setLoading(true);
        }
      }

      if (!useNetworkStore.getState().isOnline) {
        return;
      }

      const isTeam = Boolean(trainer?.isGymGoTeam);
      if (!isTeam && !trainer?.id) {
        setLoading(false);
        return;
      }

      const [primaryRes, purchasesRes, reviewsRes, userProfileRes] = await Promise.all([
        isTeam
          ? supabase.from('training_programs').select('*').eq('is_active', true)
          : supabase
              .from('trainer_profiles')
              .select('*, training_programs(*), gyms(*)')
              .eq('id', trainer.id)
              .single(),
        user
          ? supabase.from('user_purchases').select('program_id').eq('user_id', user.id)
          : Promise.resolve({ data: null }),
        !isTeam
          ? supabase
              .from('trainer_reviews')
              .select('id, user_id, rating, comment, created_at')
              .eq('trainer_id', trainer.id)
              .order('created_at', { ascending: false })
              .limit(15)
          : Promise.resolve({ data: [] }),
        user
          ? supabase.from('profiles').select('is_premium, role').eq('id', user.id).single()
          : Promise.resolve({ data: null }),
      ]);

      if (userProfileRes?.data) {
        setIsUserPremium(
          Boolean(
            userProfileRes.data.is_premium ||
              userProfileRes.data.role === 'trainer' ||
              userProfileRes.data.role === 'admin'
          )
        );
      }

      let activePrograms = [];
      let trainerUserId = null;
      let nextTrainerDetails = null;
      if (isTeam) {
        activePrograms = primaryRes?.data || [];
        nextTrainerDetails = {
          id: 'gymgo-team',
          isGymGoTeam: true,
          currency: 'USD',
          rating_avg: 5.0,
          total_reviews: 0,
          biography:
            'Official GymGo Pro Team curriculum featuring structured strength, hypertrophy, and athletic performance video courses.',
          specializations: ['Strength', 'Hypertrophy', 'Athletic Conditioning'],
          profiles: {
            first_name: 'GymGo',
            last_name: 'Team',
            is_verified: true,
            email: COACH_EMAIL,
          },
        };
        setTrainerDetails(nextTrainerDetails);
        setPrograms(activePrograms);
      } else if (primaryRes?.data) {
        const tpData = primaryRes.data;
        trainerUserId = tpData.user_id || null;
        nextTrainerDetails = tpData;
        setTrainerDetails(tpData);
        activePrograms = (tpData.training_programs || []).filter((p) => p.is_active !== false);
        setPrograms(activePrograms);
      }

      const nextPurchases = purchasesRes?.data ? purchasesRes.data.map((p) => p.program_id) : [];
      if (purchasesRes?.data) {
        setUserPurchases(nextPurchases);
      }

      const progIds = activePrograms.map((p) => p.id);
      const revData = reviewsRes?.data || [];
      const cardLookupIds = [
        ...(trainerUserId ? [trainerUserId] : []),
        ...(!isTeam ? revData.map((r) => r.user_id).filter(Boolean) : []),
      ];

      const [countsMap, profileCardsMap] = await Promise.all([
        progIds.length > 0 ? fetchProgramEpisodeCounts(progIds) : Promise.resolve({}),
        cardLookupIds.length > 0 ? fetchPublicProfileCards(cardLookupIds) : Promise.resolve(new Map()),
      ]);

      if (!isTeam && primaryRes?.data && trainerUserId) {
        nextTrainerDetails = {
          ...nextTrainerDetails,
          profiles: profileCardsMap.get(trainerUserId) || null,
        };
        setTrainerDetails(nextTrainerDetails);
      }

      if (progIds.length > 0) {
        setEpisodeCounts(countsMap);
      }

      let nextReviews = [];
      if (!isTeam && revData.length > 0) {
        const profilesMap = {};
        profileCardsMap.forEach((rp, id) => {
          const lastInitial = rp.last_name
            ? rp.last_name.endsWith('.')
              ? rp.last_name
              : `${rp.last_name[0]}.`
            : '';
          profilesMap[id] = `${rp.first_name || 'Athlete'} ${lastInitial}`.trim();
        });

        nextReviews = revData.map((r) => ({
          ...r,
          authorName: profilesMap[r.user_id] || 'Verified Athlete',
        }));
        setReviewsList(nextReviews);

        if (user) {
          const mine = revData.find((r) => r.user_id === user.id);
          if (mine) {
            setNewRating(mine.rating || 5);
            setNewComment(mine.comment || '');
          }
        }
      } else {
        setReviewsList([]);
      }

      if (user && nextTrainerDetails) {
        const resolvedPremium = userProfileRes?.data
          ? Boolean(
              userProfileRes.data.is_premium ||
                userProfileRes.data.role === 'trainer' ||
                userProfileRes.data.role === 'admin'
            )
          : isUserPremium;
        writeOfflineCache(user.id, cacheNamespace, {
          isUserPremium: resolvedPremium,
          trainerDetails: nextTrainerDetails,
          programs: activePrograms,
          userPurchases: nextPurchases,
          episodeCounts: countsMap,
          reviewsList: nextReviews,
        }).catch(() => {});
      }
      hasLoadedOnceRef.current = true;
    } catch (error) {
      if (__DEV__) console.error('Error fetching trainer content:', error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchTrainerContent();
    }, [trainer?.id])
  );

  const submitReview = async () => {
    if (!useNetworkStore.getState().isOnline) {
      showStatus('error', 'Offline Mode', 'An internet connection is required to post a review.');
      return;
    }

    if (!currentUser) {
      showStatus('error', 'Authentication Required', 'Please log in to leave a trainer review.');
      return;
    }

    if (currentUser.id === trainerDetails?.user_id) {
      showStatus('error', 'Action Not Allowed', 'Trainers cannot submit reviews on their own profile.');
      return;
    }

    try {
      setIsSubmitting(true);

      const { error: upsertError } = await supabase.from('trainer_reviews').upsert(
        {
          trainer_id: trainer.id,
          user_id: currentUser.id,
          rating: newRating,
          comment: newComment.trim(),
        },
        { onConflict: 'trainer_id,user_id' }
      );

      if (upsertError) throw upsertError;

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowReviewModal(false);
      await fetchTrainerContent();
      showStatus('success', 'Review Saved', 'Thank you for rating your training experience!');
    } catch (error) {
      if (isNetworkError(error)) {
        showStatus('error', 'Offline Mode', 'An internet connection is required to post a review.');
      } else {
        showStatus('error', 'Could Not Save Review', error.message || 'Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenProgram = (program) => {
    const isPurchased =
      isUserPremium ||
      userPurchases.includes(program.id) ||
      !program.is_premium ||
      Number(program.price) === 0;
    if (isPurchased) {
      navigation.navigate('VideoPlayer', { program });
    } else {
      navigation.navigate('Checkout', {
        program,
        trainer: {
          ...trainer,
          currency: trainerDetails?.currency || trainer?.currency || 'USD',
        },
      });
    }
  };

  const handleContactCoach = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const phone = trainerDetails?.profiles?.phone;
    const email = trainerDetails?.profiles?.email;
    if (phone) {
      safeOpenUrl(`tel:${phone}`);
    } else if (email) {
      safeOpenUrl(`mailto:${email}?subject=GymGo%201-on-1%20Training%20Inquiry`);
    } else {
      safeOpenUrl(SUPPORT_URL);
    }
  };

  const currency = trainerDetails?.currency || trainer?.currency || 'USD';
  const liveRating = Number(trainerDetails?.rating_avg ?? trainer?.rating ?? 5.0).toFixed(1);
  const liveReviewsCount = trainerDetails?.total_reviews ?? reviewsList.length ?? trainer?.reviews ?? 0;

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>
      <View className="px-6 py-4 flex-row items-center justify-between bg-white border-b border-gray-50 z-50">
        <TouchableOpacity activeOpacity={0.85} onPress={() => navigation.goBack()} className="bg-gray-50 p-2.5 rounded-xl">
          <ChevronLeft color="#000" size={22} />
        </TouchableOpacity>
        <Text className="text-gray-900 font-black text-lg flex-1 text-center mx-2" numberOfLines={1}>
          Trainer Profile
        </Text>
        {!trainer?.isGymGoTeam ? (
          <TouchableOpacity activeOpacity={0.85} 
            onPress={() => setShowReviewModal(true)}
            className="bg-orange-50 p-2.5 rounded-xl border border-orange-100"
          >
            <MessageSquare color="#FF5722" size={18} />
          </TouchableOpacity>
        ) : (
          <View className="w-10" />
        )}
      </View>

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <FadeInView delay={80} className="px-6 items-center mt-6">
          <View className="relative">
            <Image
              source={
                trainer?.isGymGoTeam
                  ? GYMGO_TEAM_IMG
                  : resolveImageSource(
                      trainerDetails?.profiles?.avatar_url || trainer?.imageUrl || trainer?.image,
                      GYMGO_TEAM_IMG
                    )
              }
              className="w-32 h-32 rounded-[40px] border-4 border-white bg-gray-100"
            />
            {(trainerDetails?.profiles?.is_verified || trainer?.is_verified) && (
              <View className="absolute -bottom-2 -right-2 bg-blue-500 p-2 rounded-2xl border-4 border-white">
                <ShieldCheck color="white" size={18} />
              </View>
            )}
          </View>

          <Text className="text-3xl font-black text-gray-900 mt-5 text-center">
            {trainerDetails?.profiles
              ? `${trainerDetails.profiles.first_name || ''} ${
                  trainerDetails.profiles.last_name || ''
                }`.trim()
              : trainer?.name}
          </Text>

          <View className="flex-row flex-wrap justify-center mt-3 px-4">
            {(trainerDetails?.specializations || [trainer?.specialty || 'Strength Trainer']).map(
              (spec, i) => (
                <View
                  key={i}
                  className="bg-orange-50 px-3.5 py-1.5 rounded-2xl m-1 border border-orange-100"
                >
                  <Text className="text-[#FF5722] font-black text-[10px] uppercase tracking-[1px]">
                    {spec}
                  </Text>
                </View>
              )
            )}
          </View>

          <View className="flex-row items-center mt-5 bg-gray-50 px-6 py-4 rounded-[28px] border border-gray-100">
            <View className="flex-row items-center">
              <Star color="#FBBF24" size={18} fill="#FBBF24" />
              <Text className="text-gray-900 font-black text-base ml-2">{liveRating}</Text>
            </View>
            <View className="w-[1px] h-5 bg-gray-200 mx-5" />
            <Text className="text-gray-500 font-bold text-[11px] uppercase tracking-widest">
              {liveReviewsCount} {liveReviewsCount === 1 ? 'Review' : 'Reviews'}
            </Text>
          </View>

          {trainerDetails?.gyms?.name && (
            <View className="mt-4 flex-row items-center">
              <MapPin color="#9CA3AF" size={14} />
              <Text className="text-gray-400 font-bold text-[10px] ml-1.5 uppercase tracking-widest">
                {trainerDetails.gyms.name}
              </Text>
            </View>
          )}
        </FadeInView>

        <View className="px-6 mt-8">
          <View className="flex-row justify-between mb-4">
            {trainerDetails?.years_of_experience != null && (
              <View style={{ width: trainerDetails?.profiles?.city ? '48%' : '100%' }}>
                <View className="bg-white p-5 rounded-[28px] border border-gray-100">
                  <View className="bg-blue-500/10 p-3 rounded-2xl self-start mb-3">
                    <Briefcase color="#3B82F6" size={18} />
                  </View>
                  <Text className="text-gray-400 font-bold text-[10px] uppercase tracking-widest mb-1">
                    Experience
                  </Text>
                  <Text className="text-gray-900 font-black text-base">
                    {trainerDetails.years_of_experience} Years
                  </Text>
                </View>
              </View>
            )}

            {trainerDetails?.profiles?.city && (
              <View style={{ width: trainerDetails?.years_of_experience != null ? '48%' : '100%' }}>
                <View className="bg-white p-5 rounded-[28px] border border-gray-100">
                  <View className="bg-red-500/10 p-3 rounded-2xl self-start mb-3">
                    <MapPin color="#EF4444" size={18} />
                  </View>
                  <Text className="text-gray-400 font-bold text-[10px] uppercase tracking-widest mb-1">
                    Location
                  </Text>
                  <Text className="text-gray-900 font-black text-base">
                    {trainerDetails.profiles.city}
                  </Text>
                </View>
              </View>
            )}
          </View>

          {trainerDetails?.languages && trainerDetails.languages.length > 0 && (
            <View className="w-full mb-4 bg-white p-5 rounded-[28px] border border-gray-100 flex-row items-center">
              <View className="bg-green-500/10 p-3 rounded-2xl mr-4">
                <Globe color="#22C55E" size={20} />
              </View>
              <View className="flex-1">
                <Text className="text-gray-400 font-bold text-[10px] uppercase tracking-widest mb-1">
                  Training Languages
                </Text>
                <Text className="text-gray-900 font-black text-base">
                  {trainerDetails.languages.join(', ')}
                </Text>
              </View>
            </View>
          )}

          {trainerDetails?.certifications && (
            <View className="w-full mb-4 bg-white p-5 rounded-[28px] border border-gray-100 flex-row items-center">
              <View className="bg-orange-500/10 p-3 rounded-2xl mr-4">
                <Award color="#FF5722" size={20} />
              </View>
              <View className="flex-1">
                <Text className="text-gray-400 font-bold text-[10px] uppercase tracking-widest mb-1">
                  Credentials
                </Text>
                <Text className="text-gray-900 font-black text-base">
                  {(() => {
                    try {
                      const certs =
                        typeof trainerDetails.certifications === 'string'
                          ? JSON.parse(trainerDetails.certifications)
                          : trainerDetails.certifications;
                      if (Array.isArray(certs)) {
                        return certs.map((c) => c?.name || c).filter(Boolean).join(', ') || 'Certified Specialist';
                      }
                      return certs?.name || String(certs);
                    } catch {
                      return String(trainerDetails.certifications);
                    }
                  })()}
                </Text>
              </View>
            </View>
          )}
        </View>

        {(trainerDetails?.biography || trainer?.bio) && (
          <FadeInView delay={180} className="px-6 mt-4">
            <Text className="text-2xl font-black text-gray-900 mb-3">Trainer Biography</Text>
            <Text className="text-gray-500 font-medium leading-7 text-base">
              {trainerDetails?.biography || trainer?.bio}
            </Text>
          </FadeInView>
        )}

        <View className="px-6 mt-10">
          <Text className="text-gray-400 font-black text-[9px] uppercase tracking-[4px] mb-1">
            VIDEO CURRICULUM
          </Text>
          <Text className="text-2xl font-black text-gray-900 mb-5">Courses & Programs</Text>

          {loading ? (
            <ActivityIndicator color="#FF5722" className="my-6" />
          ) : programs.length > 0 ? (
            programs.map((program, idx) => {
              const isFree = !program.is_premium || Number(program.price) === 0;
              const isPurchased = isUserPremium || userPurchases.includes(program.id) || isFree;
              const epCount = episodeCounts[program.id] || 0;
              const progCurrency = program.currency || currency;

              return (
                <FadeInView key={program.id} delay={idx * 100}>
                  <View className="bg-[#1A1C1E] rounded-[36px] p-7 mb-5 overflow-hidden border border-white/5">
                    <View className="flex-row justify-between items-center mb-5">
                      <View className="bg-white/10 px-3.5 py-1.5 rounded-2xl flex-row items-center">
                        <Crown color="#FF5722" size={13} fill="#FF5722" />
                        <Text className="text-white font-black text-[10px] uppercase tracking-widest ml-2">
                          {isFree ? 'Starter Course' : 'Pro Video Course'}
                        </Text>
                      </View>
                      {epCount > 0 && (
                        <View className="bg-[#FF5722]/20 px-3 py-1 rounded-xl flex-row items-center">
                          <Film color="#FF5722" size={12} />
                          <Text className="text-[#FF5722] font-black text-[9px] uppercase tracking-wider ml-1.5">
                            {epCount} {epCount === 1 ? 'Episode' : 'Episodes'}
                          </Text>
                        </View>
                      )}
                    </View>

                    <Text className="text-white text-2xl font-black mb-2 leading-tight" numberOfLines={2}>
                      {program.title}
                    </Text>

                    {program.description ? (
                      <Text className="text-white/60 text-xs font-medium leading-5 mb-5" numberOfLines={3}>
                        {program.description}
                      </Text>
                    ) : null}

                    <View className="flex-row items-center space-x-5 mb-6">
                      <View className="flex-row items-center">
                        <Clock color="white" size={14} opacity={0.5} />
                        <Text className="text-white/50 font-black text-[10px] ml-1.5 uppercase tracking-widest">
                          {program.duration_weeks || 4} Weeks
                        </Text>
                      </View>
                      <View className="flex-row items-center">
                        <Flame color="#FF5722" size={14} />
                        <Text className="text-white/50 font-black text-[10px] ml-1.5 uppercase tracking-widest">
                          {program.difficulty || 'Intermediate'}
                        </Text>
                      </View>
                    </View>

                    <TouchableOpacity activeOpacity={0.85}
                      onPress={() => handleOpenProgram(program)}
                      className={`py-4 rounded-[22px] items-center justify-center flex-row ${
                        isPurchased ? 'bg-white' : 'bg-[#FF5722]'
                      }`}
                    >
                      {isPurchased ? (
                        <>
                          <Play color="black" size={17} fill="black" />
                          <Text className="text-black font-black uppercase tracking-widest ml-2 text-xs">
                            Watch Course
                          </Text>
                        </>
                      ) : (
                        <>
                          <Lock color="white" size={16} />
                          <Text className="text-white font-black uppercase tracking-wider ml-2 text-xs" numberOfLines={1}>
                            Unlock Course ({program.price} {progCurrency})
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>
                  </View>
                </FadeInView>
              );
            })
          ) : (
            <View className="bg-gray-50 rounded-[32px] p-10 items-center border border-dashed border-gray-200">
              <Zap color="#CBD5E1" size={36} />
              <Text className="text-gray-400 font-black mt-3 text-center uppercase tracking-widest text-[10px]">
                No courses published yet
              </Text>
            </View>
          )}
        </View>

        {!trainer?.isGymGoTeam && (
        <View className="px-6 mt-8 mb-24">
          <View className="flex-row items-center justify-between mb-5">
            <View>
              <Text className="text-gray-400 font-black text-[9px] uppercase tracking-[4px] mb-1">
                ATHLETE FEEDBACK
              </Text>
              <Text className="text-2xl font-black text-gray-900">Reviews</Text>
            </View>
            <TouchableOpacity activeOpacity={0.85} 
              onPress={() => setShowReviewModal(true)}
              className="bg-orange-50 px-4 py-2.5 rounded-2xl border border-orange-100 flex-row items-center"
            >
              <Star color="#FF5722" size={14} fill="#FF5722" />
              <Text className="text-[#FF5722] font-black text-[10px] uppercase tracking-wider ml-1.5">
                Rate Trainer
              </Text>
            </TouchableOpacity>
          </View>

          {reviewsList.length === 0 ? (
            <View className="bg-gray-50 rounded-[28px] p-8 items-center border border-dashed border-gray-200">
              <Text className="text-gray-500 font-bold text-xs text-center">
                No reviews yet. Be the first athlete to rate this trainer!
              </Text>
            </View>
          ) : (
            reviewsList.map((rev) => (
              <View
                key={rev.id}
                className="bg-gray-50 rounded-[24px] p-5 mb-3 border border-gray-100"
              >
                <View className="flex-row items-center justify-between mb-2">
                  <Text className="text-gray-900 font-black text-sm">{rev.authorName}</Text>
                  <View className="flex-row items-center">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        size={12}
                        color={s <= rev.rating ? '#FBBF24' : '#E5E7EB'}
                        fill={s <= rev.rating ? '#FBBF24' : 'transparent'}
                      />
                    ))}
                  </View>
                </View>
                {rev.comment ? (
                  <Text className="text-gray-600 font-medium text-xs leading-5">{rev.comment}</Text>
                ) : null}
              </View>
            ))
          )}
        </View>
        )}
      </ScrollView>

      <View
        style={{ paddingBottom: Math.max(insets.bottom, 16) }}
        className="px-6 pt-4 border-t border-gray-100 flex-row bg-white items-center"
      >
        <View className="flex-1">
          <Text className="text-gray-400 font-bold text-[10px] uppercase tracking-widest mb-0.5">
            1-on-1 Consultation
          </Text>
          <Text className="text-gray-900 font-black text-xl">
            {trainerDetails?.hourly_rate
              ? `${trainerDetails.hourly_rate} ${currency}`
              : 'Direct Inquiry'}
          </Text>
        </View>
        <TouchableOpacity activeOpacity={0.85}
          onPress={handleContactCoach}
          className="bg-[#FF5722] px-5 h-14 rounded-[22px] flex-row items-center justify-center shadow-lg shadow-orange-500/30 shrink-0"
        >
          <Mail color="white" size={16} />
          <Text className="text-white font-black text-xs uppercase tracking-wider ml-2" numberOfLines={1}>
            Contact Trainer
          </Text>
        </TouchableOpacity>
      </View>

      <Modal
        visible={showReviewModal}
        animationType="slide"
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => setShowReviewModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          className="flex-1 bg-black/60 justify-end"
        >
          <View className="bg-white rounded-t-[40px] p-8 pb-10 shadow-2xl">
            <View className="flex-row justify-between items-center mb-6">
              <Text className="text-2xl font-black text-gray-900">Rate Your Trainer</Text>
              <TouchableOpacity activeOpacity={0.85} 
                onPress={() => setShowReviewModal(false)}
                className="bg-gray-100 p-2.5 rounded-full"
              >
                <X color="#6B7280" size={20} />
              </TouchableOpacity>
            </View>

            <Text className="text-gray-400 font-bold text-[10px] uppercase tracking-widest mb-3">
              Select Rating
            </Text>
            <View className="flex-row mb-6">
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity activeOpacity={0.85} key={star} onPress={() => setNewRating(star)} className="mr-3 p-1">
                  <Star
                    color={star <= newRating ? '#FBBF24' : '#E5E7EB'}
                    fill={star <= newRating ? '#FBBF24' : 'transparent'}
                    size={32}
                  />
                </TouchableOpacity>
              ))}
            </View>

            <Text className="text-gray-400 font-bold text-[10px] uppercase tracking-widest mb-3">
              Review Comment
            </Text>
            <TextInput
              multiline
              placeholder="Share feedback on this trainer's courses and guidance..."
              className="bg-gray-50 rounded-2xl p-4 h-28 font-medium text-gray-900 text-base border border-gray-100"
              value={newComment}
              onChangeText={setNewComment}
              placeholderTextColor="#9CA3AF"
              maxLength={500}
            />

            <TouchableOpacity activeOpacity={0.85} 
              onPress={submitReview}
              disabled={isSubmitting}
              className={`mt-6 py-5 rounded-3xl items-center ${
                isSubmitting ? 'bg-gray-400' : 'bg-[#FF5722]'
              }`}
            >
              {isSubmitting ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="text-white font-black text-sm uppercase tracking-widest">
                  Submit Review
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={statusModal.visible}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="fade"
        onRequestClose={() => setStatusModal((prev) => ({ ...prev, visible: false }))}
      >
        <View className="flex-1 bg-black/50 justify-center items-center px-8">
          <View className="bg-white w-full rounded-[36px] p-8 items-center shadow-2xl">
            <View
              className={`p-5 rounded-full mb-5 ${
                statusModal.type === 'success' ? 'bg-green-50' : 'bg-red-50'
              }`}
            >
              {statusModal.type === 'success' ? (
                <CheckCircle2 color="#22C55E" size={44} />
              ) : (
                <AlertCircle color="#EF4444" size={44} />
              )}
            </View>
            <Text className="text-2xl font-black text-gray-900 mb-2 text-center">
              {statusModal.title}
            </Text>
            <Text className="text-gray-500 font-medium text-center leading-6 mb-7">
              {statusModal.message}
            </Text>
            <TouchableOpacity activeOpacity={0.85}
              onPress={() => setStatusModal((prev) => ({ ...prev, visible: false }))}
              className={`w-full py-4 rounded-2xl items-center ${
                statusModal.type === 'success' ? 'bg-green-500' : 'bg-red-500'
              }`}
            >
              <Text className="text-white font-black text-xs uppercase tracking-widest">
                Continue
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
