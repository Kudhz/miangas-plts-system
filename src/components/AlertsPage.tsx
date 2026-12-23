import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw, Siren } from 'lucide-react';
import { api } from '../api';
import type { AlertItem, AlertsResponse } from '../types';

const WINDOW_OPTIONS = [
  { days: 30, label: '30 Hari' },
  { days: 90, label: '90 Hari' },
  { days: 180, label: '180 Hari' },
];

const fmtTime = (unixSec: number | null | undefined) =>
  unixSec && unixSec > 0
    ? new Date(unixSec * 1000).toLocaleString('id-ID', {
        timeZone: 'Asia/Makassar',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      })
    : '-';

const LEVEL_LABEL: Record<number, string> = { 0: 'Notice', 1: 'Warning', 2: 'Failure' };

function LevelBadge({ level }: { level: number }) {
  const styles: Record<number, React.CSSProperties> = {
    0: { backgroundColor: 'var(--bg-subtle)', color: 'var(--text-secondary)' },
    1: {
      backgroundColor: 'var(--accent-amber-bg, #fef3c7)',
      color: 'var(--accent-amber, #b45309)',
    },
    2: {
      backgroundColor: 'var(--accent-danger-bg)',
      color: 'var(--accent-danger)',
    },
  };
  return (
    <span
      className="text-[11px] font-data font-bold px-2 py-0.5 rounded-full whitespace-nowrap"
      style={styles[level] ?? styles[0]}
    >
      {LEVEL_LABEL[level] ?? `L${level}`}
    </span>
  );
}

function StatusBadge({ status }: { status: number }) {
  const open = status === 1;
  return (
    <span
      className="text-[11px] font-data font-bold px-2 py-0.5 rounded-full whitespace-nowrap"
      style={
        open
          ? { backgroundColor: 'var(--accent-danger-bg)', color: 'var(--accent-danger)' }
          : {
              backgroundColor: 'var(--accent-emerald-bg)',
              color: 'var(--accent-emerald)',
            }
      }
    >
      {open ? 'AKTIF' : 'SELESAI'}
    </span>
  );
}

interface StatCardProps {
  label: string;
  value: number;
  color: string;
  icon: React.ReactNode;
}

const StatCard: React.FC<StatCardProps> = ({ label, value, color, icon }) => (
  <div className="scada-card p-4 flex items-center gap-3">
    <span
      className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
      style={{ backgroundColor: 'var(--bg-subtle)', color }}
    >
      {icon}
    </span>
    <div>
      <div className="text-2xl font-bold font-data" style={{ color: 'var(--text-primary)' }}>
        {value}
      </div>
      <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
        {label}
      </div>
    </div>
  </div>
);

