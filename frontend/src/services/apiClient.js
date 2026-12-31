import { getApiBaseUrls } from '../config/api';

let authToken = null;
let blockedHandler = null;

export function setApiToken(token) {
  authToken = token || null;
}

export function setBlockedHandler(fn) {
  blockedHandler = fn || null;
}

async function fetchWithTimeout(url, options, timeoutMs = 6000) {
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
    const msg =
      lastError?.name === 'AbortError' ||
      String(lastError?.message || '').toLowerCase().includes('canceled')
        ? `Cannot reach Laravel server (${baseUrls[0]}). Make sure "php artisan serve --host=0.0.0.0 --port=8000" is running.`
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

  return data;
}

export const api = {
  health: () => request('/health'),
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

  fetchTasks: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        query.set(key, String(val));
      }
    });
    const qs = query.toString();
    return request(`/tasks${qs ? `?${qs}` : ''}`);
  },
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
