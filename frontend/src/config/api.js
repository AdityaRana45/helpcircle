import { Platform } from 'react-native';

const ENV_API_URL = process.env.EXPO_PUBLIC_API_URL;
export const PRODUCTION_API_URL = 'https://helpcircle-api.onrender.com/api';

export function getApiBaseUrls() {
  if (ENV_API_URL && ENV_API_URL.trim().length > 0) {
    return [ENV_API_URL.replace(/\/+$/, '')];
  }
  if (process.env.EXPO_PUBLIC_USE_LOCAL === 'true') {
    if (Platform.OS === 'android') {
      return ['http://127.0.0.1:8000/api', 'http://10.0.2.2:8000/api'];
    }
    return ['http://127.0.0.1:8000/api'];
  }
  return [PRODUCTION_API_URL];
}

export function getApiBaseUrl() {
  return getApiBaseUrls()[0];
}

export const CURRENCY_SYMBOL = '₹';
