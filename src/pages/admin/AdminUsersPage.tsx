import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import {
  createAdminUser,
  deleteAdminUser,
  getAdminUsers,
  updateAdminUser,
} from '../../services/adminService';
import type { AdminStaffUser, UserRole } from '../../types/store';
import { Button } from '../../components/ui/Button';

interface UserFormState {
  id: string | null;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  isActive: boolean;
}

const INITIAL_FORM: UserFormState = {
  id: null,
  name: '',
  email: '',
  password: '',
  role: 'editor',
  isActive: true,
};

export function AdminUsersPage() {
  const { user: currentUser, isAdmin } = useAdminAuth();
  const [users, setUsers] = useState<AdminStaffUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [form, setForm] = useState<UserFormState>(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await getAdminUsers();
      setUsers(list);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load staff accounts.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const startEdit = (u: AdminStaffUser) => {
    setActionError(null);
    setForm({
      id: u._id,
      name: u.name,
      email: u.email,
      password: '',
      role: u.role,
      isActive: u.isActive,
    });
  };

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setActionError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setActionError(null);

    if (!form.name.trim()) {
      setActionError('Name is required.');
      return;
    }

    if (!form.id) {
      if (!form.email.trim()) {
        setActionError('Email address is required.');
        return;
      }
      if (form.password.length < 8) {
        setActionError('Password must be at least 8 characters.');
        return;
      }
    } else if (form.password && form.password.length < 8) {
      setActionError('New password must be at least 8 characters.');
      return;
    }

    setSaving(true);
    try {
      if (form.id) {
        await updateAdminUser(form.id, {
          name: form.name.trim(),
          role: form.role,
          isActive: form.isActive,
          ...(form.password ? { password: form.password } : {}),
        });
      } else {
        await createAdminUser({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          role: form.role,
          isActive: form.isActive,
        });
      }
      resetForm();
      await loadUsers();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Could not save staff account.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (u: AdminStaffUser) => {
    if (!isAdmin || u._id === currentUser?.id) return;
    if (!window.confirm(`Delete staff account "${u.email}"?`)) return;

    setActionError(null);
    try {
      await deleteAdminUser(u._id);
      if (form.id === u._id) resetForm();
      await loadUsers();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Could not delete staff account.'
      );
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
          Staff & users
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Manage administrator and editor accounts synced with MongoDB.
          {!isAdmin && ' View-only access for editor accounts.'}
        </p>
      </div>

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-900"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
            aria-hidden="true"
          />
          <span>{actionError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className={isAdmin ? 'lg:col-span-7' : 'lg:col-span-12'}>
          {loading ? (
            <div className="space-y-3 rounded-lg border border-[#E2E8F0] bg-white p-6">
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="h-12 animate-pulse rounded bg-[#F5F7FA]"
                />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-10 text-center">
              <p className="text-sm text-red-700">{error}</p>
              <Button onClick={() => void loadUsers()} className="mt-4">
                Retry users
              </Button>
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F5F7FA] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                      <th className="px-4 py-3">User</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Last login</th>
                      {isAdmin && (
                        <th className="px-4 py-3 text-right">Actions</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {users.map((u) => {
                      const isSelf = u._id === currentUser?.id;
                      return (
                        <tr key={u._id} className="hover:bg-[#F5F7FA]/60">
                          <td className="px-4 py-3">
                            <p className="font-medium text-[#0F172A]">
                              {u.name}
                              {isSelf && (
                                <span className="ml-2 rounded bg-[#EEF6FC] px-1.5 py-0.5 text-[10px] font-semibold text-[#0070B8]">
                                  You
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-[#64748B]">{u.email}</p>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-block rounded px-2 py-0.5 text-xs font-medium capitalize ${
                                u.role === 'admin'
                                  ? 'bg-[#EEF6FC] text-[#0070B8]'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {u.role}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                u.isActive
                                  ? 'bg-emerald-50 text-emerald-800'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {u.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs text-[#64748B]">
                            {u.lastLoginAt
                              ? new Date(u.lastLoginAt).toLocaleString()
                              : 'Never'}
                          </td>
                          {isAdmin && (
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => startEdit(u)}
                                  className="inline-flex h-8 items-center gap-1 rounded border border-[#CBD5E1] px-2 text-xs font-medium text-[#334155] hover:border-[#0070B8] hover:text-[#0070B8] cursor-pointer"
                                >
                                  <Pencil
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                  <span>Edit</span>
                                </button>
                                {!isSelf && (
                                  <button
                                    type="button"
                                    onClick={() => void handleDelete(u)}
                                    className="inline-flex h-8 items-center gap-1 rounded border border-[#CBD5E1] px-2 text-xs font-medium text-red-700 hover:border-red-300 hover:bg-red-50 cursor-pointer"
                                  >
                                    <Trash2
                                      className="h-3.5 w-3.5"
                                      aria-hidden="true"
                                    />
                                    <span>Delete</span>
                                  </button>
                                )}
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {isAdmin && (
          <div className="lg:col-span-5">
            <form
              onSubmit={(e) => void handleSubmit(e)}
              className="space-y-4 rounded-lg border border-[#E2E8F0] bg-white p-6"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-[#0F172A]">
                  {form.id ? 'Edit user' : 'Add staff account'}
                </h2>
                {form.id && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Cancel edit</span>
                  </button>
                )}
              </div>

              <div>
                <label
                  htmlFor="user-name"
                  className="mb-1.5 block text-sm font-medium text-[#334155]"
                >
                  Full name *
                </label>
                <input
                  id="user-name"
                  type="text"
                  value={form.name}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="user-email"
                  className="mb-1.5 block text-sm font-medium text-[#334155]"
                >
                  Email *
                </label>
                <input
                  id="user-email"
                  type="email"
                  disabled={Boolean(form.id)}
                  value={form.email}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, email: e.target.value }))
                  }
                  className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none disabled:bg-[#F5F7FA]"
                />
              </div>

              <div>
                <label
                  htmlFor="user-password"
                  className="mb-1.5 block text-sm font-medium text-[#334155]"
                >
                  {form.id ? 'Reset password (optional)' : 'Password *'}
                </label>
                <input
                  id="user-password"
                  type="password"
                  value={form.password}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, password: e.target.value }))
                  }
                  placeholder="Minimum 8 characters"
                  className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 items-center gap-4">
                <div>
                  <label
                    htmlFor="user-role"
                    className="mb-1.5 block text-sm font-medium text-[#334155]"
                  >
                    Role
                  </label>
                  <select
                    id="user-role"
                    value={form.role}
                    disabled={form.id === currentUser?.id}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        role: e.target.value as UserRole,
                      }))
                    }
                    className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none disabled:bg-[#F5F7FA]"
                  >
                    <option value="editor">Editor</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                <label className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[#0F172A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    disabled={form.id === currentUser?.id}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        isActive: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-[#CBD5E1]"
                  />
                  <span>Active</span>
                </label>
              </div>

              <Button type="submit" disabled={saving} className="w-full">
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>
                  {saving
                    ? 'Saving account…'
                    : form.id
                      ? 'Save user'
                      : 'Create user'}
                </span>
              </Button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
