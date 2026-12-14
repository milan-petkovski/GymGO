import { createClient } from 'jsr:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const REVENUECAT_WEBHOOK_SECRET = Deno.env.get('REVENUECAT_WEBHOOK_SECRET') ?? '';
const ALLOW_SANDBOX_WEBHOOKS = (Deno.env.get('ALLOW_SANDBOX_WEBHOOKS') ?? '').trim().toLowerCase() === 'true';

const MAX_BODY_BYTES = 65_536;
const PREMIUM_ENTITLEMENT_IDS = new Set(['premium', 'pro', 'gymgo_premium', 'gymgo_pro', 'elite']);
const PREMIUM_PRODUCT_PREFIX = 'gymgo_premium';

const ACTIVE_SUBSCRIPTION_EVENTS = new Set([
  'INITIAL_PURCHASE',
  'RENEWAL',
  'UNCANCELLATION',
  'PRODUCT_CHANGE',
  'TRANSFER',
]);

const EXPIRED_SUBSCRIPTION_EVENTS = new Set(['EXPIRATION', 'REFUND']);

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

function jsonResponse(payload: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(payload), { status, headers: JSON_HEADERS });
}

/**
 * Constant-time secret verification over fixed-length SHA-256 digests so
 * secret length cannot leak via early-return timing side channels.
 */
async function timingSafeVerifySecret(provided: string, expected: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const [providedHash, expectedHash] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(provided)),
    crypto.subtle.digest('SHA-256', encoder.encode(expected)),
  ]);
  const a = new Uint8Array(providedHash);
  const b = new Uint8Array(expectedHash);
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

