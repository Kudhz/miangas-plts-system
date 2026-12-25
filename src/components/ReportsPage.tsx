import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts';
import { Download, FileJson, Printer, Calendar, TrendingUp, Zap, Sun, Battery, PlugZap } from 'lucide-react';
import { api } from '../api';
import { CustomSelect } from './CustomSelect';
import type { EnergyReportResponse, IntradayResponse, ThemeMode } from '../types';

interface ReportsPageProps {
  theme: ThemeMode;
}

const MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const getLocalDateStr = (d: Date) => {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

export const ReportsPage: React.FC<ReportsPageProps> = ({ theme }) => {
  const now = new Date();
  const [period, setPeriod] = useState<'daily' | 'monthly'>('monthly');
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [intradayDate, setIntradayDate] = useState(() => getLocalDateStr(now));

  const [report, setReport] = useState<EnergyReportResponse | null>(null);
  const [intraday, setIntraday] = useState<IntradayResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reportReqIdRef = useRef(0);
  const intradayReqIdRef = useRef(0);

  const loadReport = useCallback(async () => {
    const reqId = ++reportReqIdRef.current;
    setLoading(true);
    setError(null);
    try {
      const rep = await api.getEnergyReport(period, year, period === 'daily' ? month : undefined);
      if (reqId !== reportReqIdRef.current) return;
      setReport(rep);
    } catch (err) {
      if (reqId !== reportReqIdRef.current) return;
      setError(err instanceof Error ? err.message : 'Gagal memuat laporan energi');
    } finally {
      if (reqId === reportReqIdRef.current) {
        setLoading(false);
      }
    }
  }, [period, year, month]);

  const loadIntraday = useCallback(async () => {
    const reqId = ++intradayReqIdRef.current;
    try {
      const intra = await api.getIntraday(intradayDate);
      if (reqId !== intradayReqIdRef.current) return;
      setIntraday(intra);
    } catch {
      // keep previous intraday data if date has no points or fails transiently
    }
  }, [intradayDate]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  useEffect(() => {
    loadIntraday();
  }, [loadIntraday]);

  const tooltipBg = theme === 'dark' ? '#1C252E' : '#FFFFFF';
  const tooltipBorder = theme === 'dark' ? 'rgba(145,158,171,0.24)' : '#E5E7EB';
  const tooltipText = theme === 'dark' ? '#FFFFFF' : '#1C252E';

  const csvUrl = api.getExportUrl(period, 'csv', year, period === 'daily' ? month : undefined);
  const jsonUrl = api.getExportUrl(period, 'json', year, period === 'daily' ? month : undefined);

  return (
    <div className="space-y-6">
      {/* Adaptive Analysis Hero Banner */}
      <section
        className="rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border transition-colors"
        style={{
          backgroundColor: 'var(--bg-hero)',
          borderColor: 'var(--bg-hero-border)',
        }}
      >
        <div className="space-y-1.5">
          <div
            className="inline-flex items-center gap-2 px-3 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wide"
            style={{ backgroundColor: 'var(--c-primary-bg)', color: 'var(--c-primary)' }}
          >
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--c-primary)' }} />
            <span>Miangas PLTS System • Laporan Energi</span>
          </div>
          <h1
            className="text-xl sm:text-2xl font-bold tracking-tight"
            style={{ color: 'var(--hero-title)' }}
          >
            {period === 'monthly'
              ? `Laporan Bulanan Miangas PLTS — ${year}`
              : `Laporan Harian Miangas PLTS — ${MONTHS[month - 1]} ${year}`}
          </h1>
          <p className="text-xs sm:text-sm" style={{ color: 'var(--hero-text)' }}>
            Produksi PV, pemakaian beban, siklus baterai, dan beban puncak langsung dari DeyeCloud Open API.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <a
            href={csvUrl}
            download
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold shadow-xs transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--c-primary)', color: 'var(--c-primary-fg)' }}
          >
            <Download className="h-4 w-4" />
            Export CSV (Excel)
          </a>
          <a
            href={jsonUrl}
            download
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold border transition-colors"
            style={{
              backgroundColor: 'var(--bg-hero-card)',
              borderColor: 'var(--bg-hero-card-border)',
              color: 'var(--hero-title)',
            }}
          >
            <FileJson className="h-4 w-4" />
            JSON
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-hero-card)',
              borderColor: 'var(--bg-hero-card-border)',
              color: 'var(--hero-title)',
            }}
          >
            <Printer className="h-4 w-4" />
            PDF
          </button>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="scada-panel p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div
            className="inline-flex p-1 rounded-xl border"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <button
              type="button"
              onClick={() => setPeriod('daily')}
              className="px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
              style={
                period === 'daily'
                  ? { backgroundColor: 'var(--c-primary)', color: '#FFFFFF' }
                  : { color: 'var(--text-muted)' }
              }
            >
              Per Hari
            </button>
            <button
              type="button"
              onClick={() => setPeriod('monthly')}
              className="px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
              style={
                period === 'monthly'
                  ? { backgroundColor: 'var(--c-primary)', color: '#FFFFFF' }
                  : { color: 'var(--text-muted)' }
              }
            >
              Per Bulan
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
            <CustomSelect
              ariaLabel="Pilih tahun"
              value={String(year)}
              onChange={(v) => setYear(Number(v))}
              mono
              className="w-28 text-xs"
              options={[now.getFullYear() - 1, now.getFullYear()].map((y) => ({
                value: String(y),
                label: String(y),
              }))}
            />

            {period === 'daily' && (
              <CustomSelect
                ariaLabel="Pilih bulan"
                value={String(month)}
                onChange={(v) => setMonth(Number(v))}
                className="w-40 text-xs"
                options={MONTHS.map((mName, idx) => ({
                  value: String(idx + 1),
                  label: mName,
                }))}
              />
            )}
          </div>
        </div>

        <span className="text-xs font-data" style={{ color: 'var(--text-muted)' }}>
          {report ? `${report.rows.length} periode tercatat` : 'Memuat...'}
        </span>
      </section>

      {error && (
        <div
          className="rounded-xl p-4 text-sm font-medium border"
          style={{
            backgroundColor: 'var(--c-error-bg)',
            borderColor: 'var(--accent-danger-border)',
            color: 'var(--c-error)',
          }}
        >
          {error}
        </div>
      )}

      {/* 5 Summary Cards (Compact 2x2 on mobile, 5-col on desktop) */}
      {report && (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-2.5 sm:gap-5">
          <div className="scada-panel p-3 sm:p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[11px] sm:text-xs font-semibold leading-tight" style={{ color: 'var(--text-muted)' }}>
                Total Produksi PV
              </span>
              <div
                className="h-7 w-7 sm:h-9 sm:w-9 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--c-primary-bg)', color: 'var(--c-primary)' }}
              >
                <Sun className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </div>
            </div>
            <div className="mt-2 sm:mt-3 text-lg sm:text-2xl font-bold font-data leading-tight" style={{ color: 'var(--text-primary)' }}>
              {report.totals.productionKwh.toLocaleString('id-ID')}{' '}
              <span className="text-[11px] sm:text-xs font-medium" style={{ color: 'var(--text-muted)' }}>kWh</span>
            </div>
            <div className="mt-2 sm:mt-2.5 flex items-center gap-1.5 text-[10px] sm:text-[11px]">
              <span className="px-1.5 sm:px-2 py-0.5 rounded-md font-bold" style={{ backgroundColor: 'var(--c-primary-bg)', color: 'var(--c-primary)' }}>
                Avg {report.totals.avgDailyKwh} kWh/{period === 'monthly' ? 'bln' : 'hari'}
              </span>
            </div>
          </div>

          <div className="scada-panel p-3 sm:p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[11px] sm:text-xs font-semibold leading-tight" style={{ color: 'var(--text-muted)' }}>
                Total Pemakaian
              </span>
              <div
                className="h-7 w-7 sm:h-9 sm:w-9 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--c-info-bg)', color: 'var(--c-info)' }}
              >
                <Zap className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </div>
            </div>
            <div className="mt-2 sm:mt-3 text-lg sm:text-2xl font-bold font-data leading-tight" style={{ color: 'var(--text-primary)' }}>
              {report.totals.consumptionKwh.toLocaleString('id-ID')}{' '}
              <span className="text-[11px] sm:text-xs font-medium" style={{ color: 'var(--text-muted)' }}>kWh</span>
            </div>
            <div className="mt-2 sm:mt-2.5 text-[10px] sm:text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
              Periode terpilih
            </div>
          </div>

          <div className="scada-panel p-3 sm:p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[11px] sm:text-xs font-semibold leading-tight" style={{ color: 'var(--text-muted)' }}>
                Pemakaian PLN
              </span>
              <div
                className="h-7 w-7 sm:h-9 sm:w-9 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--c-warning-bg)', color: 'var(--c-warning)' }}
              >
                <PlugZap className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </div>
            </div>
            <div className="mt-2 sm:mt-3 text-lg sm:text-2xl font-bold font-data leading-tight" style={{ color: 'var(--text-primary)' }}>
              {report.totals.gridImportKwh.toLocaleString('id-ID')}{' '}
              <span className="text-[11px] sm:text-xs font-medium" style={{ color: 'var(--text-muted)' }}>kWh</span>
            </div>
            <div className="mt-2 sm:mt-2.5 text-[10px] sm:text-[11px] font-data truncate" style={{ color: 'var(--text-muted)' }}>
              Ekspor: {report.totals.gridExportKwh.toLocaleString('id-ID')} kWh
            </div>
          </div>

          <div className="scada-panel p-3 sm:p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[11px] sm:text-xs font-semibold leading-tight" style={{ color: 'var(--text-muted)' }}>
                Beban Puncak (Maks)
              </span>
              <div
                className="h-7 w-7 sm:h-9 sm:w-9 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--c-warning-bg)', color: 'var(--c-warning)' }}
              >
                <TrendingUp className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </div>
            </div>
            <div className="mt-2 sm:mt-3 text-lg sm:text-2xl font-bold font-data leading-tight" style={{ color: 'var(--text-primary)' }}>
              {Math.max(report.totals.maxPeakLoadW ?? 0, intraday?.peakLoadW ?? 0).toLocaleString('id-ID')}{' '}
              <span className="text-[11px] sm:text-xs font-medium" style={{ color: 'var(--text-muted)' }}>W</span>
            </div>
            <div className="mt-2 sm:mt-2.5 text-[10px] sm:text-[11px] font-data truncate" style={{ color: 'var(--text-muted)' }}>
              {report.totals.maxPeakLoadDate
                ? `${report.totals.maxPeakLoadDate}${report.totals.maxPeakLoadTime ? ` · ${report.totals.maxPeakLoadTime}` : ''}`
                : `Intraday: ${intraday?.peakLoadW ?? 0} W`}
            </div>
          </div>

          <div className="scada-panel p-3 sm:p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[11px] sm:text-xs font-semibold leading-tight" style={{ color: 'var(--text-muted)' }}>
                Siklus Baterai
              </span>
              <div
                className="h-7 w-7 sm:h-9 sm:w-9 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--c-secondary-bg)', color: 'var(--c-secondary)' }}
              >
                <Battery className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </div>
            </div>
            <div className="mt-2 sm:mt-3 text-lg sm:text-2xl font-bold font-data leading-tight" style={{ color: 'var(--text-primary)' }}>
              {report.totals.chargeKwh.toLocaleString('id-ID')}{' '}
              <span className="text-[11px] sm:text-xs font-medium" style={{ color: 'var(--text-muted)' }}>kWh</span>
            </div>
            <div className="mt-2 sm:mt-2.5 text-[10px] sm:text-[11px] font-data truncate" style={{ color: 'var(--text-muted)' }}>
              Discharge: {report.totals.dischargeKwh.toLocaleString('id-ID')} kWh
            </div>
          </div>
        </div>
      )}

      {/* Charts Row (KawanCPNS Emerald Bar Chart + Intraday Peak Curve) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="scada-panel p-5 lg:col-span-7">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                Progres Produksi vs Pemakaian
              </h3>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Perbandingan energi kWh ({period === 'daily' ? `${MONTHS[month - 1]} ${year}` : `Tahun ${year}`})
              </p>
            </div>
          </div>
          <div className="h-64">
            {loading ? (
              <div className="h-full flex items-center justify-center text-xs" style={{ color: 'var(--text-muted)' }}>
                Memuat grafik laporan...
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report?.rows ?? []} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="label" stroke="var(--chart-axis)" fontSize={11} />
                  <YAxis stroke="var(--chart-axis)" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: tooltipBg,
                      borderColor: tooltipBorder,
                      borderRadius: 12,
                      fontSize: 12,
                      color: tooltipText,
                    }}
                  />
                  <Bar dataKey="productionKwh" name="Produksi PV (kWh)" fill="#007aff" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="consumptionKwh" name="Pemakaian (kWh)" fill="#38bdf8" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="gridImportKwh" name="Impor PLN (kWh)" fill="#FFAB00" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="scada-panel p-5 lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                Kurva Beban Puncak
              </h3>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Peak <strong className="font-data">{intraday?.peakLoadW ?? 0} W</strong> • Avg{' '}
                <span className="font-data">{intraday?.avgLoadW ?? 0} W</span>
              </p>
            </div>
            <input
              type="date"
              aria-label="Pilih tanggal kurva beban puncak"
              value={intradayDate}
              onChange={(e) => setIntradayDate(e.target.value)}
              className="scada-input px-2.5 py-1 text-xs font-data"
            />
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={intraday?.points ?? []} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                <XAxis dataKey="time" stroke="var(--chart-axis)" fontSize={10} />
                <YAxis stroke="var(--chart-axis)" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: 12,
                    fontSize: 12,
                    color: tooltipText,
                  }}
                />
                <Area type="monotone" dataKey="loadW" name="Beban (W)" stroke="#00B8D9" strokeWidth={2.5} fill="#00B8D9" fillOpacity={0.16} />
                <Area type="monotone" dataKey="pvW" name="Solar PV (W)" stroke="#00A76F" strokeWidth={2} fill="#00A76F" fillOpacity={0.14} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Data Table */}
      <section className="scada-panel overflow-hidden">
        <div className="px-5 py-4 border-b" style={{ borderColor: 'var(--border-hairline)' }}>
          <h3 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
            Rincian Data Energi ({period === 'daily' ? 'Harian' : 'Bulanan'})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr
                className="border-b text-[11px] uppercase tracking-wider"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-muted)',
                }}
              >
                <th className="px-5 py-3.5 font-bold">Periode</th>
                <th className="px-5 py-3.5 font-bold">Produksi PV (kWh)</th>
                <th className="px-5 py-3.5 font-bold">Pemakaian (kWh)</th>
                <th className="px-5 py-3.5 font-bold">Beban Puncak (W)</th>
                <th className="px-5 py-3.5 font-bold">Charge (kWh)</th>
                <th className="px-5 py-3.5 font-bold">Discharge (kWh)</th>
                <th className="px-5 py-3.5 font-bold">Impor PLN (kWh)</th>
                <th className="px-5 py-3.5 font-bold">Ekspor PLN (kWh)</th>
                <th className="px-5 py-3.5 font-bold">Full Power (h)</th>
              </tr>
            </thead>
            <tbody className="divide-y font-data" style={{ borderColor: 'var(--border-hairline)' }}>
              {(report?.rows ?? []).length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-5 py-8 text-center font-sans text-sm" style={{ color: 'var(--text-muted)' }}>
                    {loading ? 'Memuat data...' : 'Tidak ada data pada periode yang dipilih.'}
                  </td>
                </tr>
              ) : (
                report?.rows.map((r) => (
                  <tr key={r.label} style={{ borderColor: 'var(--border-hairline)' }}>
                    <td className="px-5 py-3.5 font-bold" style={{ color: 'var(--text-primary)' }}>
                      {r.label}
                    </td>
                    <td className="px-5 py-3.5 font-bold" style={{ color: 'var(--c-primary)' }}>
                      {r.productionKwh.toFixed(2)}
                    </td>
                    <td className="px-5 py-3.5 font-bold" style={{ color: 'var(--c-info)' }}>
                      {r.consumptionKwh.toFixed(2)}
                    </td>
                    <td className="px-5 py-3.5">
                      {r.peakLoadW !== null ? (
                        <>
                          <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
                            {r.peakLoadW.toLocaleString('id-ID')} W
                          </span>
                          <span
                            className="ml-2 text-[10px] font-sans font-bold px-2 py-0.5 rounded-full"
                            style={{ backgroundColor: 'var(--c-warning-bg)', color: 'var(--c-warning-text)' }}
                          >
                            {r.peakLoadTime ? `Maks ${r.peakLoadTime}` : 'Maks'}
                          </span>
                        </>
                      ) : (
                        <span className="text-xs font-sans" style={{ color: 'var(--text-muted)' }}>
                          —
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5" style={{ color: 'var(--c-secondary)' }}>
                      {r.chargeKwh.toFixed(2)}
                    </td>
                    <td className="px-5 py-3.5" style={{ color: 'var(--text-secondary)' }}>
                      {r.dischargeKwh.toFixed(2)}
                    </td>
                    <td className="px-5 py-3.5 font-bold" style={{ color: 'var(--c-warning)' }}>
                      {r.gridImportKwh.toFixed(2)}
                    </td>
                    <td className="px-5 py-3.5" style={{ color: 'var(--text-muted)' }}>
                      {r.gridExportKwh.toFixed(2)}
                    </td>
                    <td className="px-5 py-3.5" style={{ color: 'var(--text-muted)' }}>
                      {r.fullPowerHours.toFixed(2)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
