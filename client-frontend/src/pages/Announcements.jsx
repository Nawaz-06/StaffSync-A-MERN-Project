import React, { useCallback, useEffect, useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import announcementsApi from '../services/announcementService';
import Button from '../components/Button';
import Input from '../components/Input';
import Textarea from '../components/Textarea';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';

const Announcements = () => {
  const { user } = useAuth();
  const canManage = ['Admin', 'HR'].includes(user?.role);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(false);
  const [removing, setRemoving] = useState(null);
  const [form, setForm] = useState({ title: '', body: '' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await announcementsApi.list();
      setItems(response.data.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load announcements.');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await announcementsApi.create({ ...form, status: 'Published' });
      setForm({ title: '', body: '' });
      setModal(false);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not publish announcement.');
    } finally {
      setSaving(false);
    }
  };
  const remove = async () => {
    if (!removing) return;
    try {
      await announcementsApi.remove(removing._id);
      setRemoving(null);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not remove announcement.');
      setRemoving(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-100">Company announcements</h1>
            <p className="mt-1 text-sm text-slate-400">Organization updates and important notices.</p>
          </div>
          {canManage && <Button onClick={() => setModal(true)}>Publish announcement</Button>}
        </div>
        {error && <div role="alert" className="rounded-lg border border-red-800 bg-red-950/30 p-3 text-sm text-red-300">{error}</div>}
        {loading ? <Loader /> : items.length ? (
          <div className="space-y-4">
            {items.map((item) => (
              <article key={item._id} className="rounded-xl border border-slate-700 bg-slate-800/70 p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-100">{item.title}</h2>
                    <p className="mt-1 text-xs text-slate-500">
                      {item.author?.name || 'StaffSync'} · {new Date(item.publishAt).toLocaleString()}
                    </p>
                  </div>
                  {canManage && <Button size="sm" variant="danger" onClick={() => setRemoving(item)}>Delete</Button>}
                </div>
                <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-300">{item.body}</p>
              </article>
            ))}
          </div>
        ) : <EmptyState title="No announcements" description="New organization updates will appear here." />}

        <Modal isOpen={modal} onClose={() => setModal(false)} title="Publish announcement">
          <form onSubmit={submit} className="space-y-4">
            <Input label="Title" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} maxLength="160" required />
            <Textarea label="Message" value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} maxLength="10000" required rows={6} />
            <p className="text-xs text-slate-500">This announcement will be visible to all active users and generate in-app notifications.</p>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setModal(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? 'Publishing…' : 'Publish'}</Button>
            </div>
          </form>
        </Modal>
        <ConfirmDialog
          isOpen={Boolean(removing)}
          title="Delete announcement?"
          message={`Delete "${removing?.title}" from the announcements list?`}
          confirmText="Delete"
          onConfirm={remove}
          onCancel={() => setRemoving(null)}
        />
      </div>
    </DashboardLayout>
  );
};

export default Announcements;
