import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogOut, Menu, Bell, UsersRound } from 'lucide-react';
import Button from './Button';

const Navbar = ({ onToggleSidebar }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = user?.name
    ?.split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <nav className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-slate-700 bg-white/95 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        {user && (
          <button
            onClick={onToggleSidebar}
            aria-label="Toggle navigation"
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100 md:hidden"
          >
            <Menu size={20} />
          </button>
        )}
        <Link to="/dashboard" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm">
            <UsersRound size={18} strokeWidth={2.2} />
          </span>
          <span className="text-[17px] font-bold tracking-tight text-slate-100">StaffSync</span>
        </Link>
      </div>

      <div className="flex items-center gap-2 sm:gap-4">
        {user ? (
          <>
            <Link
              to="/notifications"
              aria-label="Notifications"
              className="relative rounded-xl p-2.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-emerald-700"
            >
              <Bell size={18} />
            </Link>
            <Link
              to="/profile"
              className="flex items-center gap-2.5 rounded-xl py-1 pl-1 pr-2 transition-colors hover:bg-slate-950"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800 ring-1 ring-emerald-200">
                {initials}
              </div>
              <span className="hidden text-left sm:block">
                <span className="block text-sm font-semibold leading-4 text-slate-100">{user.name}</span>
                <span className="mt-1 block text-[11px] leading-3 text-slate-400">{user.role}</span>
              </span>
            </Link>
            <Button variant="outline" size="sm" onClick={handleLogout} className="flex items-center gap-1.5">
              <LogOut size={14} />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </>
        ) : (
          <div className="flex items-center gap-4">
            <Link to="/login" className="text-sm font-medium text-slate-300 transition-colors hover:text-emerald-700">
              Login
            </Link>
            <Link to="/register">
              <Button size="sm">Register</Button>
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
