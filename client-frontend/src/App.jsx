import React from 'react';
import { BrowserRouter as Router, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import { getDashboardPath } from './utils/roleRoutes';
import Loader from './components/Loader';

import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import Employees from './pages/Employees';
import Departments from './pages/Departments';
import Attendance from './pages/Attendance';
import Leaves from './pages/Leaves';
import Payroll from './pages/Payroll';
import Schedule from './pages/Schedule';
import Performance from './pages/Performance';
import Announcements from './pages/Announcements';
import Notifications from './pages/Notifications';
import Reports from './pages/Reports';
import UserManagement from './pages/UserManagement';
import NotFound from './pages/NotFound';

const DashboardRedirect = () => {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex min-h-screen items-center justify-center bg-slate-900"><Loader /></div>;
  return <Navigate to={getDashboardPath(user?.role)} replace />;
};

const protectedPage = (page, allowedRoles) => (
  <ProtectedRoute allowedRoles={allowedRoles}>{page}</ProtectedRoute>
);

function App() {
  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardRedirect />} />
          <Route path="/admin/dashboard" element={protectedPage(<Dashboard />, ['Admin'])} />
          <Route path="/hr/dashboard" element={protectedPage(<Dashboard />, ['HR'])} />
          <Route path="/manager/dashboard" element={protectedPage(<Dashboard />, ['Manager'])} />
          <Route path="/employee/dashboard" element={protectedPage(<Dashboard />, ['Employee'])} />
          <Route path="/user/dashboard" element={protectedPage(<Dashboard />, ['User'])} />
          <Route path="/profile" element={protectedPage(<Profile />, ['Admin', 'HR', 'Manager', 'Employee', 'User'])} />
          <Route path="/employees" element={protectedPage(<Employees />, ['Admin', 'HR', 'Manager', 'Employee', 'User'])} />
          <Route path="/departments" element={protectedPage(<Departments />, ['Admin', 'HR', 'Manager', 'Employee', 'User'])} />
          <Route path="/attendance" element={protectedPage(<Attendance />, ['Admin', 'HR', 'Manager', 'Employee'])} />
          <Route path="/leaves" element={protectedPage(<Leaves />, ['Admin', 'HR', 'Manager', 'Employee'])} />
          <Route path="/payroll" element={protectedPage(<Payroll />, ['Admin', 'HR'])} />
          <Route path="/my-payroll" element={protectedPage(<Payroll />, ['Employee'])} />
          <Route path="/schedule" element={protectedPage(<Schedule />, ['Admin', 'HR', 'Manager', 'Employee'])} />
          <Route path="/performance" element={protectedPage(<Performance />, ['Admin', 'HR', 'Manager', 'Employee'])} />
          <Route path="/announcements" element={protectedPage(<Announcements />, ['Admin', 'HR', 'Manager', 'Employee', 'User'])} />
          <Route path="/notifications" element={protectedPage(<Notifications />, ['Admin', 'HR', 'Manager', 'Employee', 'User'])} />
          <Route path="/reports" element={protectedPage(<Reports />, ['Admin', 'HR', 'Manager'])} />
          <Route path="/admin/users" element={protectedPage(<UserManagement />, ['Admin'])} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
