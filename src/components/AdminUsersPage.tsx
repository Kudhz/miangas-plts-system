import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Users,
  UserPlus,
  Search,
  Pencil,
  Trash2,
  Shield,
  CheckCircle2,
  XCircle,
  Mail,
  Phone,
  X,
  Camera,
  AlertCircle,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { api } from '../api';
import type { UserProfile, UserRole } from '../types';
import { CustomSelect } from './CustomSelect';
import { UserAvatar } from './UserAvatar';
import { compressAvatarFile } from '../utils/imageResize';
import { useAnimatedOpen } from '../hooks/useAnimatedOpen';

interface AdminUsersPageProps {
  currentUser: UserProfile;
  onCurrentUserUpdated: (next: UserProfile) => void;
}

interface UserFormState {
  username: string;
  displayName: string;
  role: UserRole;
  email: string;
  phone: string;
  jobTitle: string;
  department: string;
  bio: string;
  avatarUrl: string;
  isActive: boolean;
  password: string;
}

const EMPTY_FORM: UserFormState = {
  username: '',
  displayName: '',
  role: 'operator',
  email: '',
  phone: '',
  jobTitle: '',
  department: 'PLTS Bandara Miangas',
  bio: '',
  avatarUrl: '',
  isActive: true,
  password: '',
};

const ROLE_OPTIONS = [
  { value: 'admin', label: 'Admin (Akses Penuh)' },
  { value: 'operator', label: 'Operator (Monitoring & Laporan)' },
  { value: 'viewer', label: 'Viewer (Read-Only)' },
];

const ROLE_FILTER_OPTIONS = [
  { value: 'all', label: 'Semua Role' },
  { value: 'admin', label: 'Admin' },
  { value: 'operator', label: 'Operator' },
  { value: 'viewer', label: 'Viewer' },
];

const STATUS_FILTER_OPTIONS = [
  { value: 'all', label: 'Semua Status' },
  { value: 'active', label: 'Aktif' },
  { value: 'inactive', label: 'Nonaktif' },
];

const STATUS_FORM_OPTIONS = [
  { value: 'active', label: 'Aktif (Bisa Login)' },
  { value: 'inactive', label: 'Nonaktif (Blokir Login)' },
];

