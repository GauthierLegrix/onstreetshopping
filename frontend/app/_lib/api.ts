import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth APIs
export const authAPI = {
  register: async (phone: string, firstName: string, password: string) => {
    const response = await api.post('/auth/register', {
      phone,
      first_name: firstName,
      password,
    });
    return response.data;
  },

  login: async (phone: string, password: string) => {
    const response = await api.post('/auth/login', { phone, password });
    return response.data;
  },

  getMe: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },
};

// Shop APIs
export const shopAPI = {
  getAll: async () => {
    const response = await api.get('/shops');
    return response.data;
  },

  getById: async (id: string) => {
    const response = await api.get(`/shops/${id}`);
    return response.data;
  },
};

// Visit APIs
export const visitAPI = {
  validate: async (qrCode: string) => {
    const response = await api.post('/visits/validate', { qr_code: qrCode });
    return response.data;
  },

  getHistory: async () => {
    const response = await api.get('/visits/history');
    return response.data;
  },
};

// Wallet APIs
export const walletAPI = {
  getBalance: async () => {
    const response = await api.get('/wallet/balance');
    return response.data;
  },

  getTransactions: async () => {
    const response = await api.get('/wallet/transactions');
    return response.data;
  },
};

// Seed API
export const seedAPI = {
  seed: async () => {
    const response = await api.post('/seed');
    return response.data;
  },
};

export default api;
