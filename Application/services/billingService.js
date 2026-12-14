import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { supabase, getAuthenticatedUser } from '../supabaseClient';

export const FALLBACK_DISPLAY_PRICING = {
  annual: '$5.99/mo ($71.88/yr)',
  monthly: '$9.99/mo',
};

const PREMIUM_ENTITLEMENT_IDS = [
  'premium',
  'pro',
  'gymgo_premium',
  'elite',
  'gymgo_elite',
];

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
  } catch {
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

/**
 * Strictly checks explicit subscription entitlement identifiers so one-time
 * course entitlements never grant full-app Premium access.
 */
function hasActivePremiumEntitlement(customerInfo) {
  const active = customerInfo?.entitlements?.active;
  if (!active || typeof active !== 'object') return false;
  return PREMIUM_ENTITLEMENT_IDS.some((id) => {
    const ent = active[id];
    if (!ent) return false;
    return typeof ent === 'object' ? ent.isActive !== false : Boolean(ent);
  });
}

function hasPurchasedCourseInCustomerInfo(customerInfo, programId, candidateProductId) {
  if (!customerInfo || typeof customerInfo !== 'object') return false;
  const normalizedSlug = `gymgo_program_${String(programId || '').replace(/[^a-zA-Z0-9_]/g, '_')}`;
  const expectedIds = new Set(
    [candidateProductId, normalizedSlug].filter(Boolean).map((v) => String(v).trim())
  );

  const purchasedIds = Array.isArray(customerInfo.allPurchasedProductIdentifiers)
    ? customerInfo.allPurchasedProductIdentifiers
    : [];
  if (purchasedIds.some((pid) => expectedIds.has(String(pid || '').trim()))) {
    return true;
  }

  const nonSubTx = Array.isArray(customerInfo.nonSubscriptionTransactions)
    ? customerInfo.nonSubscriptionTransactions
    : [];
  return nonSubTx.some((tx) =>
    expectedIds.has(String(tx?.productIdentifier || tx?.productId || '').trim())
  );
}

async function waitForServerEntitlementSync({ userId, programId = null, maxAttempts = 4 }) {
  if (!userId) return false;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      if (programId) {
        const { data } = await supabase
          .from('user_purchases')
          .select('id')
          .eq('user_id', userId)
          .eq('program_id', programId)
          .maybeSingle();
        if (data?.id) return true;
      } else {
        const { data } = await supabase
          .from('profiles')
          .select('is_premium')
          .eq('id', userId)
          .maybeSingle();
        if (data?.is_premium === true) return true;
      }
    } catch {
      // Retry until webhook finishes
    }
    if (attempt < maxAttempts - 1) {
      await new Promise((resolve) => setTimeout(resolve, 900));
    }
  }
  return false;
}

/**
 * Resets cached RevenueCat user identity on logout or account deletion to prevent
 * subscription leakage across accounts on shared devices.
 */
