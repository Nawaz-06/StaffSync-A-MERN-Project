import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  User,
  Users,
  CalendarCheck,
  CalendarDays,
  Building2,
  Banknote,
  ClipboardCheck,
  Megaphone,
  BarChart3,
  Bell,
  UserCog
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Sidebar = ({ isOpen, onNavigate }) => {
  const { user } = useAuth();

  const roleLinks = {
    Admin: [
      ['Dashboard', '/admin/dashboard', LayoutDashboard], ['Employees', '/employees', Users],
      ['Departments', '/departments', Building2], ['Attendance', '/attendance', CalendarCheck],
      ['Leave', '/leaves', CalendarDays], ['Payroll', '/payroll', Banknote],
      ['Schedule', '/schedule', CalendarDays], ['Performance', '/performance', ClipboardCheck],
      ['Announcements', '/announcements', Megaphone], ['Reports', '/reports', BarChart3],
      ['Users', '/admin/users', UserCog], ['Notifications', '/notifications', Bell],
      ['Profile', '/profile', User]
    ],
    HR: [
      ['Dashboard', '/hr/dashboard', LayoutDashboard], ['Employees', '/employees', Users],
      ['Departments', '/departments', Building2], ['Attendance', '/attendance', CalendarCheck],
      ['Leave', '/leaves', CalendarDays], ['Payroll', '/payroll', Banknote],
      ['Schedule', '/schedule', CalendarDays], ['Performance', '/performance', ClipboardCheck],
      ['Announcements', '/announcements', Megaphone], ['Reports', '/reports', BarChart3],
      ['Notifications', '/notifications', Bell], ['Profile', '/profile', User]
    ],
    Manager: [
      ['Dashboard', '/manager/dashboard', LayoutDashboard], ['Team', '/employees', Users],
      ['Attendance', '/attendance', CalendarCheck], ['Leave', '/leaves', CalendarDays],
      ['Schedule', '/schedule', CalendarDays], ['Performance', '/performance', ClipboardCheck],
      ['Announcements', '/announcements', Megaphone], ['Reports', '/reports', BarChart3],
      ['Notifications', '/notifications', Bell], ['Profile', '/profile', User]
    ],
    Employee: [
      ['Dashboard', '/employee/dashboard', LayoutDashboard], ['Profile', '/profile', User],
      ['Attendance', '/attendance', CalendarCheck], ['Leave', '/leaves', CalendarDays],
      ['My Payroll', '/my-payroll', Banknote], ['Schedule', '/schedule', CalendarDays],
      ['Performance', '/performance', ClipboardCheck], ['Announcements', '/announcements', Megaphone],
      ['Notifications', '/notifications', Bell]
    ],
    User: [
      ['Dashboard', '/user/dashboard', LayoutDashboard], ['Employees', '/employees', Users],
      ['Announcements', '/announcements', Megaphone], ['Notifications', '/notifications', Bell],
      ['Profile', '/profile', User]
    ]
  };
  const links = (roleLinks[user?.role] || []).map(([name, path, icon]) => ({ name, path, icon }));

  return (
    <aside
      className={`fixed left-0 top-16 z-30 h-[calc(100vh-4rem)] w-64 overflow-y-auto border-r border-slate-700 bg-white transition-transform duration-300 md:sticky md:translate-x-0 ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div className="flex h-full flex-col justify-between px-4 py-6">
        <div>
          <div>
            <span className="mb-3 block px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
              Workspace
            </span>

            <nav aria-label="Workspace navigation" className="space-y-1">
              {links.map((link) => {
                const Icon = link.icon;

                return (
                  <NavLink
                    key={link.path}
                    to={link.path}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-200 ${
                        isActive
                          ? 'bg-emerald-50 font-semibold text-emerald-800'
                          : 'font-medium text-slate-400 hover:bg-slate-950 hover:text-slate-200'
                      }`
                    }
                  >
                    <Icon size={17} strokeWidth={1.9} />
                    <span>{link.name}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>

        </div>

        {user && (
          <div className="border-t border-slate-700 pt-4">
            <div className="rounded-2xl bg-slate-950 p-3">
              <p className="truncate text-xs font-semibold text-slate-200">{user.name}</p>
              <p className="mt-1 truncate text-[11px] text-slate-400">{user.email}</p>
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-emerald-800">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {user.role} access
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;