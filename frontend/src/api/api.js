// services/api.js - Update to use your existing axios setup
import axios from 'axios';

const API_URL = 'http://localhost:5000';

const api = axios.create({
  baseURL: API_URL,
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  config.headers['Content-Type'] = 'application/json';
  return config;
});

// Handle responses and errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Subdomain API endpoints
export const subdomainAPI = {
  startScan: (domain) => 
    api.post('/api/subdomain/start-scan', { domain }),
  
  getScanResults: (scanId) => 
    api.get(`/api/subdomain/scan-results/${scanId}`),
  
  stopScan: (scanId) => 
    api.post('/api/subdomain/stop-scan', { scanId }),
  
  getScanHistory: () => 
    api.get('/api/subdomain/scan-history'),
  
  healthCheck: () => 
    api.get('/api/subdomain/health')
};

// Auth endpoints
export const authAPI = {
  login: (username, password) => 
    api.post('/api/login', { username, password }),
  
  register: (username, email, password) => 
    api.post('/api/register', { username, email, password })
};

// Health check endpoint
export const healthCheck = () => api.get('/api/health');
const API_BASE_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const scanDomain = async (domain) => {
  const response = await api.post('/scan', { domain });
  return response.data;
};

export const uploadJsonFile = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  
  const response = await api.post('/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

export const getScanHistory = async (page = 1, perPage = 10) => {
  const response = await api.get('/history', {
    params: { page, per_page: perPage },
  });
  return response.data;
};
export default api;