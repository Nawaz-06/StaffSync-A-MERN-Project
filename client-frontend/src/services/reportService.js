import api from './api';

const reports = {
  summary: () => api.get('/reports/summary'),
  attendance: (params = {}) => api.get('/reports/attendance', { params }),
  leaves: () => api.get('/reports/leaves'),
  payroll: () => api.get('/reports/payroll')
};

export default reports;
