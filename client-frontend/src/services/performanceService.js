import api from './api';

const performance = {
  list: () => api.get('/performance'),
  mine: () => api.get('/performance/me'),
  get: (id) => api.get(`/performance/${id}`),
  create: (data) => api.post('/performance', data),
  update: (id, data) => api.patch(`/performance/${id}`, data)
};

export default performance;
