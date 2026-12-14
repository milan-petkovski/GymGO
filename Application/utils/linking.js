import { Linking } from 'react-native';

/**
 * Safely opens an external URL (strictly https, mailto, or validated tel) without ever throwing
 * an unhandled promise rejection on devices lacking a matching handler app.
 */
export async function safeOpenUrl(url) {
  const target = String(url || '').trim();
  if (!target || /[\r\n\0]/.test(target)) return false;

  const lower = target.toLowerCase();
  if (lower.startsWith('https://')) {
    try {
      const parsed = new URL(target);
      if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
        return false;
      }
    } catch {
      return false;
    }
  } else if (lower.startsWith('mailto:')) {
    const addressPart = target.slice(7).split('?')[0].trim();
    if (!addressPart || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addressPart)) {
      return false;
    }
  } else if (lower.startsWith('tel:')) {
    const phonePart = target.slice(4).trim();
    if (!/^[+\d\s()-]{5,25}$/.test(phonePart)) {
      return false;
    }
  } else {
    return false;
  }

  try {
    await Linking.openURL(target);
    return true;
  } catch {
    return false;
  }
}
