import React, { useState } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import Card from '../components/Card';
import Input from '../components/Input';
import Button from '../components/Button';
import Loader from '../components/Loader';

const Profile = () => {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const response = await api.patch('/auth/me', { name });
      updateUser(response.data.data);
      setMessage('Profile updated successfully.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">My profile</h1>
          <p className="mt-1 text-sm text-slate-400">Update your account name and review your access role.</p>
        </div>
        {!user ? <Loader /> : (
          <Card>
            <form onSubmit={save} className="space-y-5">
              {error && <div role="alert" className="text-sm text-red-300">{error}</div>}
              {message && <div role="status" className="text-sm text-emerald-300">{message}</div>}
              <Input label="Full name" name="name" value={name} onChange={(event) => setName(event.target.value)} required />
              <Input label="Email address" name="email" value={user.email} disabled />
              <Input label="Role" name="role" value={user.role} disabled />
              <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</Button>
            </form>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Profile;
