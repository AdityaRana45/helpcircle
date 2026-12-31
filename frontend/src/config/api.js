import { Platform } from 'react-native';

const ENV_API_URL = process.env.EXPO_PUBLIC_API_URL;

export function getApiBaseUrls() {
  if (ENV_API_URL && ENV_API_URL.trim().length > 0) {
    return [ENV_API_URL.replace(/\/+$/, '')];
  }
  if (Platform.OS === 'android') {
    // 127.0.0.1 works via `adb reverse tcp:8000 tcp:8000` (bypasses Windows Firewall),
    // with 10.0.2.2 as standard emulator fallback.
    return ['http://127.0.0.1:8000/api', 'http://10.0.2.2:8000/api'];
  }
  return ['http://127.0.0.1:8000/api'];
}

export function getApiBaseUrl() {
  return getApiBaseUrls()[0];
}

export const CURRENCY_SYMBOL = '₹';