export const AlertsPage: React.FC = () => {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<AlertsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAlerts = useCallback(async (windowDays: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getAlerts(windowDays);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat log alert/fault');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAlerts(days);
  }, [days, fetchAlerts]);

  const summary = data?.summary;
  const alerts: AlertItem[] = data?.alerts ?? [];

  return (
    <div className="space-y-6">
      <section className="scada-panel overflow-hidden">
        <div
          className="px-5 py-4 border-b flex flex-wrap items-start justify-between gap-3"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div>
            <h2 className="text-base font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
              <Siren className="h-5 w-5" style={{ color: 'var(--accent-danger)' }} />
              Alert & Fault Log
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Riwayat alarm/fault dari DeyeCloud — {data?.station.name ?? 'station'} · Inverter SN{' '}
              {data?.inverterSn ?? '-'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {WINDOW_OPTIONS.map((opt) => (
              <button
                key={opt.days}
                type="button"
                onClick={() => setDays(opt.days)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                style={
                  days === opt.days
                    ? {
                        backgroundColor: 'var(--c-primary-bg)',
                        color: 'var(--c-primary)',
                        fontWeight: 700,
                      }
                    : { color: 'var(--text-muted)' }
                }
              >
                {opt.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => fetchAlerts(days)}
              disabled={loading}
              title="Muat ulang"
              aria-label="Muat ulang log alert"
              className="h-8 w-8 rounded-lg border flex items-center justify-center cursor-pointer disabled:opacity-50"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 p-5">
          <StatCard label="Total Event" value={summary?.total ?? 0} color="var(--text-primary)" icon={<AlertTriangle className="h-5 w-5" />} />
          <StatCard label="Masih Aktif" value={summary?.open ?? 0} color="var(--accent-danger)" icon={<Siren className="h-5 w-5" />} />
          <StatCard label="Failure" value={summary?.failure ?? 0} color="var(--accent-danger)" icon={<AlertTriangle className="h-5 w-5" />} />
          <StatCard label="Warning" value={summary?.warning ?? 0} color="#b45309" icon={<AlertTriangle className="h-5 w-5" />} />
          <StatCard label="Notice" value={summary?.notice ?? 0} color="var(--text-secondary)" icon={<AlertTriangle className="h-5 w-5" />} />
        </div>
      </section>

      {error && (
        <div
          className="rounded-2xl border px-4 py-3 text-sm font-medium"
          style={{
            backgroundColor: 'var(--c-error-bg)',
            borderColor: 'var(--accent-danger-border)',
            color: 'var(--c-error)',
          }}
        >
          Gagal memuat log alert/fault: {error}
        </div>
      )}

      <section className="scada-panel overflow-hidden">
        {loading && !data ? (
          <div className="p-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            Memuat log alert dari DeyeCloud...
          </div>
        ) : alerts.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <CheckCircle2 className="h-10 w-10 mx-auto" style={{ color: 'var(--accent-emerald)' }} />
            <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              Tidak ada fault/alert pada {days} hari terakhir
            </p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Inverter dan station dalam kondisi normal menurut catatan DeyeCloud.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr
                  className="border-b text-xs"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <th className="px-5 py-3 font-semibold">Waktu Mulai</th>
                  <th className="px-5 py-3 font-semibold">Waktu Selesai</th>
                  <th className="px-5 py-3 font-semibold">Level</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Alert</th>
                  <th className="px-5 py-3 font-semibold">Kode</th>
                  <th className="px-5 py-3 font-semibold">Perangkat</th>
                  <th className="px-5 py-3 font-semibold">Penyebab & Solusi</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
                {alerts.map((a, idx) => (
                  <tr key={a.alertId ?? `${a.alertStartTime}-${a.alertCode}-${idx}`}>
                    <td className="px-5 py-3 font-data whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>
                      {fmtTime(a.alertStartTime)}
                    </td>
                    <td className="px-5 py-3 font-data whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>
                      {fmtTime(a.alertEndTime)}
                    </td>
                    <td className="px-5 py-3">
                      <LevelBadge level={a.level} />
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={a.status} />
                    </td>
                    <td className="px-5 py-3">
                      <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {a.alertName}
                      </div>
                      {a.description && (
                        <div className="text-xs mt-0.5 max-w-xs" style={{ color: 'var(--text-muted)' }}>
                          {a.description}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3 font-data" style={{ color: 'var(--text-muted)' }}>
                      {a.alertCode ?? '-'}
                    </td>
                    <td className="px-5 py-3 font-data text-xs" style={{ color: 'var(--text-muted)' }}>
                      {a.deviceSn ?? '-'}
                      {a.source === 'station' && (
                        <div className="text-[10px]">station</div>
                      )}
                    </td>
                    <td className="px-5 py-3 text-xs max-w-xs" style={{ color: 'var(--text-secondary)' }}>
                      {a.reason && <div>Sebab: {a.reason}</div>}
                      {a.solution && <div>Solusi: {a.solution}</div>}
                      {!a.reason && !a.solution && '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
        Sumber: DeyeCloud Open API (device/alertList & station/alertList). Waktu ditampilkan zona
        WITA (Asia/Makassar).
      </p>
    </div>
  );
};
