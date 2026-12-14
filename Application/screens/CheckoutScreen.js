import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ChevronLeft,
  ShieldCheck,
  CreditCard,
  CheckCircle2,
  Crown,
  Lock,
  Clock,
  Flame,
  Zap,
  Tag,
  Play,
  AlertCircle,
  RotateCcw,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { supabase, getAuthenticatedUser } from '../supabaseClient';
import {
  purchaseCourseProgram,
  redeemPromoCode,
  restoreUserPurchases,
} from '../services/billingService';
import FadeInView from '../components/FadeInView';
import { useNetworkStore, checkConnectivityNow } from '../services/networkService';
import { trackAppEvent } from '../services/analyticsService';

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

export default function CheckoutScreen({ navigation, route }) {
  const { program, trainer } = route.params || {};
  const insets = useSafeAreaInsets();
  const [userId, setUserId] = useState(null);
  const [isPremium, setIsPremium] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [feedbackModal, setFeedbackModal] = useState({
    visible: false,
    type: 'info',
    title: '',
    message: '',
    unlocked: false,
  });

  useEffect(() => {
    let active = true;
    getAuthenticatedUser()
      .then(async (user) => {
        if (!active) return;
        const uid = user?.id || null;
        setUserId(uid);
        if (uid) {
          const { data: prof } = await supabase
            .from('profiles')
            .select('is_premium, role')
            .eq('id', uid)
            .maybeSingle();
          if (active && prof) {
            const unlockedByPremium = Boolean(
              prof.is_premium || prof.role === 'trainer' || prof.role === 'admin'
            );
            setIsPremium(unlockedByPremium);
            if (unlockedByPremium && program?.id) {
              navigation.replace('VideoPlayer', { program });
            }
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [navigation, program]);

  const benefits = [
    'Full Lifetime Course Access',
    'Protected HD Multi-Episode Streaming',
    'Structured Progression Framework',
    'Performance & 1RM Integration',
    'Direct Coach Curriculum Updates',
  ];

  const currency = program?.currency || trainer?.currency || 'USD';

  const ensureOnlineForCheckout = async () => {
    if (useNetworkStore.getState().isOnline) return true;
    const online = await checkConnectivityNow(3000);
    if (!online) {
      setFeedbackModal({
        visible: true,
        type: 'info',
        title: 'Offline Mode',
        message: 'An active internet connection is required to unlock courses or redeem promo codes.',
        unlocked: false,
      });
      return false;
    }
    return true;
  };

  const handleStorePurchase = async () => {
    if (isProcessing || !program) return;
    if (!(await ensureOnlineForCheckout())) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsProcessing(true);

    const res = await purchaseCourseProgram(program, userId);
    setIsProcessing(false);

    if (res.cancelled) return;

    if (res.success) {
      trackAppEvent('purchase_success', { item_type: 'course', program_id: program?.id || '' }).catch(() => {});
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setFeedbackModal({
        visible: true,
        type: 'success',
        title: 'Course Unlocked!',
        message: res.message || `You now have full lifetime access to ${program.title}.`,
        unlocked: true,
      });
    } else {
      setFeedbackModal({
        visible: true,
        type: 'info',
        title: res.storeUnavailable ? 'Google Play Billing' : 'Purchase Notice',
        message: res.message,
        unlocked: false,
      });
    }
  };

  const handleApplyPromo = async () => {
    if (!promoCode.trim() || redeeming || !program?.id) return;
    if (!(await ensureOnlineForCheckout())) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRedeeming(true);

    const res = await redeemPromoCode(promoCode, program.id);
    setRedeeming(false);

    if (res.success) {
      setPromoCode('');
      trackAppEvent('promo_redeemed', { item_type: 'course', program_id: program?.id || '' }).catch(() => {});
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setFeedbackModal({
        visible: true,
        type: 'success',
        title: 'Promo Code Applied!',
        message: res.message || `${program.title} has been unlocked on your account.`,
        unlocked: true,
      });
    } else {
      setFeedbackModal({
        visible: true,
        type: 'error',
        title: 'Invalid Code',
        message: res.message || 'Check your promo code and try again.',
        unlocked: false,
      });
    }
  };

  const handleRestore = async () => {
    if (restoring) return;
    if (!(await ensureOnlineForCheckout())) return;
    setRestoring(true);
    const res = await restoreUserPurchases(userId);
    setRestoring(false);

    const hasCourse = Boolean(
      res.isPremium || (res.unlockedProgramIds || []).includes(program?.id)
    );
    if (hasCourse) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setFeedbackModal({
        visible: true,
        type: 'success',
        title: 'Course Restored!',
        message: res.isPremium
          ? 'Your GymGo Elite membership has been restored with full course access.'
          : 'Your previous course unlock has been restored.',
        unlocked: true,
      });
    } else {
      setFeedbackModal({
        visible: true,
        type: 'info',
        title: 'Restore Purchases',
        message: res.message,
        unlocked: false,
      });
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top']}>
      <Modal
        visible={feedbackModal.visible}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="fade"
        onRequestClose={() => setFeedbackModal((prev) => ({ ...prev, visible: false }))}
      >
        <View className="flex-1 bg-black/70 justify-center items-center px-8">
          <View className="bg-white w-full rounded-[36px] p-8 items-center">
            <View
              className={`p-5 rounded-full mb-5 ${
                feedbackModal.type === 'success'
                  ? 'bg-green-50'
                  : feedbackModal.type === 'error'
                  ? 'bg-rose-50'
                  : 'bg-orange-50'
              }`}
            >
              {feedbackModal.type === 'success' ? (
                <CheckCircle2 color="#22C55E" size={46} />
              ) : (
                <AlertCircle
                  color={feedbackModal.type === 'error' ? '#EF4444' : '#FF5722'}
                  size={46}
                />
              )}
            </View>
            <Text className="text-gray-900 text-2xl font-black text-center">
              {feedbackModal.title}
            </Text>
            <Text className="text-gray-500 text-center mt-3 leading-6 font-medium mb-7">
              {feedbackModal.message}
            </Text>

            {feedbackModal.unlocked ? (
              <TouchableOpacity activeOpacity={0.85}
                className="bg-[#FF5722] w-full py-4 rounded-[22px] flex-row items-center justify-center"
                onPress={() => {
                  setFeedbackModal((prev) => ({ ...prev, visible: false }));
                  navigation.replace('VideoPlayer', { program });
                }}
              >
                <Play color="white" size={18} fill="white" />
                <Text className="text-white font-black uppercase tracking-widest text-xs ml-2">
                  Start Watching Now
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity activeOpacity={0.85} 
                className="bg-gray-900 w-full py-4 rounded-[22px] items-center"
                onPress={() => setFeedbackModal((prev) => ({ ...prev, visible: false }))}
              >
                <Text className="text-white font-black uppercase tracking-widest text-xs">
                  Close
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>

      <View className="px-6 py-4 flex-row items-center justify-between bg-white border-b border-gray-50 z-50">
        <TouchableOpacity activeOpacity={0.85}
          onPress={() => navigation.goBack()}
          className="bg-gray-50 p-2.5 rounded-xl"
        >
          <ChevronLeft color="#000" size={22} />
        </TouchableOpacity>
        <Text className="text-gray-900 font-black text-lg flex-1 text-center mx-2" numberOfLines={1}>
          Course Checkout
        </Text>
        <TouchableOpacity activeOpacity={0.85} 
          onPress={handleRestore}
          disabled={restoring}
          className="bg-gray-50 p-2.5 rounded-xl"
        >
          {restoring ? (
            <ActivityIndicator size="small" color="#FF5722" />
          ) : (
            <RotateCcw color="#64748B" size={18} />
          )}
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) + 60 }}
        >
          <FadeInView delay={60} className="px-6 mt-6">
            <View className="bg-[#1A1C1E] rounded-[36px] p-7 overflow-hidden border border-white/5">
              <View className="flex-row justify-between items-start mb-6">
                <View className="bg-white/10 px-4 py-1.5 rounded-2xl flex-row items-center">
                  <Crown color="#FF5722" size={13} fill="#FF5722" />
                  <Text className="text-white font-black text-[10px] uppercase tracking-widest ml-2">
                    Pro Video Course
                  </Text>
                </View>
                <Zap color="#FF5722" size={20} />
              </View>

              <Text className="text-white text-3xl font-black mb-3 leading-9">
                {program?.title || 'Training Course'}
              </Text>

              <View className="flex-row items-center space-x-5 mb-6">
                {program?.duration_weeks && (
                  <View className="flex-row items-center">
                    <Clock color="white" size={14} opacity={0.5} />
                    <Text className="text-white/50 font-black text-[10px] ml-1.5 uppercase tracking-widest">
                      {program.duration_weeks} Weeks
                    </Text>
                  </View>
                )}
                {program?.difficulty && (
                  <View className="flex-row items-center">
                    <Flame color="#FF5722" size={14} />
                    <Text className="text-white/50 font-black text-[10px] ml-1.5 uppercase tracking-widest">
                      {program.difficulty}
                    </Text>
                  </View>
                )}
              </View>

              <View className="flex-row items-center border-t border-white/10 pt-5">
                <Image
                  source={resolveImageSource(trainer?.imageUrl || trainer?.image)}
                  className="w-12 h-12 rounded-2xl bg-white/10"
                />
                <View className="ml-4 flex-1">
                  <Text className="text-white/40 font-bold text-[9px] uppercase tracking-[2px]">
                    Course Creator
                  </Text>
                  <Text className="text-white font-black text-base" numberOfLines={1}>
                    {trainer?.name || 'Certified Coach'}
                  </Text>
                </View>
                <View className="bg-green-500/20 px-3 py-1 rounded-xl">
                  <Text className="text-green-400 font-black text-[9px] uppercase tracking-wider">
                    Verified
                  </Text>
                </View>
              </View>
            </View>
          </FadeInView>

          <FadeInView delay={120} className="px-6 mt-5">
            <View className="bg-white p-6 rounded-[28px] border border-gray-100">
              <Text className="text-gray-400 font-bold text-[10px] uppercase tracking-widest mb-4">
                Included With Enrollment
              </Text>
              <View className="space-y-3.5">
                {benefits.map((benefit, i) => (
                  <View key={i} className="flex-row items-center">
                    <View className="bg-orange-50 p-1.5 rounded-xl border border-orange-100 mr-3.5">
                      <CheckCircle2 color="#FF5722" size={14} />
                    </View>
                    <Text className="text-gray-800 font-bold text-sm flex-1">{benefit}</Text>
                  </View>
                ))}
              </View>
            </View>
          </FadeInView>

          <FadeInView delay={180} className="px-6 mt-5">
            <View className="bg-gray-50 p-5 rounded-[28px] border border-gray-100">
              <View className="flex-row items-center mb-3">
                <Tag color="#FF5722" size={16} />
                <Text className="text-gray-900 font-black text-xs uppercase tracking-wider ml-2">
                  Have a Promo or Access Code?
                </Text>
              </View>
              <View className="flex-row items-center space-x-2.5">
                <TextInput
                  className="flex-1 bg-white border border-gray-200 rounded-2xl px-4 h-12 font-black text-gray-900 text-sm uppercase"
                  placeholder="ENTER CODE"
                  placeholderTextColor="#CBD5E1"
                  autoCapitalize="characters"
                  autoCorrect={false}
                  value={promoCode}
                  onChangeText={setPromoCode}
                />
                <TouchableOpacity activeOpacity={0.85}
                  onPress={handleApplyPromo}
                  disabled={!promoCode.trim() || redeeming}
                  className={`px-5 h-12 rounded-2xl items-center justify-center ${
                    promoCode.trim() ? 'bg-gray-900' : 'bg-gray-200'
                  }`}
                >
                  {redeeming ? (
                    <ActivityIndicator size="small" color="white" />
                  ) : (
                    <Text className="text-white font-black text-xs uppercase tracking-wider">
                      Apply
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </FadeInView>

          <FadeInView delay={240} className="px-6 mt-5">
            <View className="bg-white p-6 rounded-[28px] border border-gray-100 shadow-sm">
              <View className="flex-row items-center justify-between mb-6">
                <View>
                  <Text className="text-gray-400 font-bold text-[10px] uppercase tracking-widest mb-1">
                    One-Time Unlock
                  </Text>
                  <Text className="text-gray-900 text-4xl font-black tracking-tighter">
                    {program?.price}{' '}
                    <Text className="text-lg text-gray-400 font-bold">{currency}</Text>
                  </Text>
                </View>
                <View className="items-center">
                  <ShieldCheck color="#22C55E" size={26} />
                  <Text className="text-green-600 font-black text-[8px] uppercase tracking-widest mt-1">
                    Google Play
                  </Text>
                </View>
              </View>

              <TouchableOpacity activeOpacity={0.85} 
                className="bg-[#FF5722] py-5 rounded-[24px] items-center justify-center flex-row shadow-lg shadow-orange-500/30"
                onPress={handleStorePurchase}
                disabled={isProcessing}
              >
                {isProcessing ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <>
                    <CreditCard color="white" size={20} />
                    <Text className="text-white font-black text-sm uppercase tracking-wider ml-2.5" numberOfLines={1}>
                      Unlock With Google Play
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              <View className="mt-4 flex-row items-center justify-center opacity-40">
                <Lock color="#111" size={11} />
                <Text className="text-gray-900 font-bold text-[9px] uppercase tracking-widest ml-1.5">
                  Verified Store Billing & Instant Cloud Sync
                </Text>
              </View>
            </View>
          </FadeInView>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
