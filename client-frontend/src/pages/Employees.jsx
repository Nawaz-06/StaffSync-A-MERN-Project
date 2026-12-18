import React, { useCallback, useEffect, useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import Button from '../components/Button';
import Input from '../components/Input';
import Select from '../components/Select';
import Table from '../components/Table';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Badge from '../components/Badge';
import SearchBar from '../components/SearchBar';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { useAuth } from '../context/AuthContext';
import employeesApi from '../services/employeeService';
import departmentsApi from '../services/departmentService';
import usersApi from '../services/userService';

const emptyForm = {
  employeeId: '', name: '', email: '', password: '', department: '',
  position: '', salary: '', status: 'Active'
};

const Employees = () => {
  const { user } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [promoting, setPromoting] = useState(null);
  const [promotingInProgress, setPromotingInProgress] = useState(false);

  const canManage = ['Admin', 'HR'].includes(user?.role);
  const canDelete = user?.role === 'Admin';
  const canPromote = user?.role === 'Admin';

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await employeesApi.list({
        page,
        limit: 10,
        search: search || undefined,
        status: canManage && status ? status : undefined
      });
      const data = response.data.data;
      setEmployees(data.items);
      setPages(data.pages || 1);
      setTotal(data.total);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load employees.');
    } finally {
      setLoading(false);
    }
  }, [canManage, page, search, status]);

  useEffect(() => { loadEmployees(); }, [loadEmployees]);
  useEffect(() => {
    if (!canManage) return;
    departmentsApi.list()
      .then((response) => setDepartments(response.data.data.filter((department) => department.isActive)))
      .catch((requestError) => setError(requestError.response?.data?.message || 'Could not load departments.'));
  }, [canManage]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (employee) => {
    setEditing(employee._id);
    setForm({
      ...emptyForm,
      employeeId: employee.employeeId,
      name: employee.name,
      email: employee.email,
      department: employee.department?._id || '',
      position: employee.position,
      salary: employee.salary ?? '',
      status: employee.status
    });
    setModalOpen(true);
  };

  const handleChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const data = { ...form, salary: Number(form.salary) };
      if (editing) {
        delete data.password;
        await employeesApi.update(editing, data);
      } else {
        await employeesApi.create(data);
      }
      setModalOpen(false);
      await loadEmployees();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not save employee.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await employeesApi.remove(deleting._id);
      setDeleting(null);
      await loadEmployees();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not deactivate employee.');
      setDeleting(null);
    }
  };

  const promoteToHR = async () => {
    if (!promoting?.user?._id) return;
    setPromotingInProgress(true);
    setError('');
    try {
      await usersApi.update(promoting.user._id, { role: 'HR' });
      setPromoting(null);
      await loadEmployees();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not promote employee to HR.');
      setPromoting(null);
    } finally {
      setPromotingInProgress(false);
    }
  };

  const headers = ['Employee ID', 'Name', 'Department', 'Position', 'Status'];
  if (canManage) headers.push('Salary');
  if (canManage) headers.push('Actions');

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-100">{user?.role === 'Manager' ? 'My Team' : 'Employee Directory'}</h1>
            <p className="mt-1 text-sm text-slate-400">{total} employee record(s)</p>
          </div>
          {canManage && <Button onClick={openCreate}>Add employee</Button>}
        </div>

        {error && <div role="alert" className="rounded-lg border border-red-800 bg-red-950/30 p-3 text-sm text-red-300">{error}</div>}
        <div className="flex flex-col gap-3 sm:flex-row">
          <SearchBar value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search name, email or employee ID" />
          {canManage && (
            <Select
              aria-label="Filter by status"
              name="status"
              value={status}
              onChange={(event) => { setStatus(event.target.value); setPage(1); }}
              placeholder="All statuses"
              options={[{ value: 'Active', label: 'Active' }, { value: 'Inactive', label: 'Inactive' }]}
            />
          )}
        </div>

        {loading ? <Loader /> : employees.length === 0 ? (
          <EmptyState title="No employees found" description="Change your search or add an employee to get started." actionText={canManage ? 'Add employee' : undefined} onAction={canManage ? openCreate : undefined} />
        ) : (
          <>
            <Table
              headers={headers}
              data={employees}
              renderRow={(employee) => (
                <tr key={employee._id} className="text-sm text-slate-300">
                  <td className="px-6 py-4">{employee.employeeId}</td>
                  <td className="px-6 py-4">
                    <div className="font-medium text-slate-100">{employee.name}</div>
                    <div className="text-xs text-slate-500">{employee.email}</div>
                  </td>
                  <td className="px-6 py-4">{employee.department?.name || 'Unassigned'}</td>
                  <td className="px-6 py-4">{employee.position}</td>
                  <td className="px-6 py-4"><Badge variant={employee.status === 'Active' ? 'success' : 'secondary'}>{employee.status}</Badge></td>
                  {canManage && <td className="px-6 py-4">{Number(employee.salary).toLocaleString()}</td>}
                  {canManage && (
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => openEdit(employee)}>Edit</Button>
                        {canPromote && employee.user?.role === 'Employee' && (
                          <Button size="sm" variant="outline" onClick={() => setPromoting(employee)}>Promote to HR</Button>
                        )}
                        {canDelete && <Button size="sm" variant="danger" onClick={() => setDeleting(employee)}>Deactivate</Button>}
                      </div>
                    </td>
                  )}
                </tr>
              )}
            />
            <Pagination currentPage={page} totalPages={pages} onPageChange={setPage} />
          </>
        )}

        <Modal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editing ? 'Edit employee' : 'Add employee'}
          size="lg"
        >
          <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2">
            <Input label="Employee ID" name="employeeId" value={form.employeeId} onChange={handleChange} required />
            <Input label="Full name" name="name" value={form.name} onChange={handleChange} required />
            <Input label="Email" type="email" name="email" value={form.email} onChange={handleChange} required />
            {!editing && <Input label="Temporary password" type="password" name="password" value={form.password} onChange={handleChange} minLength="6" required />}
            <Select label="Department" name="department" value={form.department} onChange={handleChange} required options={departments.map((item) => ({ value: item._id, label: item.name }))} />
            <Input label="Position" name="position" value={form.position} onChange={handleChange} required />
            <Input label="Salary" type="number" name="salary" value={form.salary} onChange={handleChange} min="0" step="0.01" required />
            <Select label="Status" name="status" value={form.status} onChange={handleChange} options={[{ value: 'Active', label: 'Active' }, { value: 'Inactive', label: 'Inactive' }]} />
            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save employee'}</Button>
            </div>
          </form>
        </Modal>
        <ConfirmDialog
          isOpen={Boolean(deleting)}
          title="Deactivate employee?"
          message={`This will deactivate ${deleting?.name}'s account and preserve their historical records.`}
          confirmText="Deactivate"
          onConfirm={handleDelete}
          onCancel={() => setDeleting(null)}
        />
        <ConfirmDialog
          isOpen={Boolean(promoting)}
          title="Promote employee to HR?"
          message={`${promoting?.name} will receive HR access while remaining below Admin-level access.`}
          confirmText={promotingInProgress ? 'Promoting…' : 'Promote to HR'}
          onConfirm={promoteToHR}
          onCancel={() => setPromoting(null)}
        />
      </div>
    </DashboardLayout>
  );
};

export default Employees;
