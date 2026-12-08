import api from './client.js';




const data = (promise) => promise.then((res) => res.data.data);
const full = (promise) => promise.then((res) => res.data);

export const authApi = {
  register: (body) => data(api.post('/auth/register', body)),
  login: (body) => data(api.post('/auth/login', body)),
  logout: () => api.post('/auth/logout'),
  forgotPassword: (email) => full(api.post('/auth/forgot-password', { email })),
  resetPassword: (token, password) => full(api.post(`/auth/reset-password/${token}`, { password })),
};

export const profileApi = {
  get: () => data(api.get('/profile')),
  update: (body) => data(api.patch('/profile', body)),
  uploadPhoto: ({ url, publicId }) =>
  api.post('/profile/photo', { url, publicId }).then((r) => r.data.data),

  changePassword: (body) => full(api.patch('/profile/password', body)),
};



export const livenessApi = {
  status: () => data(api.get('/liveness/status')),
  challenge: () => data(api.post('/liveness/challenge')),
  verify: ({ sessionId, completed, selfieUrl, selfiePublicId }) =>
    data(api.post('/liveness/verify', { sessionId, completed, selfieUrl, selfiePublicId })),
};

export const paymentApi = {
  initialize: () => data(api.post('/payments/initialize')),
  verify: (reference) => data(api.get(`/payments/verify/${encodeURIComponent(reference)}`)),
};

export const cardApi = {
  get: () => data(api.get('/card')),
};


export const uploadApi = {
  signature: (body) => data(api.post('/uploads/signature', body)),
};

export const jobsApi = {
  list: (params) => data(api.get('/jobs', { params })),
  get: (id) => data(api.get(`/jobs/${encodeURIComponent(id)}`)),
};



export const accommodationApi = {
  list: (params) => data(api.get('/accommodation', { params })),
  get: (slug) => data(api.get(`/accommodation/${encodeURIComponent(slug)}`)),
};




export const adminApi = {
  stats: () => data(api.get('/admin/stats')),
  users: (params) => data(api.get('/admin/users', { params })),
  user: (id) => data(api.get(`/admin/users/${id}`)),
  setUserStatus: (id, body) => full(api.patch(`/admin/users/${id}/status`, body)),
  cards: (params) => data(api.get('/admin/cards', { params })),
  setCardStatus: (id, body) => full(api.patch(`/admin/cards/${id}/status`, body)),
  payments: (params) => data(api.get('/admin/payments', { params })),
  requeryPayment: (id) => full(api.post(`/admin/payments/${id}/requery`)),
  liveness: (params) => data(api.get('/admin/liveness', { params })),
  auditLogs: (params) => data(api.get('/admin/audit-logs', { params })),
  agents: (params) => data(api.get('/admin/agents', { params })),
  agent: (id) => data(api.get(`/admin/agents/${id}`)),
  createAgent: (body) => full(api.post('/admin/agents', body)),
  setAgentStatus: (id, body) => full(api.patch(`/admin/agents/${id}/status`, body)),
  setAgentCommission: (id, commissionAmount) => full(api.patch(`/admin/agents/${id}/commission`, { commissionAmount })),
  payAgent: (id, reference) => full(api.post(`/admin/agents/${id}/payouts`, { reference })),
  cancelCommission: (id, reason) => full(api.patch(`/admin/commissions/${id}/cancel`, { reason })),
};

export const agentApi = {
  me: () => data(api.get('/agent/me')),
  apply: (body) => data(api.post('/agent/apply', body)),
  stats: () => data(api.get('/agent/stats')),
  referrals: (params) => data(api.get('/agent/referrals', { params })),
  commissions: (params) => data(api.get('/agent/commissions', { params })),
  payouts: (params) => data(api.get('/agent/payouts', { params })),
  saveBank: (body) => data(api.put('/agent/bank', body)),
};

authApi.verifyEmail = (body) => data(api.post('/auth/verify-email', body));
authApi.resendOtp = (email) => full(api.post('/auth/resend-otp', { email }));
