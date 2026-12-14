import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ChevronLeft,
  Crown,
  Zap,
  Target,
  ShieldCheck,
  ArrowUpRight,
  Headset,
  Droplet,
  TrendingUp,
  Tag,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { getAuthenticatedUser } from '../supabaseClient';
import {
  getSubscriptionOfferings,
  purchasePremiumPlan,
  restoreUserPurchases,
  redeemPromoCode,
} from '../services/billingService';
import { useNetworkStore, checkConnectivityNow } from '../services/networkService';
import { safeOpenUrl } from '../utils/linking';
import { trackAppEvent } from '../services/analyticsService';

const PRIVACY_URL = 'https://gymgo.milanwebportal.com/privacy.html';
const TERMS_URL = 'https://gymgo.milanwebportal.com/terms.html';

export default function PremiumScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [selectedPlan, setSelectedPlan] = useState('annual');
  const [userId, setUserId] = useState(null);
  const [offerings, setOfferings] = useState(null);
  const [purchasing, setPurchasing] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [showPromoBox, setShowPromoBox] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [statusModal, setStatusModal] = useState({
    visible: false,
    type: 'info',
    title: '',
    message: '',
    activated: false,
  });

  useEffect(() => {
    trackAppEvent('paywall_view', { source: 'premium_screen' }).catch(() => {});
    getAuthenticatedUser().then((user) => {
      setUserId(user?.id || null);
    });
    getSubscriptionOfferings().then(setOfferings).catch(() => {});
  }, []);

  const handleSelectPlan = (plan) => {
    setSelectedPlan(plan);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const ensureOnlineForBilling = async () => {
    if (useNetworkStore.getState().isOnline) return true;
    const online = await checkConnectivityNow(3000);
    if (!online) {
      setStatusModal({
        visible: true,
        type: 'info',
        title: 'Offline Mode',
        message: 'An active internet connection is required for subscriptions, restoring purchases, and promo codes.',
        activated: false,
      });
      return false;
    }
    return true;
  };

  const handleStartMembership = async () => {
    if (purchasing) return;
    if (!(await ensureOnlineForBilling())) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setPurchasing(true);

    const res = await purchasePremiumPlan(selectedPlan, userId);
    setPurchasing(false);

    if (res.cancelled) return;

    if (res.success) {
      trackAppEvent('purchase_success', { item_type: 'subscription', plan: selectedPlan }).catch(() => {});
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setStatusModal({
        visible: true,
        type: 'success',
        title: 'Welcome to GymGo Elite!',
        message: res.message || 'All Pro features, analytics, and ad-free tracking are now active.',
        activated: true,
      });
    } else {
      setShowPromoBox(true);
      setStatusModal({
        visible: true,
        type: 'info',
        title: 'Store Subscription',
        message: res.message,
        activated: false,
      });
    }
  };

  const handleRestore = async () => {
    if (restoring) return;
    if (!(await ensureOnlineForBilling())) return;
    setRestoring(true);
    const res = await restoreUserPurchases(userId);
    setRestoring(false);

    if (res.isPremium) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setStatusModal({
        visible: true,
        type: 'success',
        title: 'Membership Restored',
        message: 'Your GymGo Elite subscription has been restored.',
        activated: true,
      });
    } else {
      setStatusModal({
        visible: true,
        type: 'info',
        title: 'Restore Purchases',
        message: res.message,
        activated: false,
      });
    }
  };

  const handleRedeemPromo = async () => {
    if (!promoCode.trim() || redeeming) return;
    if (!(await ensureOnlineForBilling())) return;
    setRedeeming(true);
    const res = await redeemPromoCode(promoCode, null);
    setRedeeming(false);

    if (res.success) {
      setPromoCode('');
      trackAppEvent('promo_redeemed', { item_type: 'subscription' }).catch(() => {});
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setStatusModal({
        visible: true,
        type: 'success',
        title: 'Elite Access Activated!',
        message: res.message || 'Your promo code unlocked full GymGo Premium access.',
        activated: true,
      });
    } else {
      setStatusModal({
        visible: true,
        type: 'error',
        title: 'Invalid Promo Code',
        message: res.message || 'Please check the code and try again.',
        activated: false,
      });
    }
  };

  const features = [
    {
      title: 'Smart AI Workouts',
      desc: 'Auto weight & rep targets',
      icon: <TrendingUp color="#FF5722" size={22} />,
      bg: 'bg-orange-500/10',
    },
    {
      title: 'Adaptive Split Plan',
      desc: 'Smart split & 96h muscle recovery',
      icon: <Zap color="#3B82F6" size={22} />,
      bg: 'bg-blue-500/10',
    },
    {
      title: 'Pro Analytics & 1RM Charts',
      desc: 'Volume growth, Epley/Brzycki PRs & trends',
      icon: <Target color="#22C55E" size={22} />,
      bg: 'bg-green-500/10',
    },
    {
      title: 'Adaptive TDEE Calibration',
      desc: 'Dynamic calories & macros synced to weight',
      icon: <ShieldCheck color="#EF4444" size={22} />,
      bg: 'bg-red-500/10',
    },
    {
      title: 'Unlimited Workout Archive',
      desc: 'Full multi-year history & heatmap filtering',
      icon: <Crown color="#A855F7" size={22} />,
      bg: 'bg-purple-500/10',
    },
    {
      title: 'Recovery Readiness Map',
      desc: 'Per-muscle fatigue & readiness percentages',
      icon: <Droplet color="#06B6D4" size={22} />,
      bg: 'bg-cyan-500/10',
    },
    {
      title: '100% Ad-Free Interface',
      desc: 'Zero distractions during heavy sessions',
      icon: <Zap color="#F59E0B" size={22} />,
      bg: 'bg-amber-500/10',
    },
    {
      title: 'Priority Athlete Support',
      desc: 'Direct technical & coaching assistance',
      icon: <Headset color="#EC4899" size={22} />,
      bg: 'bg-pink-500/10',
    },
  ];

  const annualPrimaryPrice =
    offerings?.annualPackage?.product?.pricePerMonthString ||
    offerings?.annualPackage?.product?.priceString ||
    '$5.99';
  const annualSubunitLabel = offerings?.annualPackage?.product?.pricePerMonthString
    ? 'per month'
    : offerings?.annualPackage?.product?.priceString
      ? 'per year'
      : 'per month';
  const monthlyPrimaryPrice = offerings?.monthlyPackage?.product?.priceString || '$9.99';

  return (
    <View className="flex-1 bg-[#0A0A0A]">
      <StatusBar style="light" translucent backgroundColor="transparent" />
      <Modal
        visible={statusModal.visible}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="fade"
        onRequestClose={() => setStatusModal((prev) => ({ ...prev, visible: false }))}
      >
        <View className="flex-1 bg-black/75 justify-center items-center px-8">
          <View className="bg-white w-full rounded-[36px] p-8 items-center">
            <View
              className={`p-5 rounded-full mb-5 ${
                statusModal.type === 'success'
                  ? 'bg-green-50'
                  : statusModal.type === 'error'
                  ? 'bg-rose-50'
                  : 'bg-orange-50'
              }`}
            >
              {statusModal.type === 'success' ? (
                <CheckCircle2 color="#22C55E" size={46} />
              ) : (
                <AlertCircle
                  color={statusModal.type === 'error' ? '#EF4444' : '#FF5722'}
                  size={46}
                />
              )}
            </View>
            <Text className="text-gray-900 text-2xl font-black text-center">
              {statusModal.title}
            </Text>
            <Text className="text-gray-500 text-center mt-3 leading-6 font-medium mb-7">
              {statusModal.message}
            </Text>
            <TouchableOpacity activeOpacity={0.85}
              onPress={() => {
                const done = statusModal.activated;
                setStatusModal((prev) => ({ ...prev, visible: false }));
                if (done) navigation.goBack();
              }}
              className="bg-[#FF5722] w-full py-4 rounded-[22px] items-center"
            >
              <Text className="text-white font-black uppercase tracking-widest text-xs">
                {statusModal.activated ? 'Explore Elite Dashboard' : 'Continue'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <SafeAreaView className="flex-1" edges={['top']}>
        <View className="px-6 py-2 flex-row items-center justify-between z-50">
          <TouchableOpacity activeOpacity={0.85} 
            onPress={() => navigation.goBack()}
            className="bg-white/10 p-3 rounded-2xl border border-white/10"
          >
            <ChevronLeft color="#FFF" size={22} />
          </TouchableOpacity>
          <TouchableOpacity activeOpacity={0.85}
            onPress={() => setShowPromoBox(!showPromoBox)}
            className="bg-white/10 px-4 py-2.5 rounded-2xl border border-white/10 flex-row items-center"
          >
            <Tag color="#FF5722" size={14} />
            <Text className="text-white font-black text-[10px] uppercase tracking-widest ml-2">
              Promo Code
            </Text>
          </TouchableOpacity>
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          className="flex-1"
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            className="flex-1 px-6"
          >
            <View className="items-center mt-2 mb-8">
              <View className="bg-white/5 p-7 rounded-[40px] border border-white/15">
                <Crown color="#FF5722" size={52} fill="#FF5722" />
              </View>
              <View className="mt-5 items-center px-4">
                <Text className="text-gray-400 font-black text-[10px] uppercase tracking-[5px] mb-2 text-center">
                  Elite Performance Tier
                </Text>
                <Text className="text-4xl font-black text-white tracking-tighter text-center">
                  GymGo Premium
                </Text>
              </View>
            </View>

            {showPromoBox && (
              <View className="bg-white/[0.07] border border-white/15 rounded-[28px] p-5 mb-8">
                <Text className="text-white font-black text-xs uppercase tracking-wider mb-3">
                  Redeem Elite Promo Code
                </Text>
                <View className="flex-row items-center space-x-2.5">
                  <TextInput
                    className="flex-1 bg-black/50 border border-white/15 rounded-2xl px-4 h-12 text-white font-black text-sm uppercase"
                    placeholder="ENTER PROMO CODE"
                    placeholderTextColor="#64748B"
                    autoCapitalize="characters"
                    autoCorrect={false}
                    value={promoCode}
                    onChangeText={setPromoCode}
                  />
                  <TouchableOpacity activeOpacity={0.85} 
                    onPress={handleRedeemPromo}
                    disabled={!promoCode.trim() || redeeming}
                    className={`px-5 h-12 rounded-2xl items-center justify-center ${
                      promoCode.trim() ? 'bg-[#FF5722]' : 'bg-white/10'
                    }`}
                  >
                    {redeeming ? (
                      <ActivityIndicator size="small" color="white" />
                    ) : (
                      <Text className="text-white font-black text-xs uppercase tracking-wider">
                        Redeem
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            )}

            <View className="space-y-3.5 mb-10">
              {features.map((feat, i) => (
                <View
                  key={i}
                  className="flex-row items-center bg-white/[0.04] p-4 rounded-[28px] border border-white/10"
                >
                  <View className={`${feat.bg} p-3.5 rounded-[20px] border border-white/10`}>
                    {feat.icon}
                  </View>
                  <View className="ml-4 flex-1">
                    <Text className="text-white font-black text-base tracking-tight mb-0.5">
                      {feat.title}
                    </Text>
                    <Text className="text-gray-400 font-bold text-[11px] uppercase tracking-wider">
                      {feat.desc}
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            <View className="space-y-4 mb-8">
              <TouchableOpacity activeOpacity={0.85}
                onPress={() => handleSelectPlan('annual')}
                className={`rounded-[34px] p-6 border ${
                  selectedPlan === 'annual'
                    ? 'bg-white/[0.12] border-[#FF5722]'
                    : 'bg-white/[0.04] border-white/10'
                } relative overflow-hidden`}
              >
                <View className="absolute top-0 right-0 bg-[#FF5722] px-5 py-1.5 rounded-bl-2xl">
                  <Text className="text-white font-black text-[9px] uppercase tracking-widest">
                    Save 40%
                  </Text>
                </View>

                <View className="flex-row items-center justify-between mt-1">
                  <View className="flex-1 pr-3">
                    <Text className="text-white font-black text-2xl tracking-tighter">
                      Annual Elite
                    </Text>
                    <Text className="text-[#FF5722] font-black text-[10px] uppercase tracking-wider mt-1" numberOfLines={1}>
                      {offerings?.annual || '$5.99/mo ($71.88/yr)'}
                    </Text>
                  </View>
                  <View className="items-end shrink-0">
                    <Text className="text-white font-black text-3xl">{annualPrimaryPrice}</Text>
                    <Text className="text-gray-400 font-bold text-[10px] uppercase tracking-widest">
                      {annualSubunitLabel}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>

              <TouchableOpacity activeOpacity={0.85} 
                onPress={() => handleSelectPlan('monthly')}
                className={`rounded-[34px] p-6 border ${
                  selectedPlan === 'monthly'
                    ? 'bg-white/[0.12] border-[#FF5722]'
                    : 'bg-white/[0.04] border-white/10'
                } flex-row items-center justify-between`}
              >
                <View className="flex-1 pr-3">
                  <Text className="text-white font-black text-xl tracking-tighter">
                    Monthly Access
                  </Text>
                  <Text className="text-gray-400 font-bold text-xs mt-1">
                    Flexible monthly billing
                  </Text>
                </View>
                <View className="items-end shrink-0">
                  <Text className="text-white font-black text-2xl">{monthlyPrimaryPrice}</Text>
                  <Text className="text-gray-400 font-bold text-[10px] uppercase tracking-widest">
                    per month
                  </Text>
                </View>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>

        <View
          className="px-6 pt-5 border-t border-white/10"
          style={{ paddingBottom: Math.max(insets.bottom + 12, 28) }}
        >
          <TouchableOpacity activeOpacity={0.85}
            className="bg-[#FF5722] py-5 rounded-[30px] items-center flex-row justify-center mb-5"
            onPress={handleStartMembership}
            disabled={purchasing}
          >
            {purchasing ? (
              <ActivityIndicator color="white" />
            ) : (
              <>
                <Text className="text-white text-base font-black mr-2 uppercase tracking-wider shrink" numberOfLines={1}>
                  Activate {selectedPlan === 'annual' ? 'Annual' : 'Monthly'} Elite
                </Text>
                <ArrowUpRight color="white" size={22} strokeWidth={3} />
              </>
            )}
          </TouchableOpacity>

          <Text className="text-white/45 text-[10px] font-medium text-center leading-4 mb-3 px-2">
            Subscriptions renew automatically unless cancelled at least 24 hours before the end of the current period. Manage or cancel anytime in Google Play Store settings.
          </Text>

          <View className="flex-row items-center justify-center space-x-8 opacity-60">
            <TouchableOpacity activeOpacity={0.85}  onPress={handleRestore} disabled={restoring} className="py-1">
              <Text className="text-white text-[10px] font-black uppercase tracking-widest">
                {restoring ? 'Restoring...' : 'Restore'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity activeOpacity={0.85} onPress={() => safeOpenUrl(TERMS_URL)} className="py-1">
              <Text className="text-white text-[10px] font-black uppercase tracking-widest">
                Terms
              </Text>
            </TouchableOpacity>
            <TouchableOpacity activeOpacity={0.85}  onPress={() => safeOpenUrl(PRIVACY_URL)} className="py-1">
              <Text className="text-white text-[10px] font-black uppercase tracking-widest">
                Privacy
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}
