import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});


api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // Add CORS headers for all requests
    config.headers['X-Requested-With'] = 'XMLHttpRequest';
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // Redirect to login page
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);



api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      console.log('Adding token to request:', config.url);
    } else {
      console.warn(' No token found for request:', config.url);
    }
    return config;
  },
  (error) => {
    console.error(' Request interceptor error:', error);
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => {
    console.log(' API Response success:', response.config.url);
    return response;
  },
  (error) => {
    console.error(' API Response error:', {
      url: error.config?.url,
      status: error.response?.status,
      message: error.message
    });

    if (error.response?.status === 401) {
      // Token expired or invalid
      console.log('Token invalid, clearing auth data');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // Redirect to login page
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const login = async (username, password) => {
  try {
    const response = await api.post('/login', { username, password });
    return response.data;
  } catch (error) {
    console.error('Login API error:', error);
    throw error;
  }
};

export const register = async (username, email, password) => {
  try {
    const response = await api.post('/register', { username, email, password });
    return response.data;
  } catch (error) {
    console.error('Register API error:', error);
    throw error;
  }
};

export const scanSubdomain = async (domain) => {
  try {
    const response = await api.post('/subdomain/start-scan', { domain });
    return response.data;
  } catch (error) {
    console.error('Scan subdomain API error:', error);
    throw error;
  }
};

export const getScanStatus = async (scanId) => {
  try {
    const response = await api.get(`/subdomain/scan-status/${scanId}`);
    return response.data;
  } catch (error) {
    console.error('Get scan status API error:', error);
    throw error;
  }
};

export const getScanHistory = async () => {
  try {
    const response = await api.get('/subdomain/scan-history');
    return response.data;
  } catch (error) {
    console.error('Get scan history API error:', error);
    throw error;
  }
};

export const getAssets = async () => {
  try {
    const response = await api.get('/assets');
    return response.data;
  } catch (error) {
    console.error('Get assets API error:', error);
    throw error;
  }
};

export const getDashboardStats = async () => {
  try {
    const response = await api.get('/dashboard/stats');
    return response.data;
  } catch (error) {
    console.error('Get dashboard stats API error:', error);
    throw error;
  }
};

// Health check function
export const checkBackendHealth = async () => {
  try {
    const response = await api.get('/health');
    return { status: 'connected', data: response.data };
  } catch (error) {
    return { status: 'error', error: error.message };
  }
};

export default api;