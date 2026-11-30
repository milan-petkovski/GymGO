import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { supabase, getAuthenticatedUser } from '../supabaseClient';

export const FALLBACK_DISPLAY_PRICING = {
  annual: '$5.99/mo ($71.88/yr)',
  monthly: '$9.99/mo',
};

let PurchasesModule = null;
let isConfigured = false;
let configuredUserId = null;

function getExtraConfig() {
  return (
    Constants?.expoConfig?.extra ||
    Constants?.manifest2?.extra?.expoClient?.extra ||
    {}
  );
}

function isRunningInExpoGo() {
  return (
    Constants?.appOwnership === 'expo' ||
    Constants?.executionEnvironment === 'storeClient'
  );
}

function loadPurchasesSDK() {
  if (Platform.OS === 'web' || isRunningInExpoGo()) {
    return null;
  }
  if (PurchasesModule) {
    return PurchasesModule;
  }
  try {
    // Guarded dynamic require so Expo Go or environments without native module never crash
    // eslint-disable-next-line global-require
    const mod = require('react-native-purchases');
    const sdk = mod?.default || mod;
    if (sdk && typeof sdk.configure === 'function') {
      PurchasesModule = sdk;
      return PurchasesModule;
    }
    return null;
  } catch (err) {
    return null;
  }
}

function resolveRevenueCatApiKey() {
  const extra = getExtraConfig();
  if (Platform.OS === 'android') {
    return (
      process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY ||
      extra.revenueCatAndroidKey ||
      ''
    ).trim();
  }
  if (Platform.OS === 'ios') {
    return (
      process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ||
      extra.revenueCatIosKey ||
      ''
    ).trim();
  }
  return '';
}

function hasActivePremiumEntitlement(customerInfo) {
  const active = customerInfo?.entitlements?.active;
  if (!active || typeof active !== 'object') return false;
  if (active.premium || active.pro || active.gymgo_premium) return true;
  return Object.keys(active).length > 0;
}

/**
 * Initializes RevenueCat SDK when native store module and API key are present.
 * Safe no-op fallback in Expo Go, Web, or unconfigured local dev builds.
 */
export async function initBilling(userId = null) {
  const apiKey = resolveRevenueCatApiKey();
  const Purchases = loadPurchasesSDK();

  if (!Purchases || !apiKey) {
    return {
      initialized: false,
      mode: 'fallback',
      reason: !apiKey ? 'missing_api_key' : 'native_module_unavailable',
    };
  }

  try {
    const cleanUserId = userId ? String(userId) : null;
    if (!isConfigured) {
      Purchases.configure(
        cleanUserId ? { apiKey, appUserID: cleanUserId } : { apiKey }
      );
      isConfigured = true;
      configuredUserId = cleanUserId;
    } else if (cleanUserId && configuredUserId !== cleanUserId && typeof Purchases.logIn === 'function') {
      await Purchases.logIn(cleanUserId);
      configuredUserId = cleanUserId;
    }

    const customerInfo =
      typeof Purchases.getCustomerInfo === 'function'
        ? await Purchases.getCustomerInfo()
        : null;

    return {
      initialized: true,
      mode: 'revenuecat',
      isPremium: hasActivePremiumEntitlement(customerInfo),
      customerInfo,
    };
  } catch (err) {
    return {
      initialized: false,
      mode: 'fallback',
      reason: err?.message || 'init_failed',
    };
  }
}

/**
 * Returns live RevenueCat offering packages alongside formatted pricing strings,
 * falling back cleanly to structured display pricing when store offerings are unavailable.
 */
