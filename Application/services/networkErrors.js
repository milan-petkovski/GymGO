const NETWORK_ERROR_PATTERNS = [
  'network request failed',
  'failed to fetch',
  'networkerror',
  'network error',
  'internet connection appears to be offline',
  'the network connection was lost',
  'aborterror',
  'aborted',
  'timed out',
  'timeout',
  'econnrefused',
  'enotfound',
  'eai_again',
  'socket hang up',
  'fetch failed',
  'load failed',
  'offline',
];

export function isNetworkError(err) {
  if (!err) return false;
  if (err?.name === 'AbortError' || err?.name === 'TypeError') {
    const msg = String(err?.message || '').toLowerCase();
    if (err?.name === 'AbortError') return true;
    if (
      msg.includes('network') ||
      msg.includes('fetch') ||
      msg.includes('load failed') ||
      msg.includes('internet')
    ) {
      return true;
    }
  }

  const status = Number(err?.status || err?.statusCode || 0);
  if (status === 0 && err?.isNetworkError) return true;
  if (status === 502 || status === 503 || status === 504 || status === 408) return true;

  const combined = `${err?.message || ''} ${err?.details || ''} ${err?.hint || ''} ${err?.code || ''}`.toLowerCase();
  return NETWORK_ERROR_PATTERNS.some((pattern) => combined.includes(pattern));
}
