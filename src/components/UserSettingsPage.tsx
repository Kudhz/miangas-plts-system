import React, { useRef, useState } from 'react';
import {
  Camera,
  Trash2,
  Save,
  Lock,
  Shield,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
} from 'lucide-react';
import { api } from '../api';
import type { UserProfile } from '../types';
import { UserAvatar } from './UserAvatar';
import { compressAvatarFile } from '../utils/imageResize';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';

interface UserSettingsPageProps {
  user: UserProfile;
  onUserUpdated: (next: UserProfile) => void;
}

const ROLE_LABELS: Record<UserProfile['role'], string> = {
  admin: 'Administrator',
  operator: 'Operator PLTS',
  viewer: 'Viewer (Read-Only)',
};

export const UserSettingsPage: React.FC<UserSettingsPageProps> = ({ user, onUserUpdated }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [displayName, setDisplayName] = useState(user.displayName);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone);
  const [jobTitle, setJobTitle] = useState(user.jobTitle);
  const [department, setDepartment] = useState(user.department);
  const [bio, setBio] = useState(user.bio);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl);

  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProfileMsg(null);
    setUploadingPhoto(true);
    try {
      const compressed = await compressAvatarFile(file, 256);
      setAvatarUrl(compressed);
      const res = await api.updateProfile({ avatarUrl: compressed });
      onUserUpdated(res.user);
      setProfileMsg({ type: 'ok', text: 'Foto profil berhasil diperbarui.' });
    } catch (err) {
      setProfileMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal memproses foto profil.',
      });
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemovePhoto = async () => {
    setProfileMsg(null);
    setUploadingPhoto(true);
    try {
      setAvatarUrl('');
      const res = await api.updateProfile({ avatarUrl: '' });
      onUserUpdated(res.user);
      setProfileMsg({ type: 'ok', text: 'Foto profil dihapus.' });
    } catch (err) {
      setProfileMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menghapus foto profil.',
      });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setSavingProfile(true);
    try {
      const res = await api.updateProfile({
        displayName,
        email,
        phone,
        jobTitle,
        department,
        bio,
        avatarUrl,
      });
      onUserUpdated(res.user);
      setProfileMsg({ type: 'ok', text: 'Data profil berhasil disimpan.' });
    } catch (err) {
      setProfileMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menyimpan perubahan profil.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    if (!currentPassword) {
      setPwMsg({ type: 'err', text: 'Masukkan password saat ini.' });
      return;
    }
    if (newPassword.length < 6) {
      setPwMsg({ type: 'err', text: 'Password baru minimal 6 karakter.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwMsg({ type: 'err', text: 'Konfirmasi password baru tidak cocok.' });
      return;
    }

    setSavingPw(true);
    try {
      const res = await api.updateProfile({
        currentPassword,
        newPassword,
      });
      onUserUpdated(res.user);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwMsg({ type: 'ok', text: 'Password berhasil diperbarui.' });
    } catch (err) {
      setPwMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal mengubah password.',
      });
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Profil & Pengaturan Akun</h1>
          <p className="text-sm text-muted-foreground">
            Kelola foto profil, informasi kontak, jabatan, dan keamanan akun Anda.
          </p>
        </div>
        <Badge variant="secondary" className="self-start">
          <Shield className="size-3.5" />
          <span>{ROLE_LABELS[user.role]}</span>
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="space-y-6">
          <Card>
            <CardContent className="pt-2 flex flex-col items-center text-center">
              <div className="relative">
                <UserAvatar
                  name={displayName || user.displayName}
                  username={user.username}
                  avatarUrl={avatarUrl}
                  size="xl"
                />
                <Button
                  type="button"
                  size="icon-sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingPhoto}
                  title="Ganti foto profil"
                  className="absolute bottom-0 right-0 rounded-full"
                >
                  <Camera className="size-3.5" />
                </Button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoSelect}
                className="hidden"
              />

              <h2 className="mt-4 text-base font-semibold">{displayName || user.username}</h2>
              <p className="text-xs font-data text-muted-foreground">@{user.username}</p>
              {(jobTitle || department) && (
                <p className="text-xs text-muted-foreground mt-1">
                  {[jobTitle, department].filter(Boolean).join(' • ')}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingPhoto}
                >
                  <Camera className="size-3.5" />
                  <span>{uploadingPhoto ? 'Memproses...' : 'Upload Foto'}</span>
                </Button>
                {avatarUrl && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleRemovePhoto}
                    disabled={uploadingPhoto}
                    className="text-destructive"
                  >
                    <Trash2 className="size-3.5" />
                    <span>Hapus</span>
                  </Button>
                )}
              </div>

              <p className="text-xs text-muted-foreground mt-3">
                Format JPG, PNG, atau WebP. Otomatis dicrop 1:1 dan dikompresi.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Ringkasan Akun</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Username</span>
                <span className="font-data font-medium">@{user.username}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Status</span>
                <Badge variant="success">Aktif</Badge>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Terdaftar</span>
                <span className="font-data text-muted-foreground">
                  {new Date(user.createdAt).toLocaleDateString('id-ID', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Informasi Pribadi & Kontak</CardTitle>
              <CardDescription>
                Perbarui nama tampilan, email, nomor HP/WhatsApp, dan informasi unit kerja.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveProfile} className="space-y-4">
                {profileMsg && (
                  <Alert variant={profileMsg.type === 'ok' ? 'success' : 'destructive'}>
                    {profileMsg.type === 'ok' ? (
                      <CheckCircle2 className="size-4" />
                    ) : (
                      <AlertCircle className="size-4" />
                    )}
                    <AlertDescription>{profileMsg.text}</AlertDescription>
                  </Alert>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="s-name">Nama Lengkap</Label>
                    <Input
                      id="s-name"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="s-email">Email</Label>
                    <Input
                      id="s-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@instansi.go.id"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="s-phone">No. HP / WhatsApp</Label>
                    <Input
                      id="s-phone"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="font-data"
                      placeholder="08..."
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="s-job">Jabatan</Label>
                    <Input
                      id="s-job"
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      placeholder="Teknisi Listrik"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="s-dept">Unit / Departemen</Label>
                  <Input
                    id="s-dept"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="s-bio">Bio / Catatan</Label>
                  <Textarea
                    id="s-bio"
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Keterangan singkat peran atau tugas..."
                  />
                </div>

                <div className="flex justify-end">
                  <Button type="submit" disabled={savingProfile}>
                    <Save className="size-4" />
                    <span>{savingProfile ? 'Menyimpan...' : 'Simpan Profil'}</span>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="size-4" />
                Ubah Password
              </CardTitle>
              <CardDescription>
                Gunakan password yang kuat minimal 6 karakter untuk keamanan akun.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSavePassword} className="space-y-4">
                {pwMsg && (
                  <Alert variant={pwMsg.type === 'ok' ? 'success' : 'destructive'}>
                    {pwMsg.type === 'ok' ? (
                      <CheckCircle2 className="size-4" />
                    ) : (
                      <AlertCircle className="size-4" />
                    )}
                    <AlertDescription>{pwMsg.text}</AlertDescription>
                  </Alert>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="pw-curr">Password Saat Ini</Label>
                  <div className="relative">
                    <Input
                      id="pw-curr"
                      type={showPw ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      required
                      className="pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => setShowPw((s) => !s)}
                      className="absolute right-1 top-1/2 -translate-y-1/2 text-muted-foreground"
                    >
                      {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="pw-new">Password Baru</Label>
                    <Input
                      id="pw-new"
                      type={showPw ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pw-confirm">Konfirmasi Password Baru</Label>
                    <Input
                      id="pw-confirm"
                      type={showPw ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button type="submit" variant="outline" disabled={savingPw}>
                    <Lock className="size-4" />
                    <span>{savingPw ? 'Memperbarui...' : 'Perbarui Password'}</span>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
