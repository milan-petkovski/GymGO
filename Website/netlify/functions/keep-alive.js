const RESPONSE_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

function readEnv(name) {
  if (typeof Netlify !== 'undefined' && Netlify?.env?.get) {
    const val = Netlify.env.get(name);
    if (val) return val.trim();
  }
  return String(process.env[name] || '').trim();
}

function isSafeSupabaseOrigin(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    return /^[a-z0-9-]+\.supabase\.co$/i.test(parsed.hostname);
  } catch {
    return false;
  }
}

function isSecretSupabaseKey(key) {
  if (!key) return false;
  if (key.startsWith('sb_secret_')) return true;
  const parts = key.split('.');
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
      return payload?.role === 'service_role';
    } catch {
      return false;
    }
  }
  return false;
}

export default async () => {
  const supabaseUrl =
    readEnv('SUPABASE_URL') || readEnv('EXPO_PUBLIC_SUPABASE_URL');
  const supabaseKey =
    readEnv('SUPABASE_ANON_KEY') || readEnv('EXPO_PUBLIC_SUPABASE_ANON_KEY');

  if (!supabaseUrl || !supabaseKey || !isSafeSupabaseOrigin(supabaseUrl)) {
    console.error('Keep-alive skipped: invalid or missing Supabase configuration');
    return new Response(JSON.stringify({ ok: false }), {
      status: 500,
      headers: RESPONSE_HEADERS,
    });
  }

  if (isSecretSupabaseKey(supabaseKey)) {
    console.error('Keep-alive blocked: secret/service_role key is not permitted for health checks');
    return new Response(JSON.stringify({ ok: false }), {
      status: 500,
      headers: RESPONSE_HEADERS,
    });
  }

  try {
    const baseOrigin = new URL(supabaseUrl).origin;
    const endpoint = `${baseOrigin}/rest/v1/faqs?select=id&limit=1`;
    const res = await fetch(endpoint, {
      method: 'GET',
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
      },
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      throw new Error(`HTTP_${res.status}`);
    }

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: RESPONSE_HEADERS,
    });
  } catch (err) {
    console.error('Supabase keep-alive check failed:', err?.name || 'Error', err?.message || '');
    return new Response(JSON.stringify({ ok: false }), {
      status: 500,
      headers: RESPONSE_HEADERS,
    });
  }
};

export const config = {
  schedule: '0 9 * * 1,4',
};
