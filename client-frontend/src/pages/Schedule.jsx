import React, { useCallback, useEffect, useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import schedulesApi from '../services/scheduleService';
import employeesApi from '../services/employeeService';
import Table from '../components/Table';
import Button from '../components/Button';
import Input from '../components/Input';
import Select from '../components/Select';
import Modal from '../components/Modal';
import Badge from '../components/Badge';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';

const initialShift = { name: '', startTime: '09:00', endTime: '17:00', days: '1,2,3,4,5' };
const initialAssignment = { employee: '', shift: '', startDate: '', endDate: '' };

const Schedule = () => {
  const { user } = useAuth();
  const isEmployee = user?.role === 'Employee';
  const canAssign = ['Admin', 'HR', 'Manager'].includes(user?.role);
  const canManageShifts = ['Admin', 'HR'].includes(user?.role);
  const [shifts, setShifts] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState('');
  const [shiftForm, setShiftForm] = useState(initialShift);
  const [assignmentForm, setAssignmentForm] = useState(initialAssignment);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [shiftResponse, scheduleResponse] = await Promise.all([
        schedulesApi.shifts(),
        isEmployee ? schedulesApi.mine() : schedulesApi.list()
      ]);
      setShifts(shiftResponse.data.data);
      setAssignments(scheduleResponse.data.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load schedules.');
    } finally {
      setLoading(false);
    }
  }, [isEmployee]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!canAssign) return;
    employeesApi.list({ limit: 100 })
      .then((response) => setEmployees(response.data.data.items.filter((item) => item.status === 'Active')))
      .catch((requestError) => setError(requestError.response?.data?.message || 'Could not load employees.'));
  }, [canAssign]);

  const submitShift = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await schedulesApi.createShift({
        name: shiftForm.name,
        startTime: shiftForm.startTime,
        endTime: shiftForm.endTime,
        daysOfWeek: shiftForm.days.split(',').map((day) => Number(day.trim())).filter(Number.isInteger)
      });
      setModal('');
      setShiftForm(initialShift);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not create shift.');
    } finally {
      setSaving(false);
    }
  };
  const submitAssignment = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await schedulesApi.assign({
        ...assignmentForm,
        endDate: assignmentForm.endDate || null
      });
      setModal('');
      setAssignmentForm(initialAssignment);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not assign schedule.');
    } finally {
      setSaving(false);
    }
  };
  const deactivateShift = async (shift) => {
    try {
      await schedulesApi.removeShift(shift._id);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not deactivate shift.');
    }
  };
  const removeAssignment = async (assignment) => {
    try {
      await schedulesApi.remove(assignment._id);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not remove schedule.');
    }
  };
  const shiftOptions = shifts.filter((shift) => shift.isActive).map((shift) => ({
    value: shift._id,
    label: `${shift.name} (${shift.startTime}–${shift.endTime})`
  }));

  return (
    <DashboardLayout>
      <div className="space-y-7">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-100">Work schedules</h1>
            <p className="mt-1 text-sm text-slate-400">{isEmployee ? 'Your assigned work shifts.' : 'Manage shifts and employee assignments.'}</p>
          </div>
          <div className="flex gap-2">
            {canManageShifts && <Button variant="outline" onClick={() => setModal('shift')}>Create shift</Button>}
            {canAssign && <Button onClick={() => setModal('assignment')}>Assign schedule</Button>}
          </div>
        </div>
        {error && <div role="alert" className="rounded-lg border border-red-800 bg-red-950/30 p-3 text-sm text-red-300">{error}</div>}
        {loading ? <Loader /> : (
          <>
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-slate-100">Shift templates</h2>
              {shifts.length ? (
                <Table headers={canManageShifts ? ['Shift', 'Hours', 'Working days', 'Department', 'Status', 'Action'] : ['Shift', 'Hours', 'Working days', 'Department', 'Status']} data={shifts} renderRow={(shift) => (
                  <tr key={shift._id} className="text-sm text-slate-300">
                    <td className="px-6 py-4">{shift.name}</td>
                    <td className="px-6 py-4">{shift.startTime}–{shift.endTime}</td>
                    <td className="px-6 py-4">{shift.daysOfWeek.map((day) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][day]).join(', ')}</td>
                    <td className="px-6 py-4">{shift.department?.name || 'All departments'}</td>
                    <td className="px-6 py-4"><Badge variant={shift.isActive ? 'success' : 'secondary'}>{shift.isActive ? 'Active' : 'Inactive'}</Badge></td>
                    {canManageShifts && <td className="px-6 py-4">{shift.isActive && <Button size="sm" variant="danger" onClick={() => deactivateShift(shift)}>Deactivate</Button>}</td>}
                  </tr>
                )} />
              ) : <EmptyState title="No shift templates" description={canManageShifts ? 'Create a shift template before assigning schedules.' : 'No shifts are available.'} />}
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-slate-100">Assignments</h2>
              {assignments.length ? (
                <Table headers={canAssign ? ['Employee', 'Shift', 'Start', 'End', 'Action'] : ['Shift', 'Start', 'End']} data={assignments} renderRow={(item) => (
                  <tr key={item._id} className="text-sm text-slate-300">
                    {canAssign && <td className="px-6 py-4">{item.employee?.name || 'Employee'}</td>}
                    <td className="px-6 py-4">{item.shift?.name || 'Shift'} ({item.shift?.startTime}–{item.shift?.endTime})</td>
                    <td className="px-6 py-4">{new Date(item.startDate).toLocaleDateString()}</td>
                    <td className="px-6 py-4">{item.endDate ? new Date(item.endDate).toLocaleDateString() : 'Ongoing'}</td>
                    {canAssign && <td className="px-6 py-4"><Button size="sm" variant="danger" onClick={() => removeAssignment(item)}>Remove</Button></td>}
                  </tr>
                )} />
              ) : <EmptyState title="No schedule assignments" description="New assignments will appear here." />}
            </section>
          </>
        )}

        <Modal isOpen={modal === 'shift'} onClose={() => setModal('')} title="Create shift">
          <form onSubmit={submitShift} className="space-y-4">
            <Input label="Shift name" value={shiftForm.name} onChange={(event) => setShiftForm({ ...shiftForm, name: event.target.value })} required />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Start time" type="time" value={shiftForm.startTime} onChange={(event) => setShiftForm({ ...shiftForm, startTime: event.target.value })} required />
              <Input label="End time" type="time" value={shiftForm.endTime} onChange={(event) => setShiftForm({ ...shiftForm, endTime: event.target.value })} required />
            </div>
            <Input label="Days of week (0=Sun, comma separated)" value={shiftForm.days} onChange={(event) => setShiftForm({ ...shiftForm, days: event.target.value })} required />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setModal('')}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Create shift'}</Button>
            </div>
          </form>
        </Modal>
        <Modal isOpen={modal === 'assignment'} onClose={() => setModal('')} title="Assign work schedule">
          <form onSubmit={submitAssignment} className="space-y-4">
            <Select label="Employee" value={assignmentForm.employee} onChange={(event) => setAssignmentForm({ ...assignmentForm, employee: event.target.value })} options={employees.map((employee) => ({ value: employee._id, label: `${employee.name} (${employee.employeeId})` }))} required />
            <Select label="Shift" value={assignmentForm.shift} onChange={(event) => setAssignmentForm({ ...assignmentForm, shift: event.target.value })} options={shiftOptions} required />
            <Input label="Start date" type="date" value={assignmentForm.startDate} onChange={(event) => setAssignmentForm({ ...assignmentForm, startDate: event.target.value })} required />
            <Input label="End date (optional)" type="date" min={assignmentForm.startDate} value={assignmentForm.endDate} onChange={(event) => setAssignmentForm({ ...assignmentForm, endDate: event.target.value })} />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setModal('')}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Assign'}</Button>
            </div>
          </form>
        </Modal>
      </div>
    </DashboardLayout>
  );
};

export default Schedule;
