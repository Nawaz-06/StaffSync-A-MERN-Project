import React, { useCallback, useEffect, useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import usersApi from '../services/userService';
import Table from '../components/Table';
import Button from '../components/Button';
import Input from '../components/Input';
import Select from '../components/Select';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Badge from '../components/Badge';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import SearchBar from '../components/SearchBar';
import Pagination from '../components/Pagination';

const initialForm = { name: '', email: '', password: '', role: 'User' };

const UserManagement = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [deactivating, setDeactivating] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await usersApi.list({ page, limit: 10, search: search || undefined });
      setItems(response.data.data.items);
      setPages(response.data.data.pages || 1);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load users.');
    } finally {
      setLoading(false);
    }
  }, [page, search]);
  useEffect(() => { load(); }, [load]);

  const openNew = () => {
    setEditing(null);
    setForm(initialForm);
    setModal(true);
  };
  const openEdit = (user) => {
    setEditing(user._id);
    setForm({ name: user.name, email: user.email, password: '', role: user.role });
    setModal(true);
  };
  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editing) {
        const data = { name: form.name, email: form.email, role: form.role };
        if (form.password) data.password = form.password;
        await usersApi.update(editing, data);
      } else {
        await usersApi.create(form);
      }
      setModal(false);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not save user.');
    } finally {
      setSaving(false);
    }
  };
  const deactivate = async () => {
    if (!deactivating) return;
    try {
      await usersApi.deactivate(deactivating._id);
      setDeactivating(null);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not deactivate user.');
      setDeactivating(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-100">User management</h1>
            <p className="mt-1 text-sm text-slate-400">Manage access roles. Administrator accounts are created by the seed script.</p>
          </div>
          <Button onClick={openNew}>Add user</Button>
        </div>
        {error && <div role="alert" className="rounded-lg border border-red-800 bg-red-950/30 p-3 text-sm text-red-300">{error}</div>}
        <SearchBar value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search name or email" />
        {loading ? <Loader /> : items.length ? (
          <>
            <Table headers={['Name', 'Email', 'Role', 'Status', 'Actions']} data={items} renderRow={(user) => (
              <tr key={user._id} className="text-sm text-slate-300">
                <td className="px-6 py-4 font-medium text-slate-100">{user.name}</td>
                <td className="px-6 py-4">{user.email}</td>
                <td className="px-6 py-4"><Badge variant={user.role === 'Admin' ? 'primary' : 'info'}>{user.role}</Badge></td>
                <td className="px-6 py-4"><Badge variant={user.isActive ? 'success' : 'secondary'}>{user.isActive ? 'Active' : 'Inactive'}</Badge></td>
                <td className="px-6 py-4">
                  <div className="flex gap-2">
                    {user.role !== 'Admin' && <Button size="sm" variant="outline" onClick={() => openEdit(user)}>Edit</Button>}
                    {user.role !== 'Admin' && user.isActive && <Button size="sm" variant="danger" onClick={() => setDeactivating(user)}>Deactivate</Button>}
                  </div>
                </td>
              </tr>
            )} />
            <Pagination currentPage={page} totalPages={pages} onPageChange={setPage} />
          </>
        ) : <EmptyState title="No users found" description="Create an account or update your search." actionText="Add user" onAction={openNew} />}

        <Modal isOpen={modal} onClose={() => setModal(false)} title={editing ? 'Edit user' : 'Create user'}>
          <form onSubmit={submit} className="space-y-4">
            <Input label="Name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
            <Input label="Email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
            <Input
              label={editing ? 'New password (leave blank to keep current)' : 'Temporary password'}
              type="password"
              minLength="6"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              required={!editing}
            />
            <Select
              label="Role"
              value={form.role}
              onChange={(event) => setForm({ ...form, role: event.target.value })}
              options={['User', 'HR', 'Manager', ...(editing && form.role === 'Employee' ? ['Employee'] : [])].map((role) => ({ value: role, label: role }))}
            />
            <p className="text-xs text-slate-500">Create employee records from Employee Directory so login accounts are linked to HR data.</p>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setModal(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save user'}</Button>
            </div>
          </form>
        </Modal>
        <ConfirmDialog
          isOpen={Boolean(deactivating)}
          title="Deactivate user?"
          message={`This will block ${deactivating?.email} from signing in.`}
          confirmText="Deactivate"
          onConfirm={deactivate}
          onCancel={() => setDeactivating(null)}
        />
      </div>
    </DashboardLayout>
  );
};

export default UserManagement;
