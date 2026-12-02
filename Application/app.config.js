function assertSafePublicSupabaseKey(key) {
  const clean = String(key || '').trim();
  if (!clean) return '';
  if (clean.startsWith('sb_secret_')) {
    throw new Error(
      'SECURITY ERROR: Refusing to embed a secret Supabase key (sb_secret_*) into the mobile client bundle.'
    );
  }
  const parts = clean.split('.');
  if (parts.length === 3) {
    try {
      const payloadJson = Buffer.from(parts[1], 'base64url').toString('utf8');
      const payload = JSON.parse(payloadJson);
      if (payload && payload.role === 'service_role') {
        throw new Error(
          'SECURITY ERROR: Refusing to embed a Supabase service_role JWT into the mobile client bundle.'
        );
      }
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('SECURITY ERROR:')) {
        throw err;
      }
    }
  }
  return clean;
}

module.exports = ({ config }) => {
  const supabaseAnonKey = assertSafePublicSupabaseKey(
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || ''
  );

  return {
    ...config,
    extra: {
      ...(config.extra || {}),
      supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL || '',
      supabaseAnonKey,
      revenueCatAndroidKey: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY || '',
      revenueCatIosKey: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY || '',
      ga4MeasurementId: process.env.EXPO_PUBLIC_GA4_MEASUREMENT_ID || 'G-V7BCVH74J4',
      ga4ApiSecret: process.env.EXPO_PUBLIC_GA4_API_SECRET || '',
    },
  };
};
