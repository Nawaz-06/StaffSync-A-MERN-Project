import React, { useCallback, useEffect, useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import leavesApi from '../services/leaveService';
import Table from '../components/Table';
import Button from '../components/Button';
import Input from '../components/Input';
import Select from '../components/Select';
import Textarea from '../components/Textarea';
import Badge from '../components/Badge';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';

const initialForm = { type: 'Annual', startDate: '', endDate: '', reason: '' };
const statusVariant = { Pending: 'warning', Approved: 'success', Rejected: 'danger', Cancelled: 'secondary' };

const Leaves = () => {
  const { user } = useAuth();
  const isEmployee = user?.role === 'Employee';
  const canDecide = ['Admin', 'HR', 'Manager'].includes(user?.role);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(initialForm);
  const [modal, setModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [cancelling, setCancelling] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = isEmployee ? await leavesApi.mine() : await leavesApi.list();
      const data = response.data.data;
      setItems(Array.isArray(data) ? data : data.items);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load leave requests.');
    } finally {
      setLoading(false);
    }
  }, [isEmployee]);
  useEffect(() => { load(); }, [load]);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await leavesApi.create(form);
      setModal(false);
      setForm(initialForm);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not submit leave request.');
    } finally {
      setSaving(false);
    }
  };
  const decide = async (item, status) => {
    setError('');
    try {
      await leavesApi.decide(item._id, { status });
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not update leave request.');
    }
  };
  const cancel = async () => {
    if (!cancelling) return;
    try {
      await leavesApi.cancel(cancelling._id);
      setCancelling(null);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not cancel leave request.');
      setCancelling(null);
    }
  };

  const headers = isEmployee
    ? ['Type', 'Dates', 'Reason', 'Status', 'Action']
    : ['Employee', 'Department', 'Type', 'Dates', 'Reason', 'Status', 'Action'];
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-100">Leave requests</h1>
            <p className="mt-1 text-sm text-slate-400">{isEmployee ? 'Apply for leave and track decisions.' : 'Review leave requests in your authorized scope.'}</p>
          </div>
          {isEmployee && <Button onClick={() => setModal(true)}>Request leave</Button>}
        </div>
        {error && <div role="alert" className="rounded-lg border border-red-800 bg-red-950/30 p-3 text-sm text-red-300">{error}</div>}
        {loading ? <Loader /> : items.length ? (
          <Table headers={headers} data={items} renderRow={(item) => (
            <tr key={item._id} className="text-sm text-slate-300">
              {!isEmployee && <td className="px-6 py-4">{item.employee?.name || 'Unknown'}</td>}
              {!isEmployee && <td className="px-6 py-4">{item.employee?.department?.name || '—'}</td>}
              <td className="px-6 py-4">{item.type}</td>
              <td className="px-6 py-4 whitespace-nowrap">{new Date(item.startDate).toLocaleDateString()} – {new Date(item.endDate).toLocaleDateString()}</td>
              <td className="max-w-xs px-6 py-4">{item.reason}</td>
              <td className="px-6 py-4">
                <Badge variant={statusVariant[item.status] || 'secondary'}>{item.status}</Badge>
                {item.decisionNote && <p className="mt-1 text-xs text-slate-500">{item.decisionNote}</p>}
              </td>
              <td className="px-6 py-4">
                {isEmployee && item.status === 'Pending' && <Button size="sm" variant="outline" onClick={() => setCancelling(item)}>Cancel</Button>}
                {canDecide && item.status === 'Pending' && (
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => decide(item, 'Approved')}>Approve</Button>
                    <Button size="sm" variant="danger" onClick={() => decide(item, 'Rejected')}>Reject</Button>
                  </div>
                )}
              </td>
            </tr>
          )} />
        ) : <EmptyState title="No leave requests" description={isEmployee ? 'Your requests and decisions will appear here.' : 'There are no requests to review right now.'} actionText={isEmployee ? 'Request leave' : undefined} onAction={isEmployee ? () => setModal(true) : undefined} />}

        <Modal isOpen={modal} onClose={() => setModal(false)} title="Request leave">
          <form onSubmit={submit} className="space-y-4">
            <Select label="Leave type" name="type" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })} options={['Annual', 'Sick', 'Personal', 'Unpaid'].map((value) => ({ value, label: value }))} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Start date" type="date" name="startDate" value={form.startDate} onChange={(event) => setForm({ ...form, startDate: event.target.value })} required />
              <Input label="End date" type="date" name="endDate" value={form.endDate} onChange={(event) => setForm({ ...form, endDate: event.target.value })} required min={form.startDate} />
            </div>
            <Textarea label="Reason" name="reason" value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} required maxLength="1000" />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setModal(false)}>Close</Button>
              <Button type="submit" disabled={saving}>{saving ? 'Submitting…' : 'Submit request'}</Button>
            </div>
          </form>
        </Modal>
        <ConfirmDialog
          isOpen={Boolean(cancelling)}
          title="Cancel leave request?"
          message="Only pending requests can be cancelled."
          confirmText="Cancel request"
          onConfirm={cancel}
          onCancel={() => setCancelling(null)}
        />
      </div>
    </DashboardLayout>
  );
};

export default Leaves;
