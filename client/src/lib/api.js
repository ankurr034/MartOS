import axios from 'axios';

/**
 * Axios instance for the MartOS API.
 *  - baseURL comes from VITE_API_URL in production (the deployed backend's
 *    origin, e.g. https://martos-api.onrender.com/api). In dev it's unset, so
 *    it falls back to '/api', which Vite proxies to the local Express server.
 *  - request interceptor attaches the access token.
 *  - response interceptor transparently refreshes an expired access token
 *    once (single-flight), then retries the original request. If refresh
 *    fails, it clears tokens and bounces to /login.
 */

// Trim any trailing slash so `${API_BASE}/auth/...` never double-slashes.
const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

const ACCESS_KEY = 'martos_access';
const REFRESH_KEY = 'martos_refresh';

export const tokens = {
  get access() { return localStorage.getItem(ACCESS_KEY); },
  get refresh() { return localStorage.getItem(REFRESH_KEY); },
  set({ accessToken, refreshToken }) {
    if (accessToken) localStorage.setItem(ACCESS_KEY, accessToken);
    if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

const api = axios.create({ baseURL: API_BASE });

// Attach the access token to every request.
api.interceptors.request.use((config) => {
  if (tokens.access) config.headers.Authorization = `Bearer ${tokens.access}`;
  return config;
});

// Single in-flight refresh shared by all concurrent 401s.
let refreshPromise = null;
async function refreshAccessToken() {
  if (!tokens.refresh) throw new Error('No refresh token');
  // Use bare axios so we don't loop through this interceptor.
  const { data } = await axios.post(`${API_BASE}/auth/refresh`, { refreshToken: tokens.refresh });
  tokens.set(data);
  return data.accessToken;
}

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    const url = original?.url || '';
    const isAuthCall = url.includes('/auth/login') || url.includes('/auth/register') || url.includes('/auth/refresh');

    if (status === 401 && !original._retry && tokens.refresh && !isAuthCall) {
      original._retry = true;
      try {
        refreshPromise = refreshPromise || refreshAccessToken();
        const newAccess = await refreshPromise;
        refreshPromise = null;
        original.headers.Authorization = `Bearer ${newAccess}`;
        return api(original); // retry once
      } catch (e) {
        refreshPromise = null;
        tokens.clear();
        if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

// Helper to pull a readable message out of an axios error.
export function apiError(err, fallback = 'Something went wrong') {
  return err?.response?.data?.message || err?.message || fallback;
}

export default api;
