const roleDashboardPaths = {
  Admin: '/admin/dashboard',
  HR: '/hr/dashboard',
  Manager: '/manager/dashboard',
  Employee: '/employee/dashboard',
  User: '/user/dashboard'
};

export const getDashboardPath = (role) => roleDashboardPaths[role] || '/login';

export default roleDashboardPaths;