export const AdminUsersPage: React.FC<AdminUsersPageProps> = ({
  currentUser,
  onCurrentUserUpdated,
}) => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [storage, setStorage] = useState<'supabase' | 'local'>('supabase');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const { mounted: userModalMounted, visible: userModalVisible } = useAnimatedOpen(
    Boolean(modalMode),
    190
  );
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [form, setForm] = useState<UserFormState>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const photoInputRef = useRef<HTMLInputElement>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getUsers();
      setUsers(res.users);
      setStorage(res.storage);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar user.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (currentUser.role === 'admin') {
      loadUsers();
    }
  }, [currentUser.role, loadUsers]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (statusFilter === 'active' && !u.isActive) return false;
      if (statusFilter === 'inactive' && u.isActive) return false;
      if (!q) return true;
      return (
        u.username.toLowerCase().includes(q) ||
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q) ||
        u.jobTitle.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter, statusFilter]);

  const stats = useMemo(() => {
    const total = users.length;
    const admins = users.filter((u) => u.role === 'admin').length;
    const operators = users.filter((u) => u.role === 'operator').length;
    const active = users.filter((u) => u.isActive).length;
    return { total, admins, operators, active };
  }, [users]);

  if (currentUser.role !== 'admin') {
    return (
      <div className="scada-card p-8 text-center space-y-2">
        <Shield className="h-8 w-8 mx-auto" style={{ color: 'var(--c-error)' }} />
        <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
          Akses Terbatas (Khusus Admin)
        </h2>
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
          Halaman manajemen user hanya dapat diakses oleh akun dengan role Administrator.
        </p>
      </div>
    );
  }

  const openCreateModal = () => {
    setEditingUser(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalMode('create');
  };

  const openEditModal = (u: UserProfile) => {
    setEditingUser(u);
    setForm({
      username: u.username,
      displayName: u.displayName,
      role: u.role,
      email: u.email,
      phone: u.phone,
      jobTitle: u.jobTitle,
      department: u.department,
      bio: u.bio,
      avatarUrl: u.avatarUrl,
      isActive: u.isActive,
      password: '',
    });
    setFormError(null);
    setModalMode('edit');
  };

  const closeModal = () => {
    setModalMode(null);
    setEditingUser(null);
    setFormError(null);
  };

  const handleModalPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    try {
      const compressed = await compressAvatarFile(file, 256);
      setForm((prev) => ({ ...prev, avatarUrl: compressed }));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal memproses foto.');
    } finally {
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      if (modalMode === 'create') {
        const res = await api.createUser({
          username: form.username,
          displayName: form.displayName || form.username,
          role: form.role,
          password: form.password,
          email: form.email,
          phone: form.phone,
          jobTitle: form.jobTitle,
          department: form.department,
          bio: form.bio,
          avatarUrl: form.avatarUrl,
          isActive: form.isActive,
        });
        setUsers((prev) => [...prev, res.user]);
        setToast({ type: 'ok', text: `User @${res.user.username} berhasil ditambahkan.` });
        closeModal();
      } else if (modalMode === 'edit' && editingUser) {
        const res = await api.updateUser(editingUser.id, {
          displayName: form.displayName,
          role: form.role,
          email: form.email,
          phone: form.phone,
          jobTitle: form.jobTitle,
          department: form.department,
          bio: form.bio,
          avatarUrl: form.avatarUrl,
          isActive: form.isActive,
          password: form.password.trim() ? form.password : undefined,
        });
        setUsers((prev) => prev.map((u) => (u.id === res.user.id ? res.user : u)));
        if (res.user.id === currentUser.id) {
          onCurrentUserUpdated(res.user);
        }
        setToast({ type: 'ok', text: `Data user @${res.user.username} berhasil diperbarui.` });
        closeModal();
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan user.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (u: UserProfile) => {
    try {
      await api.deleteUser(u.id);
      setUsers((prev) => prev.filter((item) => item.id !== u.id));
      setConfirmDeleteId(null);
      setToast({ type: 'ok', text: `User @${u.username} telah dihapus.` });
    } catch (err) {
      setToast({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menghapus user.',
      });
    }
  };

  const isEditingSelf = editingUser?.id === currentUser.id;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Manajemen User
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Tambah, edit, atur role, reset password, dan kelola akses akun dashboard (Storage:{' '}
            <span className="font-data font-semibold uppercase">{storage}</span>).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadUsers}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer ui-hover-surface disabled:opacity-50"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--c-primary)',
              color: 'var(--c-primary-fg)',
            }}
          >
            <UserPlus className="h-4 w-4" />
            Tambah User
          </button>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div
          className="flex items-center justify-between gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold border fade-enter"
          style={
            toast.type === 'ok'
              ? {
                  backgroundColor: 'var(--c-success-bg)',
                  borderColor: 'var(--accent-success-border)',
                  color: 'var(--c-success)',
                }
              : {
                  backgroundColor: 'var(--c-error-bg)',
                  borderColor: 'var(--accent-danger-border)',
                  color: 'var(--c-error)',
                }
          }
        >
          <div className="flex items-center gap-2">
            {toast.type === 'ok' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
          <button type="button" onClick={() => setToast(null)} className="cursor-pointer opacity-75 hover:opacity-100">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total User', value: stats.total, sub: 'Semua akun terdaftar' },
          { label: 'Administrator', value: stats.admins, sub: 'Akses penuh sistem' },
          { label: 'Operator PLTS', value: stats.operators, sub: 'Monitoring & laporan' },
          { label: 'Akun Aktif', value: stats.active, sub: `${stats.total - stats.active} nonaktif` },
        ].map((card) => (
          <div key={card.label} className="scada-card p-4">
            <div className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
              {card.label}
            </div>
            <div className="text-2xl font-bold font-data mt-1" style={{ color: 'var(--text-primary)' }}>
              {card.value}
            </div>
            <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {card.sub}
            </div>
          </div>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="scada-card p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search
            className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--text-muted)' }}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, username, email, no HP, atau jabatan..."
            className="scada-input w-full pl-9 pr-3 py-2 text-xs"
          />
        </div>
        <div className="grid grid-cols-2 sm:flex gap-2">
          <CustomSelect
            value={roleFilter}
            onChange={setRoleFilter}
            options={ROLE_FILTER_OPTIONS}
            ariaLabel="Filter role"
            className="sm:w-40"
          />
          <CustomSelect
            value={statusFilter}
            onChange={setStatusFilter}
            options={STATUS_FILTER_OPTIONS}
            ariaLabel="Filter status"
            className="sm:w-40"
          />
        </div>
      </div>

      {error && (
        <div
          className="rounded-xl border px-4 py-3 text-xs font-medium"
          style={{
            backgroundColor: 'var(--c-error-bg)',
            borderColor: 'var(--accent-danger-border)',
            color: 'var(--c-error)',
          }}
        >
          {error}
        </div>
      )}

      {/* User Table */}
      <div className="scada-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr
                className="border-b text-[11px] font-bold uppercase tracking-wider"
                style={{
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-muted)',
                  backgroundColor: 'var(--bg-subtle)',
                }}
              >
                <th className="py-3 px-4">Pengguna</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Kontak</th>
                <th className="py-3 px-4">Unit / Jabatan</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                    Memuat daftar user...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                    <Users className="h-6 w-6 mx-auto mb-2 opacity-50" />
                    Tidak ada user yang cocok dengan filter.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const isSelf = u.id === currentUser.id;
                  const roleStyle =
                    u.role === 'admin'
                      ? { backgroundColor: 'var(--c-primary-bg)', color: 'var(--c-primary)' }
                      : u.role === 'operator'
                      ? { backgroundColor: 'var(--c-info-bg)', color: 'var(--c-info)' }
                      : { backgroundColor: 'var(--bg-subtle)', color: 'var(--text-secondary)' };

                  return (
                    <tr key={u.id} className="ui-hover-surface transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3 min-w-[180px]">
                          <UserAvatar
                            name={u.displayName}
                            username={u.username}
                            avatarUrl={u.avatarUrl}
                            size="md"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="text-xs font-bold truncate"
                                style={{ color: 'var(--text-primary)' }}
                              >
                                {u.displayName}
                              </span>
                              {isSelf && (
                                <span
                                  className="text-[10px] font-bold px-1.5 py-0.5 rounded"
                                  style={{
                                    backgroundColor: 'var(--c-primary-bg)',
                                    color: 'var(--c-primary)',
                                  }}
                                >
                                  Anda
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-data" style={{ color: 'var(--text-muted)' }}>
                              @{u.username}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold capitalize"
                          style={roleStyle}
                        >
                          {u.role}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-xs">
                        <div className="space-y-0.5 min-w-[160px]">
                          <div className="flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                            <Mail className="h-3 w-3 shrink-0" style={{ color: 'var(--text-muted)' }} />
                            <span className="truncate">{u.email || '-'}</span>
                          </div>
                          <div className="flex items-center gap-1.5 font-data" style={{ color: 'var(--text-muted)' }}>
                            <Phone className="h-3 w-3 shrink-0" />
                            <span>{u.phone || '-'}</span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-xs">
                        <div className="min-w-[140px]">
                          <div className="font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                            {u.jobTitle || '-'}
                          </div>
                          <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                            {u.department || '-'}
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold"
                          style={
                            u.isActive
                              ? { backgroundColor: 'var(--c-success-bg)', color: 'var(--c-success)' }
                              : { backgroundColor: 'var(--c-error-bg)', color: 'var(--c-error)' }
                          }
                        >
                          {u.isActive ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <XCircle className="h-3 w-3" />
                          )}
                          {u.isActive ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(u)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ui-hover-surface"
                            style={{
                              borderColor: 'var(--border-hairline)',
                              color: 'var(--text-primary)',
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>

                          {!isSelf && (
                            confirmDeleteId === u.id ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleDelete(u)}
                                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                                  style={{
                                    backgroundColor: 'var(--c-error)',
                                    color: '#fff',
                                  }}
                                >
                                  Hapus?
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer"
                                  style={{
                                    borderColor: 'var(--border-hairline)',
                                    color: 'var(--text-muted)',
                                  }}
                                >
                                  Batal
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(u.id)}
                                title="Hapus user"
                                className="p-1.5 rounded-lg border cursor-pointer ui-hover-surface"
                                style={{
                                  borderColor: 'var(--border-hairline)',
                                  color: 'var(--c-error)',
                                }}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Tambah / Edit User */}
      {userModalMounted && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${
            userModalVisible ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-[2px] transition-opacity duration-200 ease-out"
            style={{ opacity: userModalVisible ? 1 : 0 }}
            onClick={closeModal}
            aria-hidden="true"
          />
          <div
            className="glass-frosted relative z-10 w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border p-6 shadow-2xl transition-all duration-200 ease-out"
            style={{
              backgroundColor: 'var(--glass-frosted-bg)',
              borderColor: 'var(--glass-frosted-border)',
              opacity: userModalVisible ? 1 : 0,
              transform: userModalVisible ? 'scale(1) translateY(0)' : 'scale(0.96) translateY(6px)',
            }}
          >
            <div className="flex items-center justify-between pb-4 border-b" style={{ borderColor: 'var(--border-hairline)' }}>
              <div>
                <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                  {modalMode === 'create' ? 'Tambah User Baru' : `Edit User @${editingUser?.username}`}
                </h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {modalMode === 'create'
                    ? 'Buat akun baru untuk operator, teknisi, atau viewer dashboard.'
                    : 'Perbarui profil, role, status aktif, atau reset password user.'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="p-1.5 rounded-lg cursor-pointer ui-hover-surface"
                style={{ color: 'var(--text-muted)' }}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {formError && (
                <div
                  className="flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold border"
                  style={{
                    backgroundColor: 'var(--c-error-bg)',
                    borderColor: 'var(--accent-danger-border)',
                    color: 'var(--c-error)',
                  }}
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Avatar picker */}
              <div className="flex items-center gap-4">
                <UserAvatar
                  name={form.displayName || form.username}
                  username={form.username}
                  avatarUrl={form.avatarUrl}
                  size="lg"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ui-hover-surface"
                    style={{
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <Camera className="h-3.5 w-3.5" />
                    Upload Foto
                  </button>
                  {form.avatarUrl && (
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, avatarUrl: '' }))}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ui-hover-surface"
                      style={{
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--c-error)',
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Hapus
                    </button>
                  )}
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleModalPhoto}
                    className="hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Username *
                  </label>
                  <input
                    type="text"
                    value={form.username}
                    onChange={(e) => setForm((p) => ({ ...p, username: e.target.value.toLowerCase() }))}
                    disabled={modalMode === 'edit'}
                    placeholder="contoh: teknisi1"
                    className="scada-input w-full px-3 py-2 text-xs font-data disabled:opacity-60"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Nama Lengkap *
                  </label>
                  <input
                    type="text"
                    value={form.displayName}
                    onChange={(e) => setForm((p) => ({ ...p, displayName: e.target.value }))}
                    placeholder="Nama tampilan"
                    className="scada-input w-full px-3 py-2 text-xs"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Role Akses
                  </label>
                  {isEditingSelf ? (
                    <div
                      className="scada-input px-3 py-2 text-xs font-semibold opacity-70"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      Admin (Akun Sendiri)
                    </div>
                  ) : (
                    <CustomSelect
                      value={form.role}
                      onChange={(val) => setForm((p) => ({ ...p, role: val as UserRole }))}
                      options={ROLE_OPTIONS}
                      ariaLabel="Pilih role user"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Status Akun
                  </label>
                  {isEditingSelf ? (
                    <div
                      className="scada-input px-3 py-2 text-xs font-semibold opacity-70"
                      style={{ color: 'var(--c-success)' }}
                    >
                      Aktif (Akun Sendiri)
                    </div>
                  ) : (
                    <CustomSelect
                      value={form.isActive ? 'active' : 'inactive'}
                      onChange={(val) => setForm((p) => ({ ...p, isActive: val === 'active' }))}
                      options={STATUS_FORM_OPTIONS}
                      ariaLabel="Status aktif akun"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Email
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="user@miangas.id"
                    className="scada-input w-full px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                    No. HP / WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="08xxxxxxxxxx"
                    className="scada-input w-full px-3 py-2 text-xs font-data"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Jabatan
                  </label>
                  <input
                    type="text"
                    value={form.jobTitle}
                    onChange={(e) => setForm((p) => ({ ...p, jobTitle: e.target.value }))}
                    placeholder="Contoh: Teknisi PLTS"
                    className="scada-input w-full px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Unit / Divisi
                  </label>
                  <input
                    type="text"
                    value={form.department}
                    onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
                    placeholder="PLTS Bandara Miangas"
                    className="scada-input w-full px-3 py-2 text-xs"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                    {modalMode === 'create' ? 'Password *' : 'Reset Password (Opsional)'}
                  </label>
                  <div className="relative">
                    <Lock
                      className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2"
                      style={{ color: 'var(--text-muted)' }}
                    />
                    <input
                      type="password"
                      value={form.password}
                      onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                      placeholder={
                        modalMode === 'create'
                          ? 'Minimal 6 karakter'
                          : 'Kosongkan jika tidak ingin mengganti password'
                      }
                      className="scada-input w-full pl-9 pr-3 py-2 text-xs"
                      required={modalMode === 'create'}
                      minLength={modalMode === 'create' ? 6 : undefined}
                    />
                  </div>
                </div>
              </div>

              <div
                className="flex items-center justify-end gap-2 pt-4 border-t"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 rounded-xl text-xs font-semibold border cursor-pointer ui-hover-surface"
                  style={{
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--c-primary)',
                    color: 'var(--c-primary-fg)',
                  }}
                >
                  {submitting
                    ? 'Menyimpan...'
                    : modalMode === 'create'
                    ? 'Buat User'
                    : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
