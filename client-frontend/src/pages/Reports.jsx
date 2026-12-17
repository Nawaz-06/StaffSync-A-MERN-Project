import React, { useEffect, useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import reportsApi from '../services/reportService';
import Card from '../components/Card';
import Table from '../components/Table';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';

const Reports = () => {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [payroll, setPayroll] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const canViewPayroll = ['Admin', 'HR'].includes(user?.role);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const requests = [
          reportsApi.summary(),
          reportsApi.attendance(),
          reportsApi.leaves()
        ];
        if (canViewPayroll) requests.push(reportsApi.payroll());
        const responses = await Promise.all(requests);
        if (active) {
          setSummary(responses[0].data.data);
          setAttendance(responses[1].data.data);
          setLeaves(responses[2].data.data);
          if (canViewPayroll) setPayroll(responses[3].data.data);
        }
      } catch (requestError) {
        if (active) setError(requestError.response?.data?.message || 'Could not load reports.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [canViewPayroll]);

  return (
    <DashboardLayout>
      <div className="space-y-7">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Organizational reports</h1>
          <p className="mt-1 text-sm text-slate-400">{user?.role === 'Manager' ? 'Reporting for your team.' : 'High-level HR and workforce summaries.'}</p>
        </div>
        {error && <div role="alert" className="rounded-lg border border-red-800 bg-red-950/30 p-3 text-sm text-red-300">{error}</div>}
        {loading ? <Loader /> : summary ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                ['Employees', summary.employees],
                ['Active employees', summary.activeEmployees],
                ['Attendance today', summary.attendanceToday],
                ['Pending leave requests', summary.pendingLeaves]
              ].map(([label, value]) => (
                <Card key={label}>
                  <p className="text-sm text-slate-400">{label}</p>
                  <p className="mt-2 text-3xl font-bold text-slate-100">{value}</p>
                </Card>
              ))}
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
              <section className="space-y-3">
                <h2 className="text-lg font-semibold text-slate-100">Attendance by status</h2>
                {attendance.length ? <Table headers={['Status', 'Records']} data={attendance} renderRow={(row) => (
                  <tr key={row._id} className="text-sm text-slate-300"><td className="px-6 py-4">{row._id}</td><td className="px-6 py-4">{row.count}</td></tr>
                )} /> : <EmptyState title="No attendance data" description="Attendance summaries will appear here." />}
              </section>
              <section className="space-y-3">
                <h2 className="text-lg font-semibold text-slate-100">Leave requests by status</h2>
                {leaves.length ? <Table headers={['Status', 'Requests']} data={leaves} renderRow={(row) => (
                  <tr key={row._id} className="text-sm text-slate-300"><td className="px-6 py-4">{row._id}</td><td className="px-6 py-4">{row.count}</td></tr>
                )} /> : <EmptyState title="No leave data" description="Leave summaries will appear here." />}
              </section>
            </div>
            {canViewPayroll && (
              <section className="space-y-3">
                <h2 className="text-lg font-semibold text-slate-100">Payroll totals by status</h2>
                {payroll.length ? <Table headers={['Status', 'Records', 'Total net pay']} data={payroll} renderRow={(row) => (
                  <tr key={row._id} className="text-sm text-slate-300">
                    <td className="px-6 py-4">{row._id}</td>
                    <td className="px-6 py-4">{row.records}</td>
                    <td className="px-6 py-4">{Number(row.totalNetPay).toLocaleString()}</td>
                  </tr>
                )} /> : <EmptyState title="No payroll data" description="Published payroll summaries will appear here." />}
              </section>
            )}
          </>
        ) : <EmptyState title="Reports unavailable" description="The report summary did not return data." />}
      </div>
    </DashboardLayout>
  );
};

export default Reports;
