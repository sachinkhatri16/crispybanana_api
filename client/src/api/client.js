// Resolve REST API base URL (env override -> Vite 5173 dev proxy -> Express 5000 fallback)
const API_BASE =
  import.meta.env.VITE_API_URL ||
  (typeof window !== 'undefined' && window.location.port === '5173'
    ? '/api'
    : 'http://localhost:5000/api');

/**
 * Lightweight Fetch API wrapper for JSON-over-HTTP REST requests.
 * Attaches `Content-Type: application/json`, optional Bearer token from
 * localStorage (`banana_token`), and `credentials: 'include'` for HTTP-Only cookies.
 */
export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('banana_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = {
    credentials: 'include',
    ...options,
    headers,
  };

  const response = await fetch(`${API_BASE}${endpoint}`, config);
  const data = await response.json();

  // Check HTTP status (outside 200-299); clear persisted session on 401 Unauthorized
  if (!response.ok) {
    if (response.status === 401 && token) {
      localStorage.removeItem('banana_token');
      localStorage.removeItem('banana_user');
    }
    throw new Error(data.message || 'Request failed');
  }

  return data;
}

// REST resource helpers using HTTP POST/GET and JSON-serialized request bodies
export const authApi = {
  register: (payload) => apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
  getMe: () => apiRequest('/auth/me', { method: 'GET' }),
};

export const gameApi = {
  recordRound: (payload) => apiRequest('/game/round', { method: 'POST', body: JSON.stringify(payload) }),
  getLeaderboard: () => apiRequest('/leaderboard', { method: 'GET' }),
};
