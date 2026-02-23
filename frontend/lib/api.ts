import axios from 'axios';
import { useAuthStore } from './authStore';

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
  register: async (phone: string, firstName: string, password: string, userType: string = 'individual') => {
    const response = await api.post('/auth/register', {
      phone,
      first_name: firstName,
      password,
      user_type: userType,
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
  validate: async (qrCode: string, userCriteria?: any) => {
    const response = await api.post('/visits/validate', { 
      qr_code: qrCode,
      user_criteria: userCriteria || {}
    });
    return response.data;
  },

  estimate: async (shopId: string, userCriteria: any) => {
    const response = await api.post('/visits/estimate', {
      shop_id: shopId,
      user_criteria: userCriteria
    });
    return response.data;
  },

  getHistory: async () => {
    const response = await api.get('/visits/history');
    return response.data;
  },
};

// Autocomplete APIs
export const autocompleteAPI = {
  getProducts: async (query: string = '') => {
    const response = await api.get(`/autocomplete/products?q=${encodeURIComponent(query)}`);
    return response.data;
  },

  getBrands: async (query: string = '') => {
    const response = await api.get(`/autocomplete/brands?q=${encodeURIComponent(query)}`);
    return response.data;
  },

  getAll: async (query: string = '') => {
    const response = await api.get(`/autocomplete/all?q=${encodeURIComponent(query)}`);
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

  applyPromoCode: async (code: string) => {
    const response = await api.post('/wallet/apply-promo', { code });
    return response.data;
  },
};

// Business APIs
export const businessAPI = {
  getMyShop: async () => {
    const response = await api.get('/business/my-shop');
    return response.data;
  },

  updateMyShop: async (data: any) => {
    const response = await api.put('/business/my-shop', data);
    return response.data;
  },

  generateQR: async () => {
    const response = await api.post('/business/generate-qr');
    return response.data;
  },

  getPackages: async () => {
    const response = await api.get('/business/packages');
    return response.data;
  },

  getStats: async () => {
    const response = await api.get('/business/stats');
    return response.data;
  },

  createCheckout: async (packageId: string) => {
    const response = await api.post('/business/checkout', {
      package_id: packageId,
    });
    return response.data;
  },

  createRecharge: async (amount: number) => {
    const response = await api.post('/business/recharge-credit', {
      amount: amount,
    });
    return response.data;
  },

  getPaymentStatus: async (sessionId: string) => {
    const response = await api.get(`/business/payment-status/${sessionId}`);
    return response.data;
  },

  uploadPhoto: async (file: any) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/business/upload-photo', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  applyPromoCode: async (code: string) => {
    const response = await api.post('/business/apply-promo', { code });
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
