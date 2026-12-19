import api from './api';

// ─── Auth ──────────────────────────────────────────────────────────────────
export const authService = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (data) => api.post('/auth/register', data),
  getCurrentUser: () => api.get('/auth/me'),
};

// ─── Properties ────────────────────────────────────────────────────────────
export const propertyService = {
  marketplace: () => api.get('/properties/marketplace'),
  list: (params = {}) => api.get('/properties', { params }),
  getAll: (params = {}) => api.get('/properties', { params }),
  getById: (id) => api.get(`/properties/${id}`),
  create: (data) => api.post('/properties', data),
  update: (id, data) => api.put(`/properties/${id}`, data),
  softDelete: (id) => api.delete(`/properties/${id}`),
};

// ─── Tenants ────────────────────────────────────────────────────────────────
export const tenantService = {
  getMe: () => api.get('/tenants/me'),
  list: (params = {}) => api.get('/tenants', { params }),
  getAll: (params = {}) => api.get('/tenants', { params }),
  getById: (id) => api.get(`/tenants/${id}`),
  create: (data) => api.post('/tenants', data),
  update: (id, data) => api.put(`/tenants/${id}`, data),
  deactivate: (id) => api.delete(`/tenants/${id}`),
};

// ─── Landlords ──────────────────────────────────────────────────────────────
export const landlordService = {
  getMe: () => api.get('/landlords/me'),
  list: (params = {}) => api.get('/landlords', { params }),
  getAll: (params = {}) => api.get('/landlords', { params }),
  getById: (id) => api.get(`/landlords/${id}`),
  create: (data) => api.post('/landlords', data),
  update: (id, data) => api.put(`/landlords/${id}`, data),
};
export const brokerService = {
  list: () => api.get('/brokers'),
  create: (data) => api.post('/brokers', data),
};
export const purchaseIntentService = {
  list: () => api.get('/purchase-intents'),
  create: (data) => api.post('/purchase-intents', data),
};
export const purchaseTransactionService = {
  list: () => api.get('/purchase-transactions'),
  submitPaymentReference: (id, reference) => api.post(`/purchase-transactions/${id}/payment-reference`, { reference }),
  close: (id) => api.put(`/purchase-transactions/${id}/close`),
};

// ─── Leases ─────────────────────────────────────────────────────────────────
export const leaseService = {
  listExitRequests: () => api.get('/leases/exit-requests'),
  requestExit: (leaseId, data) => api.post(`/leases/${leaseId}/exit-request`, data),
  reviewExitRequest: (requestId, status) => api.put(`/leases/exit-requests/${requestId}`, { status }),
  list: (params = {}) => api.get('/leases', { params }),
  getAll: (params = {}) => api.get('/leases', { params }),
  getById: (id) => api.get(`/leases/${id}`),
  create: (data) => api.post('/leases', data),
  update: (id, data) => api.put(`/leases/${id}`, data),
  renew: (id, data) => api.put(`/leases/${id}/renew`, data),
  terminate: (id, reason) => api.post(`/leases/${id}/terminate`, { reason }),
};

// ─── Applications ───────────────────────────────────────────────────────────
export const applicationService = {
  list: (params = {}) => api.get('/applications', { params }),
  getAll: (params = {}) => api.get('/applications', { params }),
  getById: (id) => api.get(`/applications/${id}`),
  create: (data) => api.post('/applications', data),
  update: (id, data) => api.put(`/applications/${id}`, data),
  updateDecision: (id, status, reason = '') => api.put(`/applications/${id}/decision`, { status, reason }),
  withdraw: (id) => api.delete(`/applications/${id}`),
};

// ─── Complaints ─────────────────────────────────────────────────────────────
export const complaintService = {
  list: (params = {}) => api.get('/complaints', { params }),
  getAll: (params = {}) => api.get('/complaints', { params }),
  getById: (id) => api.get(`/complaints/${id}`),
  create: (data) => api.post('/complaints', data),
  update: (id, data) => api.put(`/complaints/${id}`, data),
  updateStatus: (id, status, notes = '') => api.put(`/complaints/${id}`, { status, notes }),
};