export async function getSubscriptionOfferings() {
  const Purchases = loadPurchasesSDK();
  if (!isConfigured) {
    await initBilling();
  }

  if (!Purchases || !isConfigured || typeof Purchases.getOfferings !== 'function') {
    return {
      ...FALLBACK_DISPLAY_PRICING,
      annualPackage: null,
      monthlyPackage: null,
      packages: [],
      isLiveStore: false,
    };
  }

  try {
    const offerings = await Purchases.getOfferings();
    const current = offerings?.current;
    const availablePackages = current?.availablePackages || [];

    const annualPackage =
      current?.annual ||
      availablePackages.find((pkg) => {
        const id = String(pkg?.identifier || pkg?.packageType || '').toLowerCase();
        return id.includes('annual') || id.includes('year');
      }) ||
      null;

    const monthlyPackage =
      current?.monthly ||
      availablePackages.find((pkg) => {
        const id = String(pkg?.identifier || pkg?.packageType || '').toLowerCase();
        return id.includes('month');
      }) ||
      null;

    const annualPrice = annualPackage?.product?.priceString
      ? `${annualPackage.product.pricePerMonthString || annualPackage.product.priceString}/mo (${annualPackage.product.priceString}/yr)`
      : FALLBACK_DISPLAY_PRICING.annual;

    const monthlyPrice = monthlyPackage?.product?.priceString
      ? `${monthlyPackage.product.priceString}/mo`
      : FALLBACK_DISPLAY_PRICING.monthly;

    return {
      annual: annualPrice,
      monthly: monthlyPrice,
      annualPackage,
      monthlyPackage,
      packages: availablePackages,
      isLiveStore: availablePackages.length > 0,
    };
  } catch (err) {
    return {
      ...FALLBACK_DISPLAY_PRICING,
      annualPackage: null,
      monthlyPackage: null,
      packages: [],
      isLiveStore: false,
    };
  }
}

/**
 * Initiates native subscription purchase for 'annual' or 'monthly' plan.
 */
export async function purchasePremiumPlan(planType = 'annual', userId = null) {
  await initBilling(userId);
  const Purchases = loadPurchasesSDK();

  if (!Purchases || !isConfigured) {
    return {
      success: false,
      storeUnavailable: true,
      message:
        'In-app store subscriptions require a Google Play or App Store build. Have a promo code? Redeem it below to unlock Premium immediately.',
    };
  }

  try {
    const offerings = await getSubscriptionOfferings();
    const normalizedPlan = String(planType || 'annual').toLowerCase();
    const targetPackage =
      typeof planType === 'object' && planType?.product
        ? planType
        : normalizedPlan.includes('month')
          ? offerings.monthlyPackage
          : offerings.annualPackage || offerings.packages[0] || null;

    if (!targetPackage) {
      return {
        success: false,
        storeUnavailable: true,
        message: 'Subscription products are not currently available from the store.',
      };
    }

    const purchaseResult = await Purchases.purchasePackage(targetPackage);
    const customerInfo = purchaseResult?.customerInfo;
    const isPremium = hasActivePremiumEntitlement(customerInfo);

    if (isPremium && userId) {
      try {
        await supabase
          .from('profiles')
          .update({ is_premium: true })
          .eq('id', userId);
      } catch (_) {
        // Server webhook or RLS handles authoritative sync
      }
    }

    return {
      success: isPremium,
      isPremium,
      customerInfo,
      message: isPremium
        ? 'GymGO Premium unlocked successfully.'
        : 'Purchase completed, awaiting entitlement activation.',
    };
  } catch (err) {
    if (err?.userCancelled) {
      return {
        success: false,
        cancelled: true,
        message: 'Purchase was cancelled.',
      };
    }
    return {
      success: false,
      message: err?.message || 'Unable to complete subscription purchase.',
    };
  }
}

/**
 * Purchases an individual training course/program via RevenueCat non-renewing / one-time product.
 */
export async function purchaseCourseProgram(program, userId = null) {
  const programId = typeof program === 'object' ? program?.id : program;
  if (!programId) {
    return {
      success: false,
      message: 'Invalid training program selected.',
    };
  }

  await initBilling(userId);
  const Purchases = loadPurchasesSDK();

  if (!Purchases || !isConfigured) {
    return {
      success: false,
      storeUnavailable: true,
      message:
        'Store purchases require a Google Play or App Store build. Enter a promo code to unlock this course directly.',
    };
  }

  try {
    const candidateProductId =
      (typeof program === 'object' &&
        (program.store_product_id || program.product_id || program.sku)) ||
      `gymgo_program_${String(programId).replace(/[^a-zA-Z0-9_]/g, '_')}`;

    let storeProduct = null;
    if (typeof Purchases.getProducts === 'function') {
      const products = await Purchases.getProducts([candidateProductId]);
      storeProduct = Array.isArray(products) && products.length > 0 ? products[0] : null;
    }

    if (!storeProduct) {
      return {
        success: false,
        storeUnavailable: true,
        message:
          'This course product is not yet published in the store. Use a promo code or unlock all courses with GymGO Premium.',
      };
    }

    const purchaseResult =
      typeof Purchases.purchaseStoreProduct === 'function'
        ? await Purchases.purchaseStoreProduct(storeProduct)
        : await Purchases.purchaseProduct(storeProduct.identifier || candidateProductId);

    if (userId) {
      try {
        await supabase.from('user_purchases').insert({
          user_id: userId,
          program_id: programId,
          price_paid: Number(program?.price) || 0,
        });
      } catch (_) {
        // Already unlocked or server-side handled
      }
    }

    return {
      success: true,
      unlocked: programId,
      customerInfo: purchaseResult?.customerInfo || null,
      message: 'Training program unlocked successfully.',
    };
  } catch (err) {
    if (err?.userCancelled) {
      return {
        success: false,
        cancelled: true,
        message: 'Purchase was cancelled.',
      };
    }
    return {
      success: false,
      message: err?.message || 'Unable to purchase training program.',
    };
  }
}

