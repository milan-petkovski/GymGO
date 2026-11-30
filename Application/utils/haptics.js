import * as Haptics from 'expo-haptics';

let lastTabHapticAt = 0;
let lastLoadHapticAt = 0;
let lastRefreshHapticAt = 0;

/**
 * Fires a subtle selection haptic on tab switch, with a cooldown to prevent spam.
 */
export function triggerTabPressHaptic() {
  const now = Date.now();
  if (now - lastTabHapticAt < 220) return;
  lastTabHapticAt = now;
  Haptics.selectionAsync().catch(() => {});
}

/**
 * Fires a single light haptic on pull-to-refresh, with cooldown so it never spams or double-buzzes on load.
 */
export function triggerRefreshHaptic() {
  const now = Date.now();
  if (now - lastRefreshHapticAt < 900) return;
  lastRefreshHapticAt = now;
  lastLoadHapticAt = now;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

/**
 * Fires a subtle light impact when a focused tab finishes a slow load,
 * skipping if it loaded quickly after tab press or refresh so it never double-buzzes.
 */
export function triggerTabLoadHaptic(isFocused) {
  if (!isFocused) return;
  const now = Date.now();
  if (
    now - lastLoadHapticAt < 900 ||
    now - lastTabHapticAt < 650 ||
    now - lastRefreshHapticAt < 900
  ) {
    return;
  }
  lastLoadHapticAt = now;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}
