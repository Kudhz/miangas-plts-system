import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ShieldAlert, CheckCircle2, RefreshCw, Send, AlertTriangle } from 'lucide-react';
import { api } from '../api';
import { CustomSelect } from './CustomSelect';
import type { InverterConfigResponse } from '../types';

interface ControlPageProps {
  inverterSn: string | null;
}

interface PendingCommand {
  title: string;
  action: string;
  summary: string;
  payload: Record<string, unknown>;
}

export const ControlPage: React.FC<ControlPageProps> = ({ inverterSn }) => {
  const [config, setConfig] = useState<InverterConfigResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [workMode, setWorkMode] = useState('ZERO_EXPORT_TO_LOAD');
  const [energyPattern, setEnergyPattern] = useState('BATTERY_FIRST');
  const [batteryMode, setBatteryMode] = useState('GRID_CHARGE');
  const [batteryAction, setBatteryAction] = useState<'on' | 'off'>('off');
  const [touStart, setTouStart] = useState('01:00');
  const [touEnd, setTouEnd] = useState('05:00');
  const [touPowerW, setTouPowerW] = useState(2000);
  const [touSoc, setTouSoc] = useState(30);

  const [pending, setPending] = useState<PendingCommand | null>(null);
  const [executing, setExecuting] = useState(false);
  const [lastResult, setLastResult] = useState<{ ok: boolean; message: string } | null>(null);

  const loadConfig = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getConfig(inverterSn ?? undefined);
      setConfig(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat konfigurasi inverter');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConfig();
  }, [inverterSn]);

  const confirmAndExecute = async () => {
    if (!pending || !inverterSn) return;
    setExecuting(true);
    setLastResult(null);
    try {
      const res = await api.executeControl({
        action: pending.action,
        deviceSn: inverterSn,
        payload: pending.payload,
        operator: 'Admin PLTS Miangas',
      });
      setLastResult({
        ok: res.ok,
        message: res.ok
          ? `Perintah berhasil dikirim (code ${res.code ?? '1000000'}) dan tercatat di Audit Log.`
          : `Ditolak oleh DeyeCloud (code ${res.code ?? '-'}): ${res.msg ?? 'Unknown error'}. Tetap tercatat di Audit Log.`,
      });
    } catch (err) {
      setLastResult({
        ok: false,
        message: err instanceof Error ? err.message : 'Gagal mengeksekusi perintah',
      });
    } finally {
      setExecuting(false);
      setPending(null);
    }
  };

  return (
    <div className="space-y-6">
      <section className="scada-panel p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            {config?.permissionGranted ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" style={{ color: 'var(--accent-emerald)' }} />
            ) : (
              <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" style={{ color: 'var(--accent-solar)' }} />
            )}
            <div>
              <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                Status Izin Commission Control DeyeCloud
              </h2>
              {loading ? (
                <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                  Memeriksa izin endpoint config/system, config/battery, dan config/tou...
                </p>
              ) : error ? (
                <p className="text-sm mt-1" style={{ color: 'var(--accent-danger)' }}>{error}</p>
              ) : config?.permissionGranted ? (
                <p className="text-sm font-medium mt-1" style={{ color: 'var(--accent-emerald)' }}>
                  Izin Commission Control aktif untuk Inverter SN{' '}
                  <span className="font-data">{config.deviceSn}</span>.
                </p>
              ) : (
                <div className="mt-1 space-y-1.5 text-sm">
                  <p className="font-medium" style={{ color: 'var(--accent-solar)' }}>
                    {config?.permissionMessage}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Semua form kontrol sudah terhubung ke endpoint resmi DeyeCloud Open API (
                    <span className="font-data">/v1.0/order/*</span>) dan otomatis mencatat Audit Log.
                    Agar perintah tidak ditolak (<span className="font-data">2101042</span>), pastikan
                    izin Commission Control di portal developer sudah aktif pada akun yang memegang hak kontrol station.
                  </p>
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={loadConfig}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer disabled:opacity-50"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Cek Ulang Izin
          </button>
        </div>

        {lastResult && (
          <div
            className="mt-4 rounded-xl px-4 py-3 text-sm font-medium border"
            style={
              lastResult.ok
                ? {
                    backgroundColor: 'var(--accent-emerald-bg)',
                    borderColor: 'var(--accent-emerald-border)',
                    color: 'var(--accent-emerald)',
                  }
                : {
                    backgroundColor: 'var(--accent-danger-bg)',
                    borderColor: 'var(--accent-danger-border)',
                    color: 'var(--accent-danger)',
                  }
            }
          >
            {lastResult.message}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="scada-panel p-5 space-y-5">
          <div>
            <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              System Work Mode & Prioritas
            </h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Mengatur perilaku ekspor grid dan prioritas suplai energi inverter
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <span className="text-xs font-semibold block mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Work Mode
              </span>
              <CustomSelect
                ariaLabel="Work Mode"
                value={workMode}
                onChange={setWorkMode}
                className="text-sm"
                options={[
                  { value: 'SELLING_FIRST', label: 'Selling First' },
                  { value: 'ZERO_EXPORT_TO_LOAD', label: 'Zero Export to Load' },
                  { value: 'ZERO_EXPORT_TO_CT', label: 'Zero Export to CT' },
                ]}
              />
            </div>
            <button
              type="button"
              onClick={() =>
                setPending({
                  title: 'Ubah System Work Mode',
                  action: 'workMode',
                  summary: `Mengubah Work Mode inverter ${inverterSn} menjadi ${workMode}.`,
                  payload: { workMode },
                })
              }
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-opacity hover:opacity-90 cursor-pointer"
              style={{ backgroundColor: 'var(--c-primary)', color: 'var(--c-primary-fg)' }}
            >
              <Send className="h-4 w-4" />
              Kirim Work Mode
            </button>
          </div>

          <div className="pt-4 border-t space-y-3" style={{ borderColor: 'var(--border-hairline)' }}>
            <div>
              <span className="text-xs font-semibold block mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Energy Pattern
              </span>
              <CustomSelect
                ariaLabel="Energy Pattern"
                value={energyPattern}
                onChange={setEnergyPattern}
                className="text-sm"
                options={[
                  { value: 'BATTERY_FIRST', label: 'Battery First (Prioritas Isi Baterai)' },
                  { value: 'LOAD_FIRST', label: 'Load First (Prioritas Suplai Beban)' },
                ]}
              />
            </div>
            <button
              type="button"
              onClick={() =>
                setPending({
                  title: 'Ubah Energy Pattern',
                  action: 'energyPattern',
                  summary: `Mengubah Energy Pattern inverter ${inverterSn} menjadi ${energyPattern}.`,
                  payload: { energyPattern },
                })
              }
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <Send className="h-4 w-4" />
              Kirim Energy Pattern
            </button>
          </div>
        </section>

        <section className="scada-panel p-5 space-y-5">
          <div>
            <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              Kontrol Baterai & Time of Use
            </h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Aktifkan mode charging atau atur jadwal Time-of-Use (TOU) dengan batas aman
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="text-xs font-semibold block mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Mode Baterai
              </span>
              <CustomSelect
                ariaLabel="Mode Baterai"
                value={batteryMode}
                onChange={setBatteryMode}
                className="text-sm"
                options={[
                  { value: 'GRID_CHARGE', label: 'Grid Charge' },
                  { value: 'GEN_CHARGE', label: 'Generator Charge' },
                ]}
              />
            </div>
            <div>
              <span className="text-xs font-semibold block mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Status
              </span>
              <CustomSelect
                ariaLabel="Status Mode Baterai"
                value={batteryAction}
                onChange={(v) => setBatteryAction(v as 'on' | 'off')}
                className="text-sm"
                options={[
                  { value: 'on', label: 'Aktif (ON)' },
                  { value: 'off', label: 'Nonaktif (OFF)' },
                ]}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              setPending({
                title: 'Kontrol Mode Charging Baterai',
                action: 'batteryMode',
                summary: `Mengatur ${batteryMode} menjadi ${batteryAction.toUpperCase()} pada inverter ${inverterSn}.`,
                payload: { batteryModeType: batteryMode, action: batteryAction },
              })
            }
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            <Send className="h-4 w-4" />
            Terapkan Mode Baterai
          </button>

          <div className="pt-4 border-t space-y-3" style={{ borderColor: 'var(--border-hairline)' }}>
            <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              Slot Time-of-Use (TOU)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <label className="block">
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Mulai</span>
                <input
                  type="time"
                  value={touStart}
                  onChange={(e) => setTouStart(e.target.value)}
                  className="scada-input mt-1 w-full px-2.5 py-1.5 text-sm font-data"
                />
              </label>
              <label className="block">
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Selesai</span>
                <input
                  type="time"
                  value={touEnd}
                  onChange={(e) => setTouEnd(e.target.value)}
                  className="scada-input mt-1 w-full px-2.5 py-1.5 text-sm font-data"
                />
              </label>
              <label className="block">
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Max (W)</span>
                <input
                  type="number"
                  min={500}
                  max={20000}
                  step={100}
                  value={touPowerW}
                  onChange={(e) => setTouPowerW(Number(e.target.value))}
                  className="scada-input mt-1 w-full px-2.5 py-1.5 text-sm font-data"
                />
              </label>
              <label className="block">
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>SOC (%)</span>
                <input
                  type="number"
                  min={15}
                  max={100}
                  value={touSoc}
                  onChange={(e) => setTouSoc(Number(e.target.value))}
                  className="scada-input mt-1 w-full px-2.5 py-1.5 text-sm font-data"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={() =>
                setPending({
                  title: 'Update Jadwal Time-of-Use (TOU)',
                  action: 'touSchedule',
                  summary: `Mengirim jadwal TOU ${touStart}–${touEnd}, Max ${touPowerW}W, Target SOC ${touSoc}% ke inverter ${inverterSn}.`,
                  payload: {
                    timeUseSettingItems: [
                      {
                        enableGeneration: true,
                        power: Math.min(20000, Math.max(500, touPowerW)),
                        soc: Math.min(100, Math.max(15, touSoc)),
                        time: touStart,
                      },
                    ],
                  },
                })
              }
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <Send className="h-4 w-4" />
              Kirim Jadwal TOU
            </button>
          </div>
        </section>
      </div>

      {pending &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 fade-enter"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-control-title"
          >
            <div className="scada-panel glass-frosted w-full max-w-md max-h-[88dvh] overflow-y-auto p-6">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" style={{ color: 'var(--accent-solar)' }} />
                <div>
                  <h3 id="confirm-control-title" className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                    Konfirmasi Eksekusi Kontrol Inverter
                  </h3>
                  <p className="text-sm mt-1.5" style={{ color: 'var(--text-secondary)' }}>
                    {pending.summary}
                  </p>
                  <pre className="scada-inset mt-3 p-3 text-xs font-data overflow-x-auto" style={{ color: 'var(--text-secondary)' }}>
                    {JSON.stringify(pending.payload, null, 2)}
                  </pre>
                </div>
              </div>
              <div className="mt-5 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setPending(null)}
                  disabled={executing}
                  className="px-4 py-2 rounded-xl border text-sm font-medium cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={confirmAndExecute}
                  disabled={executing}
                  className="px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50"
                  style={{ backgroundColor: 'var(--c-primary)', color: 'var(--c-primary-fg)' }}
                >
                  {executing ? 'Mengirim...' : 'Ya, Kirim Perintah'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
