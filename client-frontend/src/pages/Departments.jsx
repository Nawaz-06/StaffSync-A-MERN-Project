import React, { useEffect, useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import departmentsApi from '../services/departmentService';
import Table from '../components/Table';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Input from '../components/Input';
import Textarea from '../components/Textarea';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';

const initialForm = { name: '', code: '', description: '' };

const Departments = () => {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(initialForm);
  const [editing, setEditing] = useState(null);
  const [modal, setModal] = useState(false);
  const [confirming, setConfirming] = useState(null);
  const [saving, setSaving] = useState(false);
  const canManage = ['Admin', 'HR'].includes(user?.role);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await departmentsApi.list();
      setItems(response.data.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load departments.');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const openForm = (department) => {
    setEditing(department?._id || null);
    setForm(department
      ? { name: department.name, code: department.code, description: department.description || '' }
      : initialForm);
    setModal(true);
  };
  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editing) await departmentsApi.update(editing, form);
      else await departmentsApi.create(form);
      setModal(false);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not save department.');
    } finally {
      setSaving(false);
    }
  };
  const remove = async () => {
    if (!confirming) return;
    try {
      await departmentsApi.remove(confirming._id);
      setConfirming(null);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not remove department.');
      setConfirming(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-100">Departments</h1>
            <p className="mt-1 text-sm text-slate-400">Organization structure and team ownership.</p>
          </div>
          {canManage && <Button onClick={() => openForm(null)}>Add department</Button>}
        </div>
        {error && <div role="alert" className="rounded-lg border border-red-800 bg-red-950/30 p-3 text-sm text-red-300">{error}</div>}
        {loading ? <Loader /> : items.length ? (
          <Table
            headers={canManage ? ['Department', 'Code', 'Manager', 'Status', 'Actions'] : ['Department', 'Code', 'Manager', 'Status']}
            data={items}
            renderRow={(item) => (
              <tr key={item._id} className="text-sm text-slate-300">
                <td className="px-6 py-4">
                  <p className="font-medium text-slate-100">{item.name}</p>
                  {item.description && <p className="mt-1 text-xs text-slate-500">{item.description}</p>}
                </td>
                <td className="px-6 py-4">{item.code}</td>
                <td className="px-6 py-4">{item.manager?.name || 'Not assigned'}</td>
                <td className="px-6 py-4"><Badge variant={item.isActive ? 'success' : 'secondary'}>{item.isActive ? 'Active' : 'Inactive'}</Badge></td>
                {canManage && (
                  <td className="px-6 py-4">
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => openForm(item)}>Edit</Button>
                      <Button size="sm" variant="danger" onClick={() => setConfirming(item)}>Remove</Button>
                    </div>
                  </td>
                )}
              </tr>
            )}
          />
        ) : <EmptyState title="No departments" description="Create a department before adding employee records." actionText={canManage ? 'Add department' : undefined} onAction={canManage ? () => openForm(null) : undefined} />}

        <Modal isOpen={modal} onClose={() => setModal(false)} title={editing ? 'Edit department' : 'Create department'}>
          <form onSubmit={submit} className="space-y-4">
            <Input label="Department name" name="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
            <Input label="Short code" name="code" value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })} maxLength="12" required />
            <Textarea label="Description" name="description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} rows={3} />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setModal(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save department'}</Button>
            </div>
          </form>
        </Modal>
        <ConfirmDialog
          isOpen={Boolean(confirming)}
          title="Remove department?"
          message="Departments with employees assigned are deactivated so employee history remains intact."
          onConfirm={remove}
          onCancel={() => setConfirming(null)}
        />
      </div>
    </DashboardLayout>
  );
};

export default Departments;
