import axios from 'axios';

const rawUrl = import.meta.env.VITE_API_URL;
const API_BASE = (rawUrl && !rawUrl.includes('PLACEHOLDER'))
  ? rawUrl
  : 'http://localhost:5000';

const api = axios.create({
  baseURL: `${API_BASE}/api`,
  timeout: 8000,
});

// Enable mock mode if explicitly requested
export const MOCK_MODE = import.meta.env.MODE === 'test' && import.meta.env.VITE_MOCK_MODE === 'true';
if (MOCK_MODE) {
  const { setupMock } = await import('./mockApi');
  setupMock(api);
}

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('pp_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 - redirect to login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && error.config?.url !== '/auth/login') {
      localStorage.removeItem('pp_token');
      localStorage.removeItem('pp_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
