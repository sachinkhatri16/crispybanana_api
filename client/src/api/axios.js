import axios from 'axios';

// Resolve REST API base URL across deployment modes:
// 1) Explicit Vite build-time env var (e.g. '/api' behind Nginx in Docker)
// 2) Local Vite dev server (port 5173) proxied through '/api'
// 3) Direct local Express server fallback on port 5000
const baseURL =
  import.meta.env.VITE_API_URL ||
  (typeof window !== 'undefined' && window.location.port === '5173'
    ? '/api'
    : 'http://localhost:5000/api');

// Pre-configured Axios client for JSON-over-HTTP REST communication.
// `withCredentials: true` instructs the browser to include HTTP-Only session
// cookies on cross-origin/proxied requests alongside JSON payloads.
const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Request interceptor: Read the persisted JWT from localStorage (`banana_token`)
// and attach an `Authorization: Bearer <token>` header so the API accepts
// either cookie-based or header-based stateless authentication.
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('banana_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: Unwrap JSON payloads on HTTP 2xx success; on HTTP 401
// Unauthorized, purge stale client-side persistence (`banana_token`,
// `banana_user`) and surface a normalized Error with the server message.
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('banana_token');
      localStorage.removeItem('banana_user');
    }
    const message =
      error.response?.data?.message || error.message || 'Something went wrong';
    return Promise.reject(new Error(message));
  }
);

export default api;

