import api from './api';

const attendance = {
  list: (params = {}) => api.get('/attendance', { params }),
  mine: (params = {}) => api.get('/attendance/me', { params }),
  today: () => api.get('/attendance/today'),
  checkIn: () => api.post('/attendance/check-in'),
  checkOut: (id) => api.patch(`/attendance/${id}/check-out`)
};

export default attendance;
