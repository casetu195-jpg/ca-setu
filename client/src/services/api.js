import axios from 'axios';

// Get base API URL from environment variable or fallback to /api proxy
const API_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor: automatically attach JWT token if present
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('ca_setu_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor: handle 401 unauthorized consistently
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401 && localStorage.getItem('ca_setu_token')) {
      const requestUrl = String(error.config?.url || '');
      // Do not wipe on deliberate bad-password login/register calls; clear on authenticated session failures
      if (!requestUrl.includes('/auth/login') && !requestUrl.includes('/auth/register') && !requestUrl.includes('/auth/google')) {
        localStorage.removeItem('ca_setu_token');
        localStorage.removeItem('ca_setu_user');
        window.dispatchEvent(new CustomEvent('cadwar:session-expired'));
      }
    }
    return Promise.reject(error);
  }
);

// Auth endpoints
export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (userData) => api.post('/auth/register', userData),
  googleAuth: (credential) => api.post('/auth/google', { credential }),
  recordConsent: (consentData) => api.post('/auth/consent', consentData),
  getMe: () => api.get('/auth/me'),
  updateProfile: (profileData) => api.put('/auth/profile', profileData),
  getSavedJobs: () => api.get('/auth/saved-jobs'),
  toggleSavedJob: (jobId) => api.put(`/auth/saved-jobs/${encodeURIComponent(jobId)}`),
};

// Jobs endpoints
export const jobsAPI = {
  getJobs: (params) => api.get('/jobs', { params }),
  getCategoryStats: () => api.get('/jobs/category-stats'),
  getJobById: (id) => api.get(`/jobs/${id}`),
  trackApplyClick: async (id, payload, options = {}) => {
    if (options.keepalive && typeof fetch === 'function') {
      const token = localStorage.getItem('ca_setu_token');
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(`${API_URL}/jobs/${encodeURIComponent(id)}/apply-click`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        keepalive: true,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const err = new Error(data?.message || 'Unable to record Apply Now click.');
        err.response = { status: res.status, data };
        throw err;
      }
      return { data };
    }
    return api.post(`/jobs/${encodeURIComponent(id)}/apply-click`, payload);
  },
  createJob: (jobData) => api.post('/jobs', jobData),
  updateJob: (id, jobData) => api.put(`/jobs/${id}`, jobData),
  deleteJob: (id) => api.delete(`/jobs/${id}`),
};

// Applications endpoints
export const applicationsAPI = {
  apply: (jobId, coverNote) => api.post('/applications', { jobId, coverNote }),
  getMyApplications: () => api.get('/applications/my'),
  getMyApplyClicks: () => api.get('/applications/my-clicks'),
  getEmployerApplications: () => api.get('/applications/employer'),
  getAllApplications: () => api.get('/applications'),
  updateStatus: (id, status, note) => api.put(`/applications/${id}/status`, { status, note }),
};

// Admin endpoints
export const adminAPI = {
  getStats: () => api.get('/admin/stats'),
  getApplyClicks: (params) => api.get('/admin/apply-clicks', { params }),
  verifyCompany: (id, isVerified) => api.put(`/admin/companies/${id}/verify`, { isVerified }),
  moderateJob: (id, status) => api.put(`/admin/jobs/${id}/moderation`, { status }),
};

export default api;
