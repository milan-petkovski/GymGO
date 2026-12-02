import { Linking } from 'react-native';

/**
 * Safely opens an external URL (https, mailto, tel, etc.) without ever throwing
 * an unhandled promise rejection on devices lacking a matching handler app.
 */
export async function safeOpenUrl(url) {
  const target = String(url || '').trim();
  if (!target) return false;
  try {
    await Linking.openURL(target);
    return true;
  } catch {
    return false;
  }
}