function resolveTargetUserUuid(
  event: Record<string, unknown>,
  eventType: string
): string | null {
  const candidates: string[] = [];

  // RevenueCat TRANSFER events carry destination user IDs in transferred_to
  if (eventType === 'TRANSFER' && Array.isArray(event.transferred_to)) {
    for (const target of event.transferred_to) {
      if (typeof target === 'string') candidates.push(target.trim());
    }
  }

  if (typeof event.app_user_id === 'string') {
    candidates.push(event.app_user_id.trim());
  }
  if (typeof event.original_app_user_id === 'string') {
    candidates.push(event.original_app_user_id.trim());
  }
  if (Array.isArray(event.aliases)) {
    for (const alias of event.aliases) {
      if (typeof alias === 'string') candidates.push(alias.trim());
    }
  }

  return candidates.find((id) => UUID_REGEX.test(id)) ?? null;
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !REVENUECAT_WEBHOOK_SECRET) {
    return jsonResponse({ error: 'Service unavailable' }, 500);
  }

  const authHeader = (req.headers.get('Authorization') ?? '').trim();
  const cleanSecret = REVENUECAT_WEBHOOK_SECRET.trim();
  const expectedHeader = cleanSecret.startsWith('Bearer ')
    ? cleanSecret
    : `Bearer ${cleanSecret}`;

  if (!authHeader || !(await timingSafeVerifySecret(authHeader, expectedHeader))) {
    return jsonResponse({ error: 'Unauthorized' }, 401);
  }

  const contentType = (req.headers.get('Content-Type') ?? '').toLowerCase();
  if (!contentType.includes('application/json')) {
    return jsonResponse({ error: 'Unsupported media type' }, 415);
  }

  const contentLengthHeader = req.headers.get('Content-Length');
  if (contentLengthHeader) {
    const contentLength = Number(contentLengthHeader);
    if (!Number.isFinite(contentLength) || contentLength > MAX_BODY_BYTES) {
      return jsonResponse({ error: 'Payload too large' }, 413);
    }
  }

  let body: Record<string, unknown>;
  try {
    const rawBody = await req.text();
    if (rawBody.length === 0 || rawBody.length > MAX_BODY_BYTES) {
      return jsonResponse({ error: 'Invalid payload size' }, 400);
    }
    const parsed = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return jsonResponse({ error: 'Invalid JSON payload' }, 400);
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: 'Malformed JSON payload' }, 400);
  }

  try {
    const rawEvent = body.event;
    if (!rawEvent || typeof rawEvent !== 'object' || Array.isArray(rawEvent)) {
      return jsonResponse({ error: 'Missing event payload' }, 400);
    }

    const event = rawEvent as Record<string, unknown>;
    const eventType = typeof event.type === 'string' ? event.type.trim().toUpperCase() : '';
    const eventId = typeof event.id === 'string' ? event.id.trim().slice(0, 128) : '';

    if (!eventType) {
      return jsonResponse({ error: 'Missing event type' }, 400);
    }

    if (eventType === 'TEST') {
      return jsonResponse({ received: true, eventType: 'TEST' }, 200);
    }

    if (!eventId) {
      return jsonResponse({ error: 'Missing event id' }, 400);
    }

    const environment =
      typeof event.environment === 'string' ? event.environment.trim().toUpperCase() : 'PRODUCTION';
    if (environment === 'SANDBOX' && !ALLOW_SANDBOX_WEBHOOKS) {
      return jsonResponse({ received: true, skipped: 'sandbox_ignored' }, 200);
    }

    const appUserId = resolveTargetUserUuid(event, eventType);
    if (!appUserId) {
      return jsonResponse({ received: true, skipped: 'non_uuid_app_user_id' }, 200);
    }

    const productId = typeof event.product_id === 'string' ? event.product_id.trim() : '';
    const rawPrice = Number(event.price ?? 0);
    const price = Number.isFinite(rawPrice) && rawPrice >= 0 && rawPrice <= 100_000 ? rawPrice : 0;

    const rawEventTs = Number(event.event_timestamp_ms);
    const eventTimestampMs =
      Number.isFinite(rawEventTs) && rawEventTs > 0 ? Math.trunc(rawEventTs) : Date.now();
    const eventTimestampIso = new Date(eventTimestampMs).toISOString();

    const rawExpirationMs = Number(event.expiration_at_ms);
    const isAlreadyExpired =
      Number.isFinite(rawExpirationMs) &&
      rawExpirationMs > 0 &&
      rawExpirationMs < Date.now() - 60_000;

    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Idempotency check: skip duplicate webhook deliveries safely
    const { data: existingEvent, error: eventLookupErr } = await supabaseAdmin
      .from('webhook_events')
      .select('event_id')
      .eq('event_id', eventId)
      .maybeSingle();

    if (eventLookupErr && eventLookupErr.code !== '42P01') {
      console.error('Webhook idempotency lookup failed');
      return jsonResponse({ error: 'Internal processing error' }, 500);
    }

    if (existingEvent) {
      return jsonResponse({ received: true, duplicate: true }, 200);
    }

    // Handle one-time course unlocks & refunds (product_id convention: gymgo_program_<uuid>)
    if (eventType === 'NON_RENEWING_PURCHASE' && productId.startsWith('gymgo_program_')) {
      const rawUuid = productId.replace(/^gymgo_program_/, '').replace(/_/g, '-');
      if (!UUID_REGEX.test(rawUuid)) {
        return jsonResponse({ received: true, skipped: 'invalid_program_uuid' }, 200);
      }

      const { error: purchaseErr } = await supabaseAdmin
        .from('user_purchases')
        .upsert(
          {
            user_id: appUserId,
            program_id: rawUuid,
            price_paid: price,
          },
          { onConflict: 'user_id,program_id', ignoreDuplicates: true }
        );

      if (purchaseErr) {
        console.error('Webhook program purchase upsert failed');
        return jsonResponse({ error: 'Internal processing error' }, 500);
      }
    } else if (eventType === 'REFUND' && productId.startsWith('gymgo_program_')) {
      const rawUuid = productId.replace(/^gymgo_program_/, '').replace(/_/g, '-');
      if (!UUID_REGEX.test(rawUuid)) {
        return jsonResponse({ received: true, skipped: 'invalid_program_uuid' }, 200);
      }

      const { error: refundErr } = await supabaseAdmin
        .from('user_purchases')
        .delete()
        .eq('user_id', appUserId)
        .eq('program_id', rawUuid);

      if (refundErr) {
        console.error('Webhook program refund delete failed');
        return jsonResponse({ error: 'Internal processing error' }, 500);
      }
    } else if (ACTIVE_SUBSCRIPTION_EVENTS.has(eventType) || EXPIRED_SUBSCRIPTION_EVENTS.has(eventType)) {
      const entitlementIds = Array.isArray(event.entitlement_ids)
        ? event.entitlement_ids.map((id) => String(id || '').trim().toLowerCase())
        : [];
      const isPremiumProduct =
        productId.toLowerCase().startsWith(PREMIUM_PRODUCT_PREFIX) ||
        entitlementIds.some((id) => PREMIUM_ENTITLEMENT_IDS.has(id)) ||
        (eventType === 'TRANSFER' && entitlementIds.length === 0 && !productId);

      if (!isPremiumProduct) {
        return jsonResponse({ received: true, skipped: 'non_premium_product' }, 200);
      }

      const { data: currentProfile, error: profileReadErr } = await supabaseAdmin
        .from('profiles')
        .select('id, subscription_updated_at')
        .eq('id', appUserId)
        .maybeSingle();

      if (profileReadErr) {
        console.error('Webhook profile lookup failed');
        return jsonResponse({ error: 'Internal processing error' }, 500);
      }

      if (!currentProfile) {
        return jsonResponse({ received: true, skipped: 'profile_not_found' }, 200);
      }

      const prevUpdatedMs = currentProfile.subscription_updated_at
        ? Date.parse(String(currentProfile.subscription_updated_at))
        : 0;

      // Prevent stale out-of-order webhook events from overwriting newer subscription state
      if (Number.isFinite(prevUpdatedMs) && prevUpdatedMs > eventTimestampMs) {
        await supabaseAdmin
          .from('webhook_events')
          .insert({
            event_id: eventId,
            provider: 'revenuecat',
            event_type: eventType,
            app_user_id: appUserId,
            event_timestamp_ms: eventTimestampMs,
          })
          .then(() => {});
        return jsonResponse({ received: true, skipped: 'stale_event' }, 200);
      }

      let nextIsPremium = ACTIVE_SUBSCRIPTION_EVENTS.has(eventType) && !isAlreadyExpired;

      // Never wipe Premium on store EXPIRATION/REFUND if the user holds a valid redeemed Premium promo code
      if (!nextIsPremium) {
        const todayIsoDate = new Date().toISOString().slice(0, 10);
        const { data: activePromoRows } = await supabaseAdmin
          .from('user_promo_codes')
          .select(
            'id, granted_premium, promo_codes!inner(is_active, discount_type, discount_value, valid_until)'
          )
          .eq('user_id', appUserId);

        const hasValidPromoPremium = Array.isArray(activePromoRows) && activePromoRows.some((row) => {
          const pc = Array.isArray(row.promo_codes) ? row.promo_codes[0] : row.promo_codes;
          if (!pc || pc.is_active === false) return false;
          if (String(pc.discount_type || '').toLowerCase() !== 'percentage') return false;
          if (Number(pc.discount_value || 0) < 100) return false;
          if (pc.valid_until && String(pc.valid_until) < todayIsoDate) return false;
          return row.granted_premium !== false;
        });

        if (hasValidPromoPremium) {
          nextIsPremium = true;
        }
      }

      const { error: profileUpdateErr } = await supabaseAdmin
        .from('profiles')
        .update({
          is_premium: nextIsPremium,
          subscription_updated_at: eventTimestampIso,
          updated_at: new Date().toISOString(),
        })
        .eq('id', appUserId);

      if (profileUpdateErr) {
        console.error('Webhook profile entitlement update failed');
        return jsonResponse({ error: 'Internal processing error' }, 500);
      }

      // On TRANSFER, revoke Premium from source user(s) unless they hold an active 100% promo unlock
      if (eventType === 'TRANSFER' && Array.isArray(event.transferred_from)) {
        const sourceUuids = event.transferred_from
          .filter((id): id is string => typeof id === 'string')
          .map((id) => id.trim())
          .filter((id) => UUID_REGEX.test(id) && id !== appUserId);

        const todayIsoDate = new Date().toISOString().slice(0, 10);
        for (const sourceId of sourceUuids) {
          const { data: srcPromos } = await supabaseAdmin
            .from('user_promo_codes')
            .select('id, granted_premium, promo_codes!inner(is_active, discount_type, discount_value, valid_until)')
            .eq('user_id', sourceId);
          const hasPromo = Array.isArray(srcPromos) && srcPromos.some((row) => {
            const pc = Array.isArray(row.promo_codes) ? row.promo_codes[0] : row.promo_codes;
            if (!pc || pc.is_active === false) return false;
            if (String(pc.discount_type || '').toLowerCase() !== 'percentage') return false;
            if (Number(pc.discount_value || 0) < 100) return false;
            if (pc.valid_until && String(pc.valid_until) < todayIsoDate) return false;
            return row.granted_premium !== false;
          });
          if (!hasPromo) {
            await supabaseAdmin
              .from('profiles')
              .update({
                is_premium: false,
                subscription_updated_at: eventTimestampIso,
                updated_at: new Date().toISOString(),
              })
              .eq('id', sourceId);
          }
        }
      }
    }

    // Record processed event ID after successful DB state mutation
    const { error: logErr } = await supabaseAdmin.from('webhook_events').insert({
      event_id: eventId,
      provider: 'revenuecat',
      event_type: eventType,
      app_user_id: appUserId,
      event_timestamp_ms: eventTimestampMs,
    });

    // 23505 = concurrent duplicate delivery; safe to acknowledge 200
    if (logErr && logErr.code !== '23505' && logErr.code !== '42P01') {
      console.error('Webhook event log insert failed');
      return jsonResponse({ error: 'Internal processing error' }, 500);
    }

    return jsonResponse({ received: true, eventType }, 200);
  } catch {
    console.error('Unhandled webhook processing error');
    return jsonResponse({ error: 'Internal processing error' }, 500);
  }
});
