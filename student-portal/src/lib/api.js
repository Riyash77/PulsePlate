import axios from 'axios';

const rawUrl = import.meta.env.VITE_API_URL;
const API_BASE = (rawUrl && !rawUrl.includes('PLACEHOLDER'))
  ? rawUrl
  : 'http://localhost:5000';

const api = axios.create({
  baseURL: `${API_BASE}/api`,
  timeout: 60000, // The hosted backend can take a while to wake up
});

// Enable mock mode if explicitly requested
export const MOCK_MODE = import.meta.env.MODE === 'test' && import.meta.env.VITE_MOCK_MODE === 'true';
if (MOCK_MODE) {
  const { setupMock } = await import('./mockApi');
  setupMock(api);
}

api.interceptors.request.use(config => {
  const token = localStorage.getItem('sp_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  r => r,
  err => {
    if (err.response?.status === 401 && err.config?.url !== '/auth/student-login') {
      localStorage.removeItem('sp_token');
      localStorage.removeItem('sp_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;