/**
 * Restores store purchases via RevenueCat and syncs server-side premium/course entitlements.
 */
export async function restoreUserPurchases(userId = null) {
  await initBilling(userId);
  const Purchases = loadPurchasesSDK();

  let rcPremium = false;
  let customerInfo = null;

  if (Purchases && isConfigured && typeof Purchases.restorePurchases === 'function') {
    try {
      customerInfo = await Purchases.restorePurchases();
      rcPremium = hasActivePremiumEntitlement(customerInfo);
    } catch (_) {
      rcPremium = false;
    }
  }

  let dbPremium = false;
  let unlockedProgramIds = [];

  const resolvedUserId =
    userId || (await getAuthenticatedUser().then((u) => u?.id || null));

  if (resolvedUserId) {
    try {
      const { data: profileRow } = await supabase
        .from('profiles')
        .select('is_premium')
        .eq('id', resolvedUserId)
        .maybeSingle();
      if (profileRow?.is_premium) {
        dbPremium = true;
      } else if (rcPremium) {
        await supabase
          .from('profiles')
          .update({ is_premium: true })
          .eq('id', resolvedUserId);
      }
    } catch (_) {
      // Ignore profile query errors if offline
    }

    try {
      const { data: unlocks } = await supabase
        .from('user_purchases')
        .select('program_id')
        .eq('user_id', resolvedUserId);
      if (Array.isArray(unlocks)) {
        unlockedProgramIds = unlocks.map((u) => u.program_id).filter(Boolean);
      }
    } catch (_) {
      // Optional table depending on backend schema
    }
  }

  const isPremium = rcPremium || dbPremium;
  const anyRestored = isPremium || unlockedProgramIds.length > 0;

  return {
    success: anyRestored,
    isPremium,
    unlockedProgramIds,
    customerInfo,
    message: anyRestored
      ? 'Your purchases and entitlements have been restored.'
      : 'No active subscriptions or previous purchases were found for this account.',
  };
}

/**
 * Redeems a promo code via Supabase RPC `redeem_promo_code` to unlock Premium or a specific course.
 */
export async function redeemPromoCode(code, targetProgramId = null) {
  const cleanCode = String(code || '').trim();
  if (!cleanCode) {
    return {
      success: false,
      unlocked: null,
      message: 'Please enter a promo code.',
    };
  }

  try {
    const { data, error } = await supabase.rpc('redeem_promo_code', {
      code_input: cleanCode,
      target_program_id: targetProgramId || null,
    });

    if (error) {
      return {
        success: false,
        unlocked: null,
        message: error.message || 'Invalid or expired promo code.',
      };
    }

    if (data && typeof data === 'object') {
      const ok = Boolean(data.success ?? data.ok ?? data.valid ?? true);
      const unlocked =
        data.unlocked ??
        data.reward_type ??
        data.type ??
        (ok ? (targetProgramId ? 'program' : 'premium') : null);
      const message =
        data.message ||
        data.error ||
        (ok ? 'Promo code redeemed successfully.' : 'Promo code could not be applied.');

      return {
        success: ok,
        unlocked: ok ? unlocked : null,
        message,
        data,
      };
    }

    return {
      success: Boolean(data),
      unlocked: data ? (targetProgramId ? 'program' : 'premium') : null,
      message: data ? 'Promo code redeemed successfully.' : 'Invalid promo code.',
    };
  } catch (err) {
    return {
      success: false,
      unlocked: null,
      message: err?.message || 'Network error while redeeming promo code.',
    };
  }
}
