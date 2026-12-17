import api from './api';

const leaves = {
  list: (params = {}) => api.get('/leaves', { params }),
  mine: (params = {}) => api.get('/leaves/me', { params }),
  create: (data) => api.post('/leaves', data),
  decide: (id, data) => api.patch(`/leaves/${id}/decision`, data),
  cancel: (id) => api.patch(`/leaves/${id}/cancel`)
};

export default leaves;
