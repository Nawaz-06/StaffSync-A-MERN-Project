import React, { useCallback, useEffect, useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import performanceApi from '../services/performanceService';
import employeesApi from '../services/employeeService';
import Table from '../components/Table';
import Button from '../components/Button';
import Input from '../components/Input';
import Textarea from '../components/Textarea';
import Select from '../components/Select';
import Modal from '../components/Modal';
import Badge from '../components/Badge';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';

const initialForm = {
  employee: '', periodStart: '', periodEnd: '',
  communication: '3', teamwork: '3', quality: '3', reliability: '3',
  comments: '', goals: ''
};

const Performance = () => {
  const { user } = useAuth();
  const isEmployee = user?.role === 'Employee';
  const [reviews, setReviews] = useState([]);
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
      const response = isEmployee ? await performanceApi.mine() : await performanceApi.list();
      setReviews(response.data.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load performance reviews.');
    } finally {
      setLoading(false);
    }
  }, [isEmployee]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (isEmployee) return;
    employeesApi.list({ limit: 100 })
      .then((response) => setEmployees(response.data.data.items.filter((item) => item.status === 'Active')))
      .catch((requestError) => setError(requestError.response?.data?.message || 'Could not load employees.'));
  }, [isEmployee]);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const { communication, teamwork, quality, reliability, ...fields } = form;
      await performanceApi.create({
        ...fields,
        ratings: {
          communication: Number(communication),
          teamwork: Number(teamwork),
          quality: Number(quality),
          reliability: Number(reliability)
        }
      });
      setModal(false);
      setForm(initialForm);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not create review.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-100">{isEmployee ? 'My performance' : 'Performance reviews'}</h1>
            <p className="mt-1 text-sm text-slate-400">{isEmployee ? 'Published feedback and development goals.' : 'Reviews for your authorized organization or team.'}</p>
          </div>
          {!isEmployee && <Button onClick={() => setModal(true)}>Create review</Button>}
        </div>
        {error && <div role="alert" className="rounded-lg border border-red-800 bg-red-950/30 p-3 text-sm text-red-300">{error}</div>}
        {loading ? <Loader /> : reviews.length ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {reviews.map((review) => (
              <article key={review._id} className="rounded-xl border border-slate-700 bg-slate-800/70 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold text-slate-100">{review.employee?.name || 'Employee'}</h2>
                    <p className="mt-1 text-xs text-slate-400">
                      {new Date(review.periodStart).toLocaleDateString()} – {new Date(review.periodEnd).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge variant={review.status === 'Published' ? 'success' : 'secondary'}>{review.status}</Badge>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 text-sm text-slate-300">
                  {Object.entries(review.ratings || {}).map(([category, rating]) => (
                    <p key={category} className="capitalize">{category}: <span className="font-semibold text-slate-100">{rating}/5</span></p>
                  ))}
                </div>
                {review.comments && <p className="mt-4 text-sm text-slate-300">{review.comments}</p>}
                {review.goals && <p className="mt-3 text-sm text-slate-400"><span className="text-slate-200">Goals:</span> {review.goals}</p>}
                {!isEmployee && review.reviewer?.name && <p className="mt-3 text-xs text-slate-500">Reviewer: {review.reviewer.name}</p>}
              </article>
            ))}
          </div>
        ) : <EmptyState title="No reviews yet" description={isEmployee ? 'Published reviews will appear here.' : 'Create a review to record employee feedback.'} actionText={!isEmployee ? 'Create review' : undefined} onAction={!isEmployee ? () => setModal(true) : undefined} />}

        <Modal isOpen={modal} onClose={() => setModal(false)} title="Create performance review" size="lg">
          <form onSubmit={submit} className="space-y-4">
            <Select label="Employee" value={form.employee} onChange={(event) => setForm({ ...form, employee: event.target.value })} options={employees.map((employee) => ({ value: employee._id, label: `${employee.name} (${employee.employeeId})` }))} required />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Period start" type="date" value={form.periodStart} onChange={(event) => setForm({ ...form, periodStart: event.target.value })} required />
              <Input label="Period end" type="date" min={form.periodStart} value={form.periodEnd} onChange={(event) => setForm({ ...form, periodEnd: event.target.value })} required />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {['communication', 'teamwork', 'quality', 'reliability'].map((category) => (
                <Input key={category} label={`${category} (1–5)`} type="number" min="1" max="5" value={form[category]} onChange={(event) => setForm({ ...form, [category]: event.target.value })} required />
              ))}
            </div>
            <Textarea label="Feedback" value={form.comments} onChange={(event) => setForm({ ...form, comments: event.target.value })} maxLength="3000" />
            <Textarea label="Development goals" value={form.goals} onChange={(event) => setForm({ ...form, goals: event.target.value })} maxLength="2000" rows={3} />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setModal(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Publish review'}</Button>
            </div>
          </form>
        </Modal>
      </div>
    </DashboardLayout>
  );
};

export default Performance;
