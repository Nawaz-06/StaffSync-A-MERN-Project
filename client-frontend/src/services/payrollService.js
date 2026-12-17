import api from './api';

const payroll = {
  list: (params = {}) => api.get('/payroll', { params }),
  mine: (params = {}) => api.get('/payroll/me', { params }),
  get: (id) => api.get(`/payroll/${id}`),
  create: (data) => api.post('/payroll', data),
  update: (id, data) => api.patch(`/payroll/${id}`, data),
  markPaid: (id) => api.post(`/payroll/${id}/mark-paid`)
};

export default payroll;
