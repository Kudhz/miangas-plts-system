import React, { useRef, useState } from 'react';
import {
  Camera,
  Trash2,
  Save,
  Lock,
  Mail,
  Phone,
  Briefcase,
  Building2,
  User as UserIcon,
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
      // Simpan langsung ke server agar perubahan foto langsung permanen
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
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Profil & Pengaturan Akun
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Kelola foto profil, informasi kontak, jabatan, dan keamanan akun Anda.
          </p>
        </div>
        <span
          className="inline-flex items-center gap-1.5 self-start px-3 py-1.5 rounded-full text-xs font-bold"
          style={{
            backgroundColor: 'var(--c-primary-bg)',
            color: 'var(--c-primary)',
          }}
        >
          <Shield className="h-3.5 w-3.5" />
          {ROLE_LABELS[user.role]}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Kolom Kiri: Foto Profil & Ringkasan */}
        <div className="space-y-6">
          <div className="scada-card p-6 flex flex-col items-center text-center">
            <div className="relative group">
              <UserAvatar
                name={displayName || user.displayName}
                username={user.username}
                avatarUrl={avatarUrl}
                size="xl"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingPhoto}
                title="Ganti foto profil"
                className="absolute bottom-0 right-0 h-8 w-8 rounded-full flex items-center justify-center shadow-md cursor-pointer transition-transform hover:scale-105 disabled:opacity-50"
                style={{
                  backgroundColor: 'var(--c-primary)',
                  color: 'var(--c-primary-fg)',
                }}
              >
                <Camera className="h-4 w-4" />
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoSelect}
              className="hidden"
            />

            <h2 className="mt-4 text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              {displayName || user.username}
            </h2>
            <p className="text-xs font-data" style={{ color: 'var(--text-muted)' }}>
              @{user.username}
            </p>
            {(jobTitle || department) && (
              <p className="text-xs mt-1.5" style={{ color: 'var(--text-secondary)' }}>
                {[jobTitle, department].filter(Boolean).join(' • ')}
              </p>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 w-full">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingPhoto}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-50"
                style={{
                  backgroundColor: 'var(--c-primary)',
                  color: 'var(--c-primary-fg)',
                }}
              >
                <Camera className="h-3.5 w-3.5" />
                {uploadingPhoto ? 'Memproses...' : 'Upload Foto'}
              </button>
              {avatarUrl && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  disabled={uploadingPhoto}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer ui-hover-surface disabled:opacity-50"
                  style={{
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--c-error)',
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus
                </button>
              )}
            </div>

            <p className="text-[11px] mt-3 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Format JPG, PNG, atau WebP. Otomatis dicrop 1:1 dan dikompresi agar ringan.
            </p>
          </div>

          <div className="scada-card p-5 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Ringkasan Akun
            </div>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span style={{ color: 'var(--text-muted)' }}>Username</span>
                <span className="font-data font-semibold" style={{ color: 'var(--text-primary)' }}>
                  @{user.username}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span style={{ color: 'var(--text-muted)' }}>Status</span>
                <span
                  className="px-2 py-0.5 rounded-full text-[11px] font-bold"
                  style={{
                    backgroundColor: 'var(--c-success-bg)',
                    color: 'var(--c-success)',
                  }}
                >
                  Aktif
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span style={{ color: 'var(--text-muted)' }}>Terdaftar</span>
                <span className="font-data" style={{ color: 'var(--text-secondary)' }}>
                  {new Date(user.createdAt).toLocaleDateString('id-ID', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Form Profil & Ubah Password */}
        <div className="lg:col-span-2 space-y-6">
          <form onSubmit={handleSaveProfile} className="scada-card p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                  Informasi Pribadi & Kontak
                </h3>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  Perbarui nama tampilan, email, nomor HP/WhatsApp, dan informasi unit kerja.
                </p>
              </div>
            </div>

            {profileMsg && (
              <div
                className="flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold border fade-enter"
                style={
                  profileMsg.type === 'ok'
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
                {profileMsg.type === 'ok' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                )}
                <span>{profileMsg.text}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Nama Lengkap
                </label>
                <div className="relative">
                  <UserIcon
                    className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2"
                    style={{ color: 'var(--text-muted)' }}
                  />
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Nama tampilan"
                    className="scada-input w-full pl-9 pr-3 py-2 text-xs"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Email
                </label>
                <div className="relative">
                  <Mail
                    className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2"
                    style={{ color: 'var(--text-muted)' }}
                  />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@domain.com"
                    className="scada-input w-full pl-9 pr-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  No. HP / WhatsApp
                </label>
                <div className="relative">
                  <Phone
                    className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2"
                    style={{ color: 'var(--text-muted)' }}
                  />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="scada-input w-full pl-9 pr-3 py-2 text-xs font-data"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Jabatan
                </label>
                <div className="relative">
                  <Briefcase
                    className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2"
                    style={{ color: 'var(--text-muted)' }}
                  />
                  <input
                    type="text"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="Contoh: Teknisi Listrik / Operator"
                    className="scada-input w-full pl-9 pr-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Unit / Divisi
                </label>
                <div className="relative">
                  <Building2
                    className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2"
                    style={{ color: 'var(--text-muted)' }}
                  />
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="Contoh: UPBU Bandara Miangas"
                    className="scada-input w-full pl-9 pr-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Catatan / Bio
                </label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Catatan shift, keahlian, atau informasi tambahan..."
                  className="scada-input w-full px-3 py-2 text-xs resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-50"
                style={{
                  backgroundColor: 'var(--c-primary)',
                  color: 'var(--c-primary-fg)',
                }}
              >
                <Save className="h-3.5 w-3.5" />
                {savingProfile ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </form>

          {/* Ubah Password */}
          <form onSubmit={handleSavePassword} className="scada-card p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                  Keamanan & Ubah Password
                </h3>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  Gunakan password minimal 6 karakter yang kuat untuk melindungi akses inverter.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg border cursor-pointer ui-hover-surface"
                style={{
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-secondary)',
                }}
              >
                {showPw ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {showPw ? 'Sembunyikan' : 'Tampilkan'}
              </button>
            </div>

            {pwMsg && (
              <div
                className="flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold border fade-enter"
                style={
                  pwMsg.type === 'ok'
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
                {pwMsg.type === 'ok' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                )}
                <span>{pwMsg.text}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Password Saat Ini
                </label>
                <div className="relative">
                  <Lock
                    className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2"
                    style={{ color: 'var(--text-muted)' }}
                  />
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Password lama"
                    className="scada-input w-full pl-9 pr-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Password Baru
                </label>
                <div className="relative">
                  <Lock
                    className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2"
                    style={{ color: 'var(--text-muted)' }}
                  />
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="scada-input w-full pl-9 pr-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Konfirmasi Password
                </label>
                <div className="relative">
                  <Lock
                    className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2"
                    style={{ color: 'var(--text-muted)' }}
                  />
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi password baru"
                    className="scada-input w-full pl-9 pr-3 py-2 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={savingPw}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border cursor-pointer ui-hover-surface disabled:opacity-50"
                style={{
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                <Lock className="h-3.5 w-3.5" />
                {savingPw ? 'Memperbarui...' : 'Perbarui Password'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
