import { getApiBaseUrls } from '../config/api';

let authToken = null;
let blockedHandler = null;
let lastWarmAt = 0;
let warmPromise = null;
const responseCache = new Map();

export function setApiToken(token) {
  if (token !== authToken) {
    responseCache.clear();
  }
  authToken = token || null;
}

export function clearApiCache() {
  responseCache.clear();
}

export function setBlockedHandler(fn) {
  blockedHandler = fn || null;
}

async function fetchWithTimeout(url, options, timeoutMs = 45000) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeoutId);
  }
}

async function request(path, options = {}) {
  const baseUrls = getApiBaseUrls();
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const method = (options.method || 'GET').toUpperCase();

  const headers = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  let response;
  let lastError;
  for (const baseUrl of baseUrls) {
    try {
      response = await fetchWithTimeout(`${baseUrl}${cleanPath}`, {
        ...options,
        headers,
      });
      break;
    } catch (e) {
      lastError = e;
    }
  }

  if (!response) {
    const isLocal =
      baseUrls[0].includes('127.0.0.1') || baseUrls[0].includes('10.0.2.2');
    const msg =
      lastError?.name === 'AbortError' ||
      String(lastError?.message || '').toLowerCase().includes('canceled')
        ? isLocal
          ? `Cannot reach Laravel server (${baseUrls[0]}). Make sure "php artisan serve --host=0.0.0.0 --port=8000" is running.`
          : `Cannot reach HelpCircle server (${baseUrls[0]}). Please check your internet connection or wait a few seconds and try again.`
        : lastError?.message || 'Network request failed';
    throw new Error(msg);
  }

  let data = {};
  const text = await response.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!response.ok) {
    let message = data.message || `Request failed (${response.status})`;
    if (data.errors && typeof data.errors === 'object') {
      const firstKey = Object.keys(data.errors)[0];
      const firstVal = firstKey ? data.errors[firstKey] : null;
      if (Array.isArray(firstVal) && firstVal.length > 0) {
        message = String(firstVal[0]);
      }
    }
    if (
      response.status === 403 &&
      message.toLowerCase().includes('blocked') &&
      blockedHandler
    ) {
      blockedHandler(message);
    }
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  if (method === 'GET') {
    responseCache.set(cleanPath, { data, ts: Date.now() });
  } else {
    responseCache.clear();
  }

  return data;
}

function buildTasksPath(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      query.set(key, String(val));
    }
  });
  const qs = query.toString();
  return `/tasks${qs ? `?${qs}` : ''}`;
}

function getCachedPath(path, maxAgeMs = 120000) {
  const entry = responseCache.get(path);
  if (!entry) return null;
  if (Date.now() - entry.ts > maxAgeMs) return null;
  return entry.data;
}

export const api = {
  health: () => request('/health'),
  warmUp: () => {
    const now = Date.now();
    if (warmPromise) return warmPromise;
    if (now - lastWarmAt < 60000) return Promise.resolve();
    lastWarmAt = now;
    warmPromise = request('/health')
      .catch(() => null)
      .finally(() => {
        warmPromise = null;
      });
    return warmPromise;
  },
  categories: () => request('/categories'),
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  forgotPassword: (email) =>
    request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  resetPassword: (payload) =>
    request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  deleteAccount: () => request('/auth/me', { method: 'DELETE' }),
  me: () => request('/auth/me'),
  updateProfile: (payload) =>
    request('/auth/me', { method: 'PUT', body: JSON.stringify(payload) }),
  showUser: (userId) => request(`/users/${userId}`),

  getCachedTasks: (params = {}) => getCachedPath(buildTasksPath(params)),
  fetchTasks: (params = {}) => request(buildTasksPath(params)),
  getCachedTask: (taskId) => getCachedPath(`/tasks/${taskId}`),
  fetchTask: (taskId) => request(`/tasks/${taskId}`),
  createTask: (payload) =>
    request('/tasks', { method: 'POST', body: JSON.stringify(payload) }),
  completeTask: (taskId) =>
    request(`/tasks/${taskId}/complete`, { method: 'POST' }),
  cancelTask: (taskId) =>
    request(`/tasks/${taskId}/cancel`, { method: 'POST' }),
  reportTask: (taskId, payload) =>
    request(`/tasks/${taskId}/report`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  submitSupport: (payload) =>
    request('/support', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getCachedMyOffers: () => getCachedPath('/my-offers'),
  myOffers: () => request('/my-offers'),
  sendOffer: (taskId, payload) =>
    request(`/tasks/${taskId}/offers`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  acceptOffer: (offerId) =>
    request(`/offers/${offerId}/accept`, { method: 'POST' }),
  declineOffer: (offerId) =>
    request(`/offers/${offerId}/decline`, { method: 'POST' }),
  withdrawOffer: (offerId) =>
    request(`/offers/${offerId}/withdraw`, { method: 'POST' }),

  getCachedInbox: () => getCachedPath('/messages/inbox'),
  inbox: async () => {
    try {
      return await request('/messages/inbox');
    } catch (e) {
      if (e.status === 404) {
        const res = await request('/tasks?mine=all');
        const conversations = (res.tasks || [])
          .filter((t) => t.permissions?.can_chat)
          .map((task) => ({
            task,
            unread_count: 0,
            latest_message: null,
          }));
        return { conversations, total_unread: 0 };
      }
      throw e;
    }
  },
  fetchMessages: (taskId, afterId = null) =>
    request(`/tasks/${taskId}/messages${afterId ? `?after_id=${afterId}` : ''}`),
  sendMessage: (taskId, body) =>
    request(`/tasks/${taskId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    }),

  submitRating: (taskId, payload) =>
    request(`/tasks/${taskId}/ratings`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