// ─── Compliance / NLP ───────────────────────────────────────────────────────
export const complianceService = {
  analyze: (payload) => api.post('/compliance/analyze', payload),
  analyzeText: (text, document_id = null, record_id = null) =>
    api.post('/compliance/analyze', { text, document_id, record_id }),
  uploadDocument: (formData) =>
    api.post('/compliance/upload', formData, { timeout: 60000, headers: { 'Content-Type': 'multipart/form-data' } }),
  getJob: (jobId) => api.get(`/compliance/jobs/${jobId}`),
  getReports: () => api.get('/compliance/reports'),
  reviewReport: (reportId, status, note = '') => api.patch(`/compliance/reports/${reportId}/review`, { status, note }),
};

// ─── Documents ──────────────────────────────────────────────────────────────
export const documentService = {
  list: () => api.get('/documents'),
  getAll: () => api.get('/documents'),
  getById: (id) => api.get(`/documents/${id}`),
  download: (id) => api.get(`/documents/${id}/download`, { responseType: 'blob' }),
  upload: (formData) =>
    api.post('/documents/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
};

export const recordFileService = {
  list: (type, id) => api.get(`/record-files/${type}/${id}`),
  upload: (type, id, file) => {
    const body = new FormData();
    body.append('file', file);
    return api.post(`/record-files/${type}/${id}`, body, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  download: (type, id, fileId) => api.get(`/record-files/${type}/${id}/${fileId}/download`, { responseType: 'blob' }),
};

// ─── Blockchain ─────────────────────────────────────────────────────────────
export const blockchainService = {
  getRecords: () => api.get('/blockchain/records'),
  getStats: () => api.get('/blockchain/stats'),
  getRecord: (id) => api.get(`/blockchain/records/${id}`),
  verify: (hash) => api.get(`/blockchain/verify/${hash}`),
  verifyRecord: (record_id, candidate_data) => api.post('/blockchain/verify', { record_id, candidate_data }),
  simulateTampering: (record_id, tampered_field, tampered_value) =>
    api.post('/blockchain/simulate-tampering', { record_id, tampered_field, tampered_value }),
};

// ─── Merkle ─────────────────────────────────────────────────────────────────
export const merkleService = {
  getRoot: () => api.get('/merkle/root'),
  getTree: () => api.get('/merkle/tree'),
  getProof: (hash) => api.post('/merkle/proof', { hash }),
  verifyProof: (leaf_hash, proof, expected_root) => api.post('/merkle/verify', { leaf_hash, proof, expected_root }),
  verifyTamper: (data) => api.post('/merkle/verify-tamper', { data }),
  simulateTamper: (record_id, tampered_hash = null) =>
    api.post('/merkle/simulate-tamper', { record_id, tampered_hash }),
};

// ─── Audit ───────────────────────────────────────────────────────────────────
export const auditService = {
  list: (params = {}) => api.get('/audit', { params: { limit: 500, ...params } }),
  getAll: (params = {}) => api.get('/audit', { params }),
};

// ─── Analytics ──────────────────────────────────────────────────────────────
export const analyticsService = {
  getDashboard: () => api.get('/analytics/dashboard'),
  getDashboardMetrics: () => api.get('/analytics/dashboard').then((response) => ({ ...response, data: response.data.metrics })),
  getComplaints: () => api.get('/analytics/complaints'),
  getApplications: () => api.get('/analytics/applications'),
  getRiskDistribution: () => api.get('/analytics/compliance-risk'),
  getLandlordFairness: () => api.get('/analytics/landlords-fairness'),
};

// ─── SDG ────────────────────────────────────────────────────────────────────
export const sdgService = {
  getImpact: () => api.get('/sdg/impact'),
};

// ─── Rent payments ─────────────────────────────────────────────────────────
export const paymentService = {
  list: () => api.get('/payments'),
  updateStatus: (paymentId, status) => api.patch(`/payments/${paymentId}`, { status }),
};
