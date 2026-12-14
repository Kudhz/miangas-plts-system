import React, { useEffect, useState } from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';
import { api } from '../api';
import type { ApiStatusResponse } from '../types';

interface SystemPageProps {
  onForceRefresh: () => void;
}

export const SystemPage: React.FC<SystemPageProps> = ({ onForceRefresh }) => {
  const [status, setStatus] = useState<ApiStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.getStatus();
      setStatus(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-6">
      <section className="scada-panel p-5">
        <div
          className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div>
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              Status Integrasi DeyeCloud Open API
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Semua kredensial disimpan di backend (.env) dan tidak pernah diekspos ke browser
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={load}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Cek Status
            </button>
            <button
              type="button"
              onClick={onForceRefresh}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer"
              style={{ backgroundColor: 'var(--c-primary)', color: 'var(--c-primary-fg)' }}
            >
              Force Refresh Telemetri
            </button>
          </div>
        </div>

        {status && (
          <dl className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="scada-inset p-4">
              <dt className="text-xs" style={{ color: 'var(--text-muted)' }}>Base URL Region</dt>
              <dd className="font-data font-semibold mt-1" style={{ color: 'var(--text-primary)' }}>
                {status.deye.baseUrl}
              </dd>
            </div>
            <div className="scada-inset p-4">
              <dt className="text-xs" style={{ color: 'var(--text-muted)' }}>Token Session</dt>
              <dd className="font-data font-semibold mt-1" style={{ color: 'var(--accent-emerald)' }}>
                {status.deye.hasActiveToken ? 'AKTIF' : 'BELUM INISIALISASI'}
                {status.deye.tokenExpiresAt && (
                  <span className="font-normal ml-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                    (exp {new Date(status.deye.tokenExpiresAt).toLocaleDateString('id-ID')})
                  </span>
                )}
              </dd>
            </div>
            <div className="scada-inset p-4">
              <dt className="text-xs" style={{ color: 'var(--text-muted)' }}>Cache TTL Backend</dt>
              <dd className="font-data font-semibold mt-1" style={{ color: 'var(--text-primary)' }}>
                {status.deye.cacheTtlSeconds} detik (hemat kuota 100k/bulan)
              </dd>
            </div>
            <div className="scada-inset p-4">
              <dt className="text-xs" style={{ color: 'var(--text-muted)' }}>Sinkronisasi Terakhir</dt>
              <dd className="font-data font-semibold mt-1" style={{ color: 'var(--text-primary)' }}>
                {status.deye.lastFetchedAt
                  ? new Date(status.deye.lastFetchedAt).toLocaleString('id-ID')
                  : '-'}
              </dd>
            </div>
          </dl>
        )}
      </section>

      <section
        className="rounded-2xl border p-5 flex items-start gap-3"
        style={{
          backgroundColor: 'var(--accent-solar-bg)',
          borderColor: 'var(--accent-solar-border)',
        }}
      >
        <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" style={{ color: 'var(--accent-solar)' }} />
        <div className="text-sm space-y-1">
          <div className="font-bold" style={{ color: 'var(--text-primary)' }}>
            Checklist Keamanan Sebelum Production
          </div>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            1. Ganti password akun DeyeCloud dan klik Reset App Secret di developer.deyecloud.com,
            lalu perbarui file <span className="font-data font-semibold">.env</span> lokal.
            2. Tambahkan autentikasi login dashboard (misal Cloudflare Access atau reverse proxy auth)
            jika web ini dibuka ke internet publik.
          </p>
        </div>
      </section>
    </div>
  );
};
