import { createClient } from 'jsr:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const REVENUECAT_WEBHOOK_SECRET = Deno.env.get('REVENUECAT_WEBHOOK_SECRET') ?? '';

const ACTIVE_SUBSCRIPTION_EVENTS = new Set([
  'INITIAL_PURCHASE',
  'RENEWAL',
  'UNCANCELLATION',
  'PRODUCT_CHANGE',
  'TRANSFER',
]);

const EXPIRED_SUBSCRIPTION_EVENTS = new Set(['EXPIRATION', 'REFUND']);

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function resolveTargetUserUuid(event: Record<string, unknown> | undefined): string | null {
  const candidates: string[] = [];
  if (typeof event?.app_user_id === 'string') candidates.push(event.app_user_id.trim());
  if (typeof event?.original_app_user_id === 'string') {
    candidates.push(event.original_app_user_id.trim());
  }
  if (Array.isArray(event?.aliases)) {
    for (const alias of event.aliases) {
      if (typeof alias === 'string') candidates.push(alias.trim());
    }
  }
  return candidates.find((id) => UUID_REGEX.test(id)) ?? null;
}

function timingSafeEqualString(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const aBytes = enc.encode(a);
  const bBytes = enc.encode(b);
  if (aBytes.length !== bBytes.length) return false;
  let diff = 0;
  for (let i = 0; i < aBytes.length; i += 1) {
    diff |= aBytes[i] ^ bBytes[i];
  }
  return diff === 0;
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !REVENUECAT_WEBHOOK_SECRET) {
    return new Response(JSON.stringify({ error: 'Server webhook configuration incomplete' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const authHeader = req.headers.get('Authorization') ?? '';
  const expectedHeader = REVENUECAT_WEBHOOK_SECRET.startsWith('Bearer ')
    ? REVENUECAT_WEBHOOK_SECRET
    : `Bearer ${REVENUECAT_WEBHOOK_SECRET}`;

  if (!timingSafeEqualString(authHeader.trim(), expectedHeader.trim())) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await req.json();
    const event = body?.event;
    const eventType = String(event?.type ?? '').toUpperCase();
    const rawAppUserId = String(event?.app_user_id ?? '').trim();
    const productId = String(event?.product_id ?? '').trim();
    const price = Number(event?.price ?? 0) || 0;

    if (!rawAppUserId || !eventType) {
      return new Response(JSON.stringify({ received: true, skipped: 'missing_user_or_type' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const appUserId = resolveTargetUserUuid(event);
    if (!appUserId) {
      return new Response(JSON.stringify({ received: true, skipped: 'non_uuid_app_user_id' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Handle one-time course unlocks (product_id convention: gymgo_program_<uuid>)
    if (eventType === 'NON_RENEWING_PURCHASE' && productId.startsWith('gymgo_program_')) {
      const rawUuid = productId.replace(/^gymgo_program_/, '').replace(/_/g, '-');
      if (!UUID_REGEX.test(rawUuid)) {
        return new Response(JSON.stringify({ received: true, skipped: 'invalid_program_uuid' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      const { data: existingPurchase } = await supabaseAdmin
        .from('user_purchases')
        .select('id')
        .eq('user_id', appUserId)
        .eq('program_id', rawUuid)
        .maybeSingle();

      if (!existingPurchase) {
        await supabaseAdmin.from('user_purchases').insert({
          user_id: appUserId,
          program_id: rawUuid,
          price_paid: price,
        });
      }

      return new Response(JSON.stringify({ received: true, unlocked_program: rawUuid }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (ACTIVE_SUBSCRIPTION_EVENTS.has(eventType)) {
      await supabaseAdmin
        .from('profiles')
        .update({ is_premium: true, updated_at: new Date().toISOString() })
        .eq('id', appUserId);
    } else if (EXPIRED_SUBSCRIPTION_EVENTS.has(eventType)) {
      await supabaseAdmin
        .from('profiles')
        .update({ is_premium: false, updated_at: new Date().toISOString() })
        .eq('id', appUserId);
    }

    return new Response(JSON.stringify({ received: true, eventType }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Invalid payload' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }
});
