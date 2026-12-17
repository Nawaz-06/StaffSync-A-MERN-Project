import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, Check, UsersRound } from 'lucide-react';

const AuthLayout = ({ title, description, children, footer }) => {
  return (
    <main className="grid min-h-screen bg-slate-950 p-3 sm:p-5 lg:grid-cols-2">
      <section className="flex min-h-[calc(100vh-1.5rem)] items-center justify-center rounded-[1.75rem] bg-white px-5 py-10 shadow-sm sm:min-h-[calc(100vh-2.5rem)] sm:px-10 lg:px-14">
        <div className="w-full max-w-md">
          <Link to="/login" className="mb-12 inline-flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-white">
              <UsersRound size={19} />
            </span>
            <span className="text-lg font-bold tracking-tight text-slate-100">StaffSync</span>
          </Link>

          <header className="mb-8">
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">People operations, simplified</p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-100">{title}</h1>
            <p className="mt-2 text-sm leading-6 text-slate-400">{description}</p>
          </header>

          {children}
          {footer}
        </div>
      </section>

      <aside className="relative m-2 hidden overflow-hidden rounded-[1.5rem] bg-[#123b31] p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div className="pointer-events-none absolute -right-36 -top-32 h-[32rem] w-[32rem] rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-20 -top-16 h-[24rem] w-[24rem] rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -bottom-48 -left-40 h-[30rem] w-[30rem] rounded-full bg-emerald-400/10 blur-3xl" />

        <div className="relative z-10 flex items-center gap-2 text-sm font-semibold text-emerald-100">
          <span className="h-2 w-2 rounded-full bg-emerald-300" />
          A calmer way to manage work
        </div>

        <div className="relative z-10 mx-auto w-full max-w-lg py-12">
          <p className="text-sm font-medium text-emerald-200">People-first, by design</p>
          <h2 className="mt-4 text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">
            The people behind the work, all in sync.
          </h2>
          <p className="mt-5 max-w-md text-base leading-7 text-emerald-50/75">
            Bring employee information, everyday HR tasks, and team updates into one clear workspace.
          </p>

          <div className="mt-10 rounded-3xl border border-white/15 bg-white/[0.08] p-5 shadow-2xl backdrop-blur-sm">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">Your team, at a glance</p>
                <p className="mt-1 text-xs text-emerald-100/70">A connected view of the workday</p>
              </div>
              <span className="rounded-xl bg-white/10 p-2.5 text-emerald-100">
                <ArrowUpRight size={18} />
              </span>
            </div>
            <div className="space-y-2.5">
              <div className="flex items-center gap-3 rounded-2xl bg-white/[0.08] p-3.5">
                <span className="rounded-xl bg-emerald-300/15 p-2.5 text-emerald-200"><UsersRound size={18} /></span>
                <span className="flex-1 text-sm font-medium">People & teams</span>
                <Check size={17} className="text-emerald-300" />
              </div>
              <div className="flex items-center gap-3 rounded-2xl bg-white/[0.08] p-3.5">
                <span className="rounded-xl bg-emerald-300/15 p-2.5 text-emerald-200"><CalendarDays size={18} /></span>
                <span className="flex-1 text-sm font-medium">Time & leave</span>
                <Check size={17} className="text-emerald-300" />
              </div>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-emerald-100/60">A thoughtful workspace for the moments that keep teams moving.</p>
      </aside>
    </main>
  );
};

export default AuthLayout;
