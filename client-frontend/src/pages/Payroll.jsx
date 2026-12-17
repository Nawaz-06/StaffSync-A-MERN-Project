import React, { useCallback, useEffect, useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import payrollApi from '../services/payrollService';
import employeeApi from '../services/employeeService';
import Table from '../components/Table';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Modal from '../components/Modal';
import Input from '../components/Input';
import Select from '../components/Select';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';

const initialForm = { employee: '', periodStart: '', periodEnd: '', basePay: '', allowances: '0', deductions: '0' };

const Payroll = () => {
  const { user } = useAuth();
  const ownView = user?.role === 'Employee';
  const [items, setItems] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(initialForm);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = ownView ? await payrollApi.mine() : await payrollApi.list({ limit: 100 });
      const data = response.data.data;
      setItems(Array.isArray(data) ? data : data.items);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load payroll records.');
    } finally {
      setLoading(false);
    }
  }, [ownView]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (ownView) return;
    employeeApi.list({ limit: 100 })
      .then((response) => setEmployees(response.data.data.items.filter((item) => item.status === 'Active')))
      .catch((requestError) => setError(requestError.response?.data?.message || 'Could not load employees.'));
  }, [ownView]);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await payrollApi.create({
        ...form,
        basePay: Number(form.basePay),
        allowances: Number(form.allowances),
        deductions: Number(form.deductions),
        status: 'Published'
      });
      setForm(initialForm);
      setModal(false);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not create payroll record.');
    } finally {
      setSaving(false);
    }
  };
  const markPaid = async (record) => {
    setError('');
    try {
      await payrollApi.markPaid(record._id);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not mark payroll as paid.');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-100">{ownView ? 'My payroll' : 'Payroll management'}</h1>
            <p className="mt-1 text-sm text-slate-400">{ownView ? 'Published salary records for your account.' : 'Create salary records and track mock payment status.'}</p>
          </div>
          {!ownView && <Button onClick={() => setModal(true)}>Create payroll</Button>}
        </div>
        {error && <div role="alert" className="rounded-lg border border-red-800 bg-red-950/30 p-3 text-sm text-red-300">{error}</div>}
        {loading ? <Loader /> : items.length ? (
          <Table
            headers={ownView ? ['Pay period', 'Base pay', 'Allowances', 'Deductions', 'Net pay', 'Status'] : ['Employee', 'Pay period', 'Net pay', 'Status', 'Reference', 'Action']}
            data={items}
            renderRow={(item) => (
              <tr key={item._id} className="text-sm text-slate-300">
                {!ownView && <td className="px-6 py-4">{item.employee?.name || 'Unknown'}</td>}
                <td className="px-6 py-4 whitespace-nowrap">{new Date(item.periodStart).toLocaleDateString()} – {new Date(item.periodEnd).toLocaleDateString()}</td>
                {ownView && <td className="px-6 py-4">{Number(item.basePay).toLocaleString()}</td>}
                {ownView && <td className="px-6 py-4">{Number(item.allowances).toLocaleString()}</td>}
                {ownView && <td className="px-6 py-4">{Number(item.deductions).toLocaleString()}</td>}
                <td className="px-6 py-4 font-semibold text-slate-100">{Number(item.netPay).toLocaleString()}</td>
                <td className="px-6 py-4"><Badge variant={item.status === 'Paid' ? 'success' : item.status === 'Published' ? 'info' : 'secondary'}>{item.status}</Badge></td>
                {!ownView && <td className="px-6 py-4">{item.paymentReference || '—'}</td>}
                {!ownView && <td className="px-6 py-4">{item.status !== 'Paid' && <Button size="sm" onClick={() => markPaid(item)}>Mark paid</Button>}</td>}
              </tr>
            )}
          />
        ) : <EmptyState title="No payroll records" description={ownView ? 'Published salary statements will appear here.' : 'Create a payroll record to get started.'} actionText={!ownView ? 'Create payroll' : undefined} onAction={!ownView ? () => setModal(true) : undefined} />}

        <Modal isOpen={modal} onClose={() => setModal(false)} title="Create payroll record" size="lg">
          <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
            <Select label="Employee" name="employee" value={form.employee} onChange={(event) => {
              const selected = employees.find((item) => item._id === event.target.value);
              setForm({ ...form, employee: event.target.value, basePay: selected?.salary ?? '' });
            }} required options={employees.map((item) => ({ value: item._id, label: `${item.name} (${item.employeeId})` }))} />
            <Input label="Base pay" type="number" name="basePay" min="0" step="0.01" value={form.basePay} onChange={(event) => setForm({ ...form, basePay: event.target.value })} required />
            <Input label="Period start" type="date" name="periodStart" value={form.periodStart} onChange={(event) => setForm({ ...form, periodStart: event.target.value })} required />
            <Input label="Period end" type="date" name="periodEnd" min={form.periodStart} value={form.periodEnd} onChange={(event) => setForm({ ...form, periodEnd: event.target.value })} required />
            <Input label="Allowances" type="number" name="allowances" min="0" step="0.01" value={form.allowances} onChange={(event) => setForm({ ...form, allowances: event.target.value })} />
            <Input label="Deductions" type="number" name="deductions" min="0" step="0.01" value={form.deductions} onChange={(event) => setForm({ ...form, deductions: event.target.value })} />
            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setModal(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Publish record'}</Button>
            </div>
          </form>
        </Modal>
      </div>
    </DashboardLayout>
  );
};

export default Payroll;
