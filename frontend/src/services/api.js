import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('access_token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  logout: () => api.post('/auth/logout'),
  getCurrentUser: () => api.get('/auth/me'),
  verifyEmail: (data) => api.post('/auth/verify-email', data),
  resendVerification: () => api.post('/auth/resend-verification'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (data) => api.post('/auth/reset-password', data),
  changePassword: (data) => api.post('/auth/change-password', data),
  googleAuth: () => api.get('/auth/google'),
}

export const projectsAPI = {
  getAll: () => api.get('/projects'),
  getById: (id) => api.get(`/projects/${id}`),
  create: (data) => api.post('/projects', data),
  update: (id, data) => api.put(`/projects/${id}`, data),
  delete: (id) => api.delete(`/projects/${id}`),
  updateConsent: (id, consent) => api.put(`/projects/${id}/consent`, { consent }),
}

export const scansAPI = {
  getAll: (params = {}) => api.get('/scans', { params }),
  getById: (id) => api.get(`/scans/${id}`),
  create: (data) => api.post('/scans', data),
  getReport: (id, format = 'html') => api.get(`/scans/${id}/report?format=${format}`),
  getRawFile: (id, filename) => api.get(`/scans/${id}/raw/${filename}`),
  getQueueStats: () => api.get('/scans/queue/stats'),
}

export const remediationAPI = {
  getAll: () => api.get('/remediation'),
  getByType: (type) => api.get(`/remediation/${type}`),
  mapTemplate: (templateId, findingName = '') => 
    api.get(`/remediation/map/${templateId}?finding_name=${findingName}`),
}

export default api