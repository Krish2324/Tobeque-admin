import React, { useState, useEffect } from 'react';
import { UserPlus, KeyRound, Edit, Power, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import api from '../services/api';
import Modal from './Modal';
import { useNotification } from '../context/NotificationContext';

const EventPortalAccessSettings = () => {
  const { showNotification } = useNotification();
  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Create / Edit Manager Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingManager, setEditingManager] = useState(null);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState(true);

  // Reset Password Modal
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [pwTarget, setPwTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  const fetchManagers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/event-managers');
      if (res.data?.success) {
        setManagers(res.data.managers || []);
      }
    } catch (err) {
      showNotification(err.response?.data?.error || 'Failed to load Event Portal managers.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchManagers();
  }, []);

  const openCreateModal = () => {
    setEditingManager(null);
    setName('');
    setUsername('');
    setEmail('');
    setPassword('');
    setShowPassword(false);
    setStatus(true);
    setFormOpen(true);
  };

  const openEditModal = (mgr) => {
    setEditingManager(mgr);
    setName(mgr.name || '');
    setUsername(mgr.username || '');
    setEmail(mgr.email || '');
    setPassword('');
    setShowPassword(false);
    setStatus(Boolean(mgr.status));
    setFormOpen(true);
  };

  const openPasswordModal = (mgr) => {
    setPwTarget(mgr);
    setNewPassword('');
    setConfirmPassword('');
    setShowNewPassword(false);
    setPwModalOpen(true);
  };

  const handleSaveManager = async (e) => {
    e.preventDefault();
    if (!name.trim() || !username.trim() || !email.trim()) {
      showNotification('Name, username, and email are required.', 'warning');
      return;
    }
    if (!editingManager && (!password || password.length < 6)) {
      showNotification('Password must be at least 6 characters.', 'warning');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        username: username.trim().toLowerCase(),
        email: email.trim().toLowerCase(),
        status
      };

      const res = editingManager
        ? await api.put(`/api/event-managers/${editingManager.id}`, payload)
        : await api.post('/api/event-managers', { ...payload, password });

      if (res.data?.success) {
        showNotification(
          editingManager ? 'Event Manager updated successfully.' : 'Event Manager account created successfully.',
          'success'
        );
        setFormOpen(false);
        fetchManagers();
      }
    } catch (err) {
      showNotification(err.response?.data?.error || 'Failed to save Event Manager.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!pwTarget) return;
    if (!newPassword || newPassword.length < 6) {
      showNotification('New password must be at least 6 characters.', 'warning');
      return;
    }
    if (newPassword !== confirmPassword) {
      showNotification('Passwords do not match.', 'warning');
      return;
    }

    setSaving(true);
    try {
      const res = await api.put(`/api/event-managers/${pwTarget.id}/password`, {
        password: newPassword
      });
      if (res.data?.success) {
        showNotification('Password reset successfully. Existing manager sessions have been revoked.', 'success');
        setPwModalOpen(false);
        setPwTarget(null);
      }
    } catch (err) {
      showNotification(err.response?.data?.error || 'Failed to reset password.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (mgr) => {
    try {
      const res = await api.put(`/api/event-managers/${mgr.id}/status`, {
        status: !mgr.status
      });
      if (res.data?.success) {
        showNotification(res.data.message || 'Manager status updated.', 'success');
        fetchManagers();
      }
    } catch (err) {
      showNotification(err.response?.data?.error || 'Failed to update status.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-850">
        <div>
          <h3 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-brand-500" />
            Event Portal Access
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Create and manage Event Manager accounts for physical event registrations. Active managers can log in to all active events by default.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="btn-primary py-2 px-4 rounded-xl text-xs font-semibold shadow-lg shadow-brand-500/20 shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          Add Event Manager
        </button>
      </div>

      {loading ? (
        <div className="py-12 flex items-center justify-center">
          <div className="w-7 h-7 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : managers.length === 0 ? (
        <div className="p-8 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">No Event Manager accounts configured yet</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Create an Event Manager account to authorize staff for offline event registrations.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200/70 dark:border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase text-[10px] tracking-wider">
              <tr>
                <th className="px-4 py-3 font-bold">Manager</th>
                <th className="px-4 py-3 font-bold">Username</th>
                <th className="px-4 py-3 font-bold">Status</th>
                <th className="px-4 py-3 font-bold">Last Login</th>
                <th className="px-4 py-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {managers.map((mgr) => (
                <tr key={mgr.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-800 dark:text-white">{mgr.name}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{mgr.email}</div>
                  </td>
                  <td className="px-4 py-3 font-mono font-semibold text-slate-700 dark:text-slate-300">
                    {mgr.username}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                        mgr.status
                          ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400'
                          : 'bg-rose-50 text-rose-600 dark:bg-rose-950/30 dark:text-rose-400'
                      }`}
                    >
                      {mgr.status ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[11px] text-slate-500">
                    {mgr.lastLoginAt ? new Date(mgr.lastLoginAt).toLocaleString() : 'Never'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(mgr)}
                        title="Edit username, email & status"
                        className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openPasswordModal(mgr)}
                        title="Set / Reset Password"
                        className="p-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 dark:bg-amber-950/30 dark:hover:bg-amber-950/50 dark:text-amber-300"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(mgr)}
                        title={mgr.status ? 'Deactivate Manager' : 'Activate Manager'}
                        className={`p-2 rounded-lg ${
                          mgr.status
                            ? 'bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/30 dark:text-rose-400'
                            : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400'
                        }`}
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create / Edit Event Manager Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingManager ? `Edit Event Manager: ${editingManager.username}` : 'Create Event Manager Account'}
      >
        <form onSubmit={handleSaveManager} className="space-y-4">
          <div>
            <label className="form-label text-xs">Full Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Riya Sharma"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="form-input text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="form-label text-xs">Username *</label>
              <input
                type="text"
                required
                placeholder="e.g. event_riya"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="form-input text-xs lowercase"
              />
            </div>
            <div>
              <label className="form-label text-xs">Login Email *</label>
              <input
                type="email"
                required
                placeholder="riya@tobeque.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="form-input text-xs lowercase"
              />
            </div>
          </div>

          {!editingManager && (
            <div>
              <label className="form-label text-xs">Initial Password *</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="form-input text-xs pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2.5 pt-1">
            <input
              type="checkbox"
              id="eventMgrStatus"
              checked={status}
              onChange={(e) => setStatus(e.target.checked)}
              className="w-4 h-4 text-brand-600 rounded border-slate-300"
            />
            <label htmlFor="eventMgrStatus" className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Account is Active (can access Event Registration Portal)
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="btn-primary w-full py-2.5 text-xs font-semibold"
          >
            {saving ? 'Saving...' : editingManager ? 'Save Changes' : 'Create Event Manager'}
          </button>
        </form>
      </Modal>

      {/* Reset Password Modal */}
      <Modal
        isOpen={pwModalOpen}
        onClose={() => setPwModalOpen(false)}
        title={`Reset Password: ${pwTarget?.username || ''}`}
      >
        <form onSubmit={handleResetPassword} className="space-y-4">
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/40 text-[11px] text-amber-800 dark:text-amber-300">
            Setting a new password will immediately log out any active sessions for <strong>{pwTarget?.username}</strong>.
          </div>

          <div>
            <label className="form-label text-xs">New Password *</label>
            <div className="relative">
              <input
                type={showNewPassword ? 'text' : 'password'}
                required
                minLength={6}
                placeholder="Minimum 6 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="form-input text-xs pr-10"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="form-label text-xs">Confirm New Password *</label>
            <input
              type={showNewPassword ? 'text' : 'password'}
              required
              minLength={6}
              placeholder="Re-enter new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="form-input text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="btn-primary w-full py-2.5 text-xs font-semibold"
          >
            {saving ? 'Updating...' : 'Set New Password & Revoke Sessions'}
          </button>
        </form>
      </Modal>
    </div>
  );
};

export default EventPortalAccessSettings;
