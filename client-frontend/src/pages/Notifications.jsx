import React, { useCallback, useEffect, useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import notificationApi from '../services/notificationService';
import Button from '../components/Button';
import Badge from '../components/Badge';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';

const Notifications = () => {
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await notificationApi.list({ limit: 100 });
      setItems(response.data.data.items);
      setUnread(response.data.data.unread);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load notifications.');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const markRead = async (item) => {
    try {
      await notificationApi.markRead(item._id);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not update notification.');
    }
  };
  const markAllRead = async () => {
    try {
      await notificationApi.markAllRead();
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not mark notifications as read.');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-100">Notifications</h1>
            <p className="mt-1 text-sm text-slate-400">{unread} unread notification(s)</p>
          </div>
          {unread > 0 && <Button variant="outline" onClick={markAllRead}>Mark all read</Button>}
        </div>
        {error && <div role="alert" className="rounded-lg border border-red-800 bg-red-950/30 p-3 text-sm text-red-300">{error}</div>}
        {loading ? <Loader /> : items.length ? (
          <div className="space-y-3">
            {items.map((item) => (
              <article key={item._id} className={`flex items-start justify-between gap-4 rounded-xl border p-4 ${item.readAt ? 'border-slate-800 bg-slate-900/40' : 'border-emerald-200 bg-emerald-50'}`}>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-medium text-slate-100">{item.title}</h2>
                    <Badge variant={item.readAt ? 'secondary' : 'primary'}>{item.readAt ? 'Read' : 'New'}</Badge>
                  </div>
                  <p className="mt-2 text-sm text-slate-300">{item.message}</p>
                  <p className="mt-2 text-xs text-slate-500">{new Date(item.createdAt).toLocaleString()}</p>
                </div>
                {!item.readAt && <Button size="sm" variant="outline" onClick={() => markRead(item)}>Mark read</Button>}
              </article>
            ))}
          </div>
        ) : <EmptyState title="You’re all caught up" description="New HR updates and announcements will appear here." />}
      </div>
    </DashboardLayout>
  );
};

export default Notifications;