export async function resetBillingSession() {
  const Purchases = loadPurchasesSDK();
  const hadUser = Boolean(configuredUserId);
  configuredUserId = null;

  if (!Purchases || !isConfigured) {
    return;
  }

  try {
    if (hadUser && typeof Purchases.logOut === 'function') {
      await Purchases.logOut();
    }
  } catch {
    // Safe ignore if RevenueCat user is already anonymous
  }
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
    const cleanUserId = userId ? String(userId).trim() : null;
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

    let annualPrice = FALLBACK_DISPLAY_PRICING.annual;
    if (annualPackage?.product?.priceString) {
      const perMonthStr = annualPackage.product.pricePerMonthString;
      if (perMonthStr) {
        annualPrice = `${perMonthStr}/mo (${annualPackage.product.priceString}/yr)`;
      } else if (
        typeof annualPackage.product.price === 'number' &&
        Number.isFinite(annualPackage.product.price) &&
        annualPackage.product.price > 0
      ) {
        const monthlyApprox = (annualPackage.product.price / 12).toFixed(2);
        const currencyPrefix = String(annualPackage.product.priceString).replace(/[0-9.,\s]+/g, '') || '$';
        annualPrice = `${currencyPrefix}${monthlyApprox}/mo (${annualPackage.product.priceString}/yr)`;
      } else {
        annualPrice = `${annualPackage.product.priceString}/yr`;
      }
    }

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
  } catch {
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
 * Entitlement persistence is handled strictly server-side via RevenueCat webhook.
 */
export async function purchasePremiumPlan(planType = 'annual', userId = null) {
  const resolvedUserId =
    userId || (await getAuthenticatedUser().then((u) => u?.id || null));

  if (!resolvedUserId) {
    return {
      success: false,
      message: 'Please sign in before starting a subscription.',
    };
  }

  await initBilling(resolvedUserId);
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
          ? offerings.monthlyPackage ||
            offerings.packages.find((p) =>
              String(p?.product?.identifier || '').includes('gymgo_premium_monthly')
            ) ||
            null
          : offerings.annualPackage ||
            offerings.packages.find((p) =>
              String(p?.product?.identifier || '').includes('gymgo_premium_annual')
            ) ||
            null;

    if (!targetPackage) {
      return {
        success: false,
        storeUnavailable: true,
        message: 'Subscription products are not currently available from the store.',
      };
    }

    const purchaseResult = await Purchases.purchasePackage(targetPackage);
    const customerInfo = purchaseResult?.customerInfo;
    const storeEntitled = hasActivePremiumEntitlement(customerInfo);

    const serverSynced = storeEntitled
      ? await waitForServerEntitlementSync({ userId: resolvedUserId })
      : false;

    const isPremium = serverSynced || storeEntitled;

    return {
      success: isPremium,
      isPremium,
      serverSynced,
      customerInfo,
      message: isPremium
        ? 'GymGO Premium unlocked successfully.'
        : 'Purchase completed, awaiting server entitlement confirmation.',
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
 * Server entitlement recording is performed strictly by the RevenueCat webhook.
 */
export async function purchaseCourseProgram(program, userId = null) {
  const programId = typeof program === 'object' ? program?.id : program;
  if (!programId) {
    return {
      success: false,
      message: 'Invalid training program selected.',
    };
  }

  const resolvedUserId =
    userId || (await getAuthenticatedUser().then((u) => u?.id || null));

  if (!resolvedUserId) {
    return {
      success: false,
      message: 'Please sign in before purchasing a course.',
    };
  }

  await initBilling(resolvedUserId);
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
      const nonSubCategory = Purchases.PRODUCT_CATEGORY?.NON_SUBSCRIPTION || 'NON_SUBSCRIPTION';
      const products = await Purchases.getProducts([candidateProductId], nonSubCategory);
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

    const inappType = Purchases.PURCHASE_TYPE?.INAPP || 'inapp';
    const purchaseResult =
      typeof Purchases.purchaseStoreProduct === 'function'
        ? await Purchases.purchaseStoreProduct(storeProduct)
        : await Purchases.purchaseProduct(
            storeProduct.identifier || candidateProductId,
            null,
            inappType
          );

    const customerInfo = purchaseResult?.customerInfo || null;
    const verifiedStoreUnlock =
      hasPurchasedCourseInCustomerInfo(customerInfo, programId, candidateProductId) ||
      Boolean(purchaseResult?.productIdentifier);

    const serverSynced = verifiedStoreUnlock
      ? await waitForServerEntitlementSync({ userId: resolvedUserId, programId })
      : false;

    return {
      success: serverSynced || verifiedStoreUnlock,
      unlocked: serverSynced || verifiedStoreUnlock ? programId : null,
      serverSynced,
      customerInfo,
      message:
        serverSynced || verifiedStoreUnlock
          ? 'Training program unlocked successfully.'
          : 'Purchase completed, awaiting server confirmation.',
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
 * Restores store purchases via RevenueCat and reads authoritative server entitlements.
 */
export async function restoreUserPurchases(userId = null) {
  const resolvedUserId =
    userId || (await getAuthenticatedUser().then((u) => u?.id || null));

  await initBilling(resolvedUserId);
  const Purchases = loadPurchasesSDK();

  let rcPremium = false;
  let customerInfo = null;

  if (Purchases && isConfigured && typeof Purchases.restorePurchases === 'function') {
    try {
      customerInfo = await Purchases.restorePurchases();
      rcPremium = hasActivePremiumEntitlement(customerInfo);
    } catch {
      rcPremium = false;
    }
  }

  let dbPremium = false;
  let unlockedProgramIds = [];

  if (resolvedUserId) {
    if (rcPremium) {
      await waitForServerEntitlementSync({ userId: resolvedUserId, maxAttempts: 2 });
    }

    try {
      const { data: profileRow } = await supabase
        .from('profiles')
        .select('is_premium')
        .eq('id', resolvedUserId)
        .maybeSingle();
      if (profileRow?.is_premium) {
        dbPremium = true;
      }
    } catch {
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
    } catch {
      // Optional table depending on backend schema
    }
  }

  const isPremium = dbPremium || rcPremium;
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
  if (cleanCode.length < 3 || cleanCode.length > 64) {
    return {
      success: false,
      unlocked: null,
      message: 'Please enter a valid promo code.',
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
      const ok = Boolean(data.success ?? data.ok ?? data.valid ?? false);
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
  } catch {
    return {
      success: false,
      unlocked: null,
      message: 'Network error while redeeming promo code.',
    };
  }
}
