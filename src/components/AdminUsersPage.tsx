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
  Camera,
  AlertCircle,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { api } from '../api';
import type { UserProfile, UserRole } from '../types';
import { UserAvatar } from './UserAvatar';
import { compressAvatarFile } from '../utils/imageResize';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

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
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [form, setForm] = useState<UserFormState>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserProfile | null>(null);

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
      <Card>
        <CardContent className="py-12 text-center space-y-2">
          <Shield className="size-8 mx-auto text-destructive" />
          <h2 className="text-base font-semibold">Akses Terbatas (Khusus Admin)</h2>
          <p className="text-sm text-muted-foreground">
            Halaman manajemen user hanya dapat diakses oleh akun dengan role Administrator.
          </p>
        </CardContent>
      </Card>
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
      setDeleteTarget(null);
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">Manajemen User</h1>
            <Badge variant="outline" className="font-data uppercase text-[11px]">
              {storage}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Tambah, edit, atur role, reset password, dan kelola akses akun dashboard.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadUsers} disabled={loading}>
            <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </Button>
          <Button size="sm" onClick={openCreateModal}>
            <UserPlus className="size-4" />
            <span>Tambah User</span>
          </Button>
        </div>
      </div>

      {toast && (
        <Alert variant={toast.type === 'ok' ? 'success' : 'destructive'}>
          {toast.type === 'ok' ? <CheckCircle2 className="size-4" /> : <AlertCircle className="size-4" />}
          <AlertDescription>{toast.text}</AlertDescription>
        </Alert>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total User', value: stats.total, icon: <Users className="size-4 text-muted-foreground" /> },
          { label: 'Administrator', value: stats.admins, icon: <Shield className="size-4 text-muted-foreground" /> },
          { label: 'Operator', value: stats.operators, icon: <Users className="size-4 text-sky-500" /> },
          { label: 'Akun Aktif', value: stats.active, icon: <CheckCircle2 className="size-4 text-emerald-500" /> },
        ].map((s) => (
          <Card key={s.label} className="py-4 gap-2">
            <CardHeader className="flex flex-row items-center justify-between pb-0">
              <CardTitle className="text-xs font-medium text-muted-foreground">{s.label}</CardTitle>
              {s.icon}
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-data">{s.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filter & Table */}
      <Card>
        <CardHeader className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <CardTitle>Daftar Akun</CardTitle>
            <CardDescription>{filteredUsers.length} user ditemukan</CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-56">
              <Search className="size-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari user..."
                className="pl-8 h-9"
              />
            </div>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Role</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="operator">Operator</SelectItem>
                <SelectItem value="viewer">Viewer</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Status</SelectItem>
                <SelectItem value="active">Aktif</SelectItem>
                <SelectItem value="inactive">Nonaktif</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Kontak</TableHead>
                  <TableHead>Jabatan / Unit</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                      Memuat daftar user...
                    </TableCell>
                  </TableRow>
                ) : filteredUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                      Tidak ada user yang cocok dengan filter.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredUsers.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <UserAvatar
                            name={u.displayName}
                            username={u.username}
                            avatarUrl={u.avatarUrl}
                            size="sm"
                          />
                          <div>
                            <div className="font-medium flex items-center gap-1.5">
                              <span>{u.displayName}</span>
                              {u.id === currentUser.id && (
                                <Badge variant="secondary" className="text-[10px]">
                                  Anda
                                </Badge>
                              )}
                            </div>
                            <div className="text-xs font-data text-muted-foreground">@{u.username}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            u.role === 'admin'
                              ? 'default'
                              : u.role === 'operator'
                                ? 'info'
                                : 'secondary'
                          }
                          className="capitalize"
                        >
                          {u.role}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {u.email && (
                          <div className="flex items-center gap-1.5">
                            <Mail className="size-3" /> {u.email}
                          </div>
                        )}
                        {u.phone && (
                          <div className="flex items-center gap-1.5 font-data mt-0.5">
                            <Phone className="size-3" /> {u.phone}
                          </div>
                        )}
                        {!u.email && !u.phone && '-'}
                      </TableCell>
                      <TableCell className="text-xs">
                        <div className="font-medium">{u.jobTitle || '-'}</div>
                        <div className="text-muted-foreground">{u.department || '-'}</div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={u.isActive ? 'success' : 'destructive'}>
                          {u.isActive ? (
                            <CheckCircle2 className="size-3" />
                          ) : (
                            <XCircle className="size-3" />
                          )}
                          <span>{u.isActive ? 'Aktif' : 'Nonaktif'}</span>
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => openEditModal(u)}
                            aria-label={`Edit ${u.username}`}
                          >
                            <Pencil className="size-4" />
                          </Button>
                          {u.id !== currentUser.id && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => setDeleteTarget(u)}
                              aria-label={`Hapus ${u.username}`}
                              className="text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Create / Edit Dialog */}
      <Dialog open={Boolean(modalMode)} onOpenChange={(open) => !open && closeModal()}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {modalMode === 'create' ? 'Tambah User Baru' : `Edit User @${editingUser?.username}`}
            </DialogTitle>
            <DialogDescription>
              Lengkapi informasi akun, role akses, dan kredensial login.
            </DialogDescription>
          </DialogHeader>

          {formError && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-4">
              <UserAvatar
                name={form.displayName || form.username}
                username={form.username}
                avatarUrl={form.avatarUrl}
                size="lg"
              />
              <div className="flex items-center gap-2">
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleModalPhoto}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => photoInputRef.current?.click()}
                >
                  <Camera className="size-3.5" />
                  <span>Upload Foto</span>
                </Button>
                {form.avatarUrl && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setForm((prev) => ({ ...prev, avatarUrl: '' }))}
                    className="text-destructive"
                  >
                    Hapus
                  </Button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="u-username">Username</Label>
                <Input
                  id="u-username"
                  required
                  disabled={modalMode === 'edit'}
                  value={form.username}
                  onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))}
                  placeholder="misal: teknisi1"
                  className="font-data"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="u-name">Nama Lengkap</Label>
                <Input
                  id="u-name"
                  required
                  value={form.displayName}
                  onChange={(e) => setForm((p) => ({ ...p, displayName: e.target.value }))}
                  placeholder="Nama tampilan"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Role</Label>
                <Select
                  disabled={isEditingSelf}
                  value={form.role}
                  onValueChange={(v) => setForm((p) => ({ ...p, role: v as UserRole }))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin (Akses Penuh)</SelectItem>
                    <SelectItem value="operator">Operator (Monitoring & Laporan)</SelectItem>
                    <SelectItem value="viewer">Viewer (Read-Only)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Status Akun</Label>
                <Select
                  disabled={isEditingSelf}
                  value={form.isActive ? 'active' : 'inactive'}
                  onValueChange={(v) => setForm((p) => ({ ...p, isActive: v === 'active' }))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Aktif (Bisa Login)</SelectItem>
                    <SelectItem value="inactive">Nonaktif (Blokir Login)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="u-email">Email</Label>
                <Input
                  id="u-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder="nama@instansi.go.id"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="u-phone">No. HP / WhatsApp</Label>
                <Input
                  id="u-phone"
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="08..."
                  className="font-data"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="u-job">Jabatan</Label>
                <Input
                  id="u-job"
                  value={form.jobTitle}
                  onChange={(e) => setForm((p) => ({ ...p, jobTitle: e.target.value }))}
                  placeholder="Teknisi Listrik"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="u-dept">Unit / Departemen</Label>
                <Input
                  id="u-dept"
                  value={form.department}
                  onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="u-bio">Catatan / Bio</Label>
              <Textarea
                id="u-bio"
                rows={2}
                value={form.bio}
                onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="u-pw" className="flex items-center gap-1.5">
                <Lock className="size-3.5" />
                {modalMode === 'create'
                  ? 'Password (minimal 6 karakter)'
                  : 'Reset Password (kosongkan jika tidak diubah)'}
              </Label>
              <Input
                id="u-pw"
                type="password"
                required={modalMode === 'create'}
                value={form.password}
                onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                placeholder={modalMode === 'create' ? 'Minimal 6 karakter' : '••••••••'}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeModal} disabled={submitting}>
                Batal
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Menyimpan...' : modalMode === 'create' ? 'Tambah User' : 'Simpan Perubahan'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus User @{deleteTarget?.username}?</DialogTitle>
            <DialogDescription>
              Tindakan ini permanen dan akun tidak akan bisa login lagi.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Batal
            </Button>
            <Button variant="destructive" onClick={() => deleteTarget && handleDelete(deleteTarget)}>
              Ya, Hapus User
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
