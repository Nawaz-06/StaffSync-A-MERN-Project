import api from './api';

const employees = {
  list: (params = {}) => api.get('/employees', { params }),
  mine: () => api.get('/employees/me'),
  team: () => api.get('/employees/team'),
  get: (id) => api.get(`/employees/${id}`),
  create: (data) => api.post('/employees', data),
  update: (id, data) => api.patch(`/employees/${id}`, data),
  remove: (id) => api.delete(`/employees/${id}`)
};

export default employees;
