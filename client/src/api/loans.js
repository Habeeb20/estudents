import api  from './client.js'; // same axios instance as your other API files

const unwrap = (response) => response.data?.data ?? response.data;

const formData = (fields = {}, files = {}) => {
  const body = new FormData();
  Object.entries(fields).forEach(([key, value]) => {
    if (value !== undefined && value !== null) body.append(key, value);
  });
  Object.entries(files).forEach(([key, file]) => file && body.append(key, file));
  return body;
};

export const loansApi = {
  list: async () => unwrap(await api.get('/loans')),
  start: async (loanId) => unwrap(await api.post(`/loans/${loanId}/applications`)),
  mine: async () => unwrap(await api.get('/loans/applications')),
  get: async (id) => unwrap(await api.get(`/loans/applications/${id}`)),
  update: async (id, body) => unwrap(await api.patch(`/loans/applications/${id}`, body)),
  cancel: async (id) => unwrap(await api.delete(`/loans/applications/${id}`)),
  uploadDocument: async (id, kind, file) =>
    unwrap(await api.put(`/loans/applications/${id}/documents/${kind}`, formData({}, { file }))),
  saveGuarantor: async (id, index, fields, idCard) =>
    unwrap(await api.put(`/loans/applications/${id}/guarantors/${index}`, formData(fields, { idCard }))),
  signAgreement: async (id, fields, signature) =>
    unwrap(await api.put(`/loans/applications/${id}/agreement`, formData(fields, { signature }))),
  pay: async (id) => unwrap(await api.post(`/loans/applications/${id}/pay`)),
  verifyPay: async (id, reference) => unwrap(await api.post(`/loans/applications/${id}/pay/verify`, { reference })),
  refund: async (id, fields, receipt) =>
    unwrap(await api.post(`/loans/applications/${id}/refunds`, formData(fields, { receipt }))),
};

export const loansAdminApi = {
  institutionTypes: async () => unwrap(await api.get('/admin/loans/institution-types')),
  products: async () => unwrap(await api.get('/admin/loans/products')),
  createProduct: async (body) => unwrap(await api.post('/admin/loans/products', body)),
  updateProduct: async (id, body) => unwrap(await api.patch(`/admin/loans/products/${id}`, body)),
  applications: async (params) => unwrap(await api.get('/admin/loans/applications', { params })),
  application: async (id) => unwrap(await api.get(`/admin/loans/applications/${id}`)),
  saveReview: async (id, body) => unwrap(await api.patch(`/admin/loans/applications/${id}/review`, body)),
  approve: async (id) => unwrap(await api.post(`/admin/loans/applications/${id}/approve`)),
  reject: async (id, reason) => unwrap(await api.post(`/admin/loans/applications/${id}/reject`, { reason })),
  disburse: async (id, body) => unwrap(await api.post(`/admin/loans/applications/${id}/disburse`, body)),
  schoolRecords: async (params) => unwrap(await api.get('/admin/loans/school-records', { params })),
  refunds: async (params) => unwrap(await api.get('/admin/loans/refunds', { params })),
  approveRefund: async (id) => unwrap(await api.post(`/admin/loans/refunds/${id}/approve`)),
  rejectRefund: async (id, reason) => unwrap(await api.post(`/admin/loans/refunds/${id}/reject`, { reason })),
};


export const fetchPublicLoans = async () => {
  const response = await api.get('/loans/public');
  return response.data?.data ?? response.data;
};