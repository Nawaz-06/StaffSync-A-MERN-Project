import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import reports from '../services/reportService';
import employees from '../services/employeeService';
import attendance from '../services/attendanceService';
import leaves from '../services/leaveService';
import announcements from '../services/announcementService';
import {
  ArrowUpRight,
  Banknote,
  Building2,
  CalendarCheck,
  CalendarDays,
  ClipboardCheck,
  Megaphone,
  UsersRound
} from 'lucide-react';

const Dashboard = () => {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [recentEmployees, setRecentEmployees] = useState([]);
  const [recentAttendance, setRecentAttendance] = useState([]);
  const [myRecord, setMyRecord] = useState(null);
  const [myLeaves, setMyLeaves] = useState([]);
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      setLoading(true);
      setError('');
      try {
        if (['Admin', 'HR', 'Manager'].includes(user?.role)) {
          const [summaryResponse, employeeResponse] = await Promise.all([
            reports.summary(),
            employees.list({ limit: 5 })
          ]);
          if (active) {
            setSummary(summaryResponse.data.data);
            setRecentEmployees(employeeResponse.data.data.items);
          }
          if (user.role !== 'Manager') {
            const attendanceResponse = await attendance.today();
            if (active) setRecentAttendance(attendanceResponse.data.data.items);
          }
        } else if (user?.role === 'Employee') {
          const [recordResponse, attendanceResponse, leaveResponse] = await Promise.all([
            employees.mine(),
            attendance.mine({ limit: 5 }),
            leaves.mine({ limit: 5 })
          ]);
          if (active) {
            setMyRecord(recordResponse.data.data);
            setRecentAttendance(attendanceResponse.data.data.items);
            setMyLeaves(leaveResponse.data.data.items);
          }
        } else {
          const response = await announcements.list();
          if (active) setNews(response.data.data.slice(0, 4));
        }
      } catch (requestError) {
        if (active) setError(requestError.response?.data?.message || 'Dashboard data could not be loaded.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDashboard();
    return () => { active = false; };
  }, [user?.role]);

  const statCards = user?.role === 'Employee'
    ? [
      { label: 'Department', value: myRecord?.department?.name || 'Not assigned', hint: 'Your assigned team', icon: Building2 },
      { label: 'Position', value: myRecord?.position || 'Not assigned', hint: 'Your current role', icon: ClipboardCheck },
      { label: 'Pending leave requests', value: myLeaves.filter((item) => item.status === 'Pending').length, hint: 'Waiting for a decision', icon: CalendarDays }
    ]
    : user?.role === 'User'
      ? []
      : [
      { label: 'Team members', value: summary?.employees ?? 0, hint: 'People in your directory', icon: UsersRound },
      { label: 'Active employees', value: summary?.activeEmployees ?? 0, hint: 'Currently active', icon: ClipboardCheck },
      { label: 'Pending leave requests', value: summary?.pendingLeaves ?? 0, hint: 'Needs review', icon: CalendarDays }
      ];

  const quickActions = ['Admin', 'HR'].includes(user?.role)
    ? [
      { label: 'Employee directory', detail: 'Find and manage people', path: '/employees', icon: UsersRound },
      { label: 'Departments', detail: 'View teams and structure', path: '/departments', icon: Building2 },
      { label: 'Reports', detail: 'Review workforce activity', path: '/reports', icon: CalendarCheck }
    ]
    : user?.role === 'Manager'
      ? [
        { label: 'My team', detail: 'Open your team directory', path: '/employees', icon: UsersRound },
        { label: 'Leave requests', detail: 'Review pending requests', path: '/leaves', icon: CalendarDays },
        { label: 'Schedules', detail: 'View team assignments', path: '/schedule', icon: CalendarCheck }
      ]
      : user?.role === 'Employee'
        ? [
          { label: 'Attendance', detail: 'Check in and view history', path: '/attendance', icon: CalendarCheck },
          { label: 'Leave requests', detail: 'Apply and track requests', path: '/leaves', icon: CalendarDays },
          { label: 'My payroll', detail: 'View salary records', path: '/my-payroll', icon: Banknote }
        ]
        : [
          { label: 'Employee directory', detail: 'Meet the people at StaffSync', path: '/employees', icon: UsersRound },
          { label: 'Announcements', detail: 'Read company updates', path: '/announcements', icon: Megaphone }
        ];

  const todayLabel = new Intl.DateTimeFormat('en', {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
  }).format(new Date());

  const initialsFor = (name = '') => name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">{user?.role} workspace</p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-100 sm:text-[2rem]">Welcome, {user?.name}</h1>
            <p className="mt-2 text-sm text-slate-400">
              {user?.role === 'User' ? 'Company updates and the people behind them.' : 'Here is what is happening across your workspace.'}
            </p>
          </div>
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-slate-700 bg-white px-3.5 py-2 text-xs font-medium text-slate-300 shadow-sm">
            <CalendarDays size={15} className="text-emerald-700" />
            {todayLabel}
          </div>
        </div>

        {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
        {loading ? <Loader /> : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-3">
              {statCards.map(({ label, value, hint, icon: Icon }) => (
                <article key={label} className="glass rounded-2xl p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-slate-400">{label}</p>
                      <p className="mt-3 text-3xl font-bold tracking-tight text-slate-100">{value}</p>
                    </div>
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-800">
                      <Icon size={20} strokeWidth={1.8} />
                    </span>
                  </div>
                  <p className="mt-4 border-t border-slate-700 pt-3 text-xs text-slate-400">{hint}</p>
                </article>
              ))}
            </div>

            <div className="grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(300px,0.8fr)]">
              {['Admin', 'HR', 'Manager'].includes(user?.role) && (
                <Card className="h-full">
                  <div className="mb-5 flex items-center justify-between gap-4">
                    <div>
                      <h2 className="text-lg font-bold tracking-tight text-slate-100">People in your workspace</h2>
                      <p className="mt-1 text-sm text-slate-400">Recently added employee records</p>
                    </div>
                    <Link to="/employees" className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-800 hover:text-emerald-900">
                      View directory <ArrowUpRight size={16} />
                    </Link>
                  </div>
                  {recentEmployees.length ? (
                    <ul className="divide-y divide-slate-700">
                      {recentEmployees.map((employee) => (
                        <li key={employee._id} className="flex items-center gap-3 py-3.5">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-950 text-xs font-bold text-slate-300">
                            {initialsFor(employee.name)}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-slate-100">{employee.name}</p>
                            <p className="mt-0.5 truncate text-xs text-slate-400">{employee.department?.name || 'Department not set'}</p>
                          </div>
                          <ArrowUpRight size={16} className="text-slate-500" />
                        </li>
                      ))}
                    </ul>
                  ) : <EmptyState title="No team members yet" description="Employees will appear here after they are added." />}
                </Card>
              )}

              {user?.role === 'Employee' && (
                <Card className="h-full">
                  <div className="mb-5">
                    <h2 className="text-lg font-bold tracking-tight text-slate-100">Recent attendance</h2>
                    <p className="mt-1 text-sm text-slate-400">Your latest check-in activity</p>
                  </div>
                  {recentAttendance.length ? (
                    <ul className="divide-y divide-slate-700">
                      {recentAttendance.map((record) => (
                        <li key={record._id} className="flex items-center justify-between gap-4 py-3.5 text-sm">
                          <span className="font-medium text-slate-200">{record.date}</span>
                          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">{record.status}</span>
                        </li>
                      ))}
                    </ul>
                  ) : <EmptyState title="No attendance records" description="Your check-in history will appear here." />}
                </Card>
              )}

              {user?.role === 'User' && (
                <Card className="h-full">
                  <div className="mb-5">
                    <h2 className="text-lg font-bold tracking-tight text-slate-100">Company announcements</h2>
                    <p className="mt-1 text-sm text-slate-400">Updates from your organization</p>
                  </div>
                  {news.length ? news.map((item) => (
                    <article key={item._id} className="border-t border-slate-700 py-4 first:border-t-0">
                      <h3 className="font-semibold text-slate-100">{item.title}</h3>
                      <p className="mt-1 text-sm leading-6 text-slate-400">{item.body}</p>
                    </article>
                  )) : <EmptyState title="No announcements yet" description="New company announcements will appear here." />}
                </Card>
              )}

              <Card className="h-full">
                <div className="mb-5">
                  <h2 className="text-lg font-bold tracking-tight text-slate-100">Quick access</h2>
                  <p className="mt-1 text-sm text-slate-400">Pick up where you need to be</p>
                </div>
                <div className="space-y-2">
                  {quickActions.map(({ label, detail, path, icon: Icon }) => (
                    <Link
                      key={path}
                      to={path}
                      className="group flex items-center gap-3 rounded-xl border border-slate-700 bg-white p-3 transition-colors hover:border-emerald-200 hover:bg-emerald-50/50"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-950 text-slate-300 transition-colors group-hover:bg-emerald-100 group-hover:text-emerald-800">
                        <Icon size={18} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-slate-200">{label}</span>
                        <span className="mt-0.5 block text-xs text-slate-400">{detail}</span>
                      </span>
                      <ArrowUpRight size={16} className="text-slate-500 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </Link>
                  ))}
                </div>
              </Card>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
