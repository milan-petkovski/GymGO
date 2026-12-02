import { supabase } from '../supabaseClient';

/**
 * Fetches minimal, non-PII public profile cards (trainer names/avatars, reviewer initials)
 * through the hardened `get_public_profile_cards` SECURITY DEFINER RPC.
 */
export async function fetchPublicProfileCards(userIds = []) {
  const uniqueIds = Array.from(
    new Set(
      (Array.isArray(userIds) ? userIds : [])
        .map((id) => (typeof id === 'string' ? id.trim() : ''))
        .filter(Boolean)
    )
  ).slice(0, 50);

  const map = new Map();
  if (uniqueIds.length === 0) {
    return map;
  }

  try {
    const { data, error } = await supabase.rpc('get_public_profile_cards', {
      profile_ids: uniqueIds,
    });

    if (!error && Array.isArray(data)) {
      data.forEach((row) => {
        if (row?.id) {
          map.set(row.id, row);
        }
      });
      return map;
    }

    // Compatibility fallback only if migration has not been applied yet
    if (error && (error.code === 'PGRST202' || error.code === '42883')) {
      const { data: fallbackRows } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, avatar_url, is_verified, city')
        .in('id', uniqueIds);

      (fallbackRows || []).forEach((row) => {
        if (row?.id) {
          map.set(row.id, row);
        }
      });
    }
  } catch {
    // Return empty map safely on network error
  }

  return map;
}

/**
 * Fetches episode counts for training programs without exposing raw premium video URLs.
 */
export async function fetchProgramEpisodeCounts(programIds = []) {
  const uniqueIds = Array.from(
    new Set(
      (Array.isArray(programIds) ? programIds : [])
        .map((id) => (typeof id === 'string' ? id.trim() : ''))
        .filter(Boolean)
    )
  ).slice(0, 100);

  const countMap = {};
  if (uniqueIds.length === 0) {
    return countMap;
  }

  try {
    const { data, error } = await supabase.rpc('get_program_episode_counts', {
      program_ids: uniqueIds,
    });

    if (!error && Array.isArray(data)) {
      data.forEach((row) => {
        if (row?.program_id) {
          countMap[row.program_id] = Number(row.episode_count) || 0;
        }
      });
      return countMap;
    }

    if (error && (error.code === 'PGRST202' || error.code === '42883')) {
      const { data: fallbackVideos } = await supabase
        .from('program_videos')
        .select('id, program_id')
        .in('program_id', uniqueIds);

      (fallbackVideos || []).forEach((v) => {
        if (v?.program_id) {
          countMap[v.program_id] = (countMap[v.program_id] || 0) + 1;
        }
      });
    }
  } catch {
    // Return empty count map safely on network error
  }

  return countMap;
}
