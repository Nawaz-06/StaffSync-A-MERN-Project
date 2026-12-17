import api from './api';

const schedules = {
  shifts: () => api.get('/shifts'),
  createShift: (data) => api.post('/shifts', data),
  updateShift: (id, data) => api.patch(`/shifts/${id}`, data),
  removeShift: (id) => api.delete(`/shifts/${id}`),
  list: (params = {}) => api.get('/schedules', { params }),
  mine: () => api.get('/schedules/me'),
  assign: (data) => api.post('/schedules', data),
  update: (id, data) => api.patch(`/schedules/${id}`, data),
  remove: (id) => api.delete(`/schedules/${id}`)
};

export default schedules;
