import React, { useCallback, useEffect, useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import attendanceApi from '../services/attendanceService';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Input from '../components/Input';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';

const Attendance = () => {
  const { user } = useAuth();
  const isEmployee = user?.role === 'Employee';
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [date, setDate] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = isEmployee
        ? await attendanceApi.mine({ limit: 30 })
        : await attendanceApi.list({ limit: 50, date: date || undefined });
      setItems(response.data.data.items);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load attendance.');
    } finally {
      setLoading(false);
    }
  }, [date, isEmployee]);
  useEffect(() => { load(); }, [load]);

  const today = new Date().toISOString().slice(0, 10);
  const todayRecord = items.find((item) => item.date === today);
  const doCheckIn = async () => {
    setWorking(true);
    setError('');
    try {
      await attendanceApi.checkIn();
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not check in.');
    } finally {
      setWorking(false);
    }
  };
  const doCheckOut = async () => {
    setWorking(true);
    setError('');
    try {
      await attendanceApi.checkOut(todayRecord._id);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not check out.');
    } finally {
      setWorking(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-100">Attendance</h1>
            <p className="mt-1 text-sm text-slate-400">{isEmployee ? 'Your check-in and attendance history.' : 'Review attendance for your authorized team.'}</p>
          </div>
          {isEmployee && (
            <div className="flex gap-2">
              <Button onClick={doCheckIn} disabled={working || Boolean(todayRecord)}>Check in</Button>
              <Button variant="outline" onClick={doCheckOut} disabled={working || !todayRecord || Boolean(todayRecord.checkOut)}>Check out</Button>
            </div>
          )}
        </div>
        {error && <div role="alert" className="rounded-lg border border-red-800 bg-red-950/30 p-3 text-sm text-red-300">{error}</div>}
        {!isEmployee && (
          <Input label="Filter by date" type="date" name="date" value={date} onChange={(event) => setDate(event.target.value)} />
        )}
        {loading ? <Loader /> : items.length ? (
          <Table
            headers={isEmployee ? ['Date', 'Check in', 'Check out', 'Status'] : ['Employee', 'Department', 'Date', 'Check in', 'Check out', 'Status']}
            data={items}
            renderRow={(item) => (
              <tr key={item._id} className="text-sm text-slate-300">
                {!isEmployee && <td className="px-6 py-4">{item.employee?.name || 'Unknown'}</td>}
                {!isEmployee && <td className="px-6 py-4">{item.employee?.department?.name || '—'}</td>}
                <td className="px-6 py-4">{item.date}</td>
                <td className="px-6 py-4">{item.checkIn ? new Date(item.checkIn).toLocaleTimeString() : '—'}</td>
                <td className="px-6 py-4">{item.checkOut ? new Date(item.checkOut).toLocaleTimeString() : '—'}</td>
                <td className="px-6 py-4"><Badge variant={item.status === 'Present' ? 'success' : item.status === 'Late' ? 'warning' : 'secondary'}>{item.status}</Badge></td>
              </tr>
            )}
          />
        ) : <EmptyState title="No attendance records" description={isEmployee ? 'Check in to create your first attendance record.' : 'No records match the selected date.'} />}
      </div>
    </DashboardLayout>
  );
};

export default Attendance;
