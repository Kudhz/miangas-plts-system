import React, { useCallback, useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  PlugZap,
  RefreshCw,
  Zap,
  Activity,
  Gauge,
  Wallet,
  Sun,
  Calendar,
  Info,
  ArrowDownToLine,
} from 'lucide-react';
import { api } from '../api';
import { CustomSelect } from './CustomSelect';
import type { PlnResponse, PlnUsageTotals, ThemeMode } from '../types';

interface PlnPageProps {
  theme: ThemeMode;
}

const PLN_TARIFF_CLASS = 'P-1/TR';
const PLN_P1_RATE = 1699.53;
const PLN_POWER_KVA = 35;
// Rekening minimum = 40 × daya (kVA) × tarif = setara 1.400 kWh/bulan
const PLN_MIN_KWH = 40 * PLN_POWER_KVA;
const PLN_MIN_BILL = PLN_MIN_KWH * PLN_P1_RATE;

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

const fmtKwh = (n: number) =>
  n.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const fmtW = (n: number) => Math.round(n).toLocaleString('id-ID');

const fmtRp = (n: number) =>
  `Rp ${Math.round(n).toLocaleString('id-ID', { maximumFractionDigits: 0 })}`;

const emptyTotals: PlnUsageTotals = {
  productionKwh: 0,
  consumptionKwh: 0,
  importKwh: 0,
  exportKwh: 0,
};

interface PlnSavings {
  withoutPltsRp: number;
  actualBillRp: number;
  minimumApplied: boolean;
  savedKwh: number;
  savedRp: number;
  selfSufficiencyPct: number;
}

const emptySavings: PlnSavings = {
  withoutPltsRp: 0,
  actualBillRp: 0,
  minimumApplied: false,
  savedKwh: 0,
  savedRp: 0,
  selfSufficiencyPct: 0,
};

export const PlnPage: React.FC<PlnPageProps> = ({ theme }) => {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [data, setData] = useState<PlnResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPln = useCallback(
    async (manual = false) => {
      if (manual) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const res = await api.getPlnData(year, month);
        setData(res);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal memuat data PLN');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [year, month]
  );

  useEffect(() => {
    loadPln();
  }, [loadPln]);

  const grid = data?.live.grid;
  const dailyTotals = data?.usage.daily.totals ?? emptyTotals;
  const monthlyTotals = data?.usage.monthly.totals ?? emptyTotals;
  const gridIsActive =
    (grid?.totalPowerW ?? 0) > 5 ||
    (grid?.status ?? '').toLowerCase().includes('purchasing');

  const avgVoltage =
    grid && grid.phases.length > 0
      ? grid.phases.reduce((a, p) => a + p.voltageV, 0) / grid.phases.length
      : 0;

  const tooltipBg = theme === 'dark' ? '#1C252E' : '#FFFFFF';
  const tooltipBorder = theme === 'dark' ? 'rgba(145,158,171,0.24)' : '#E5E7EB';
  const tooltipText = theme === 'dark' ? '#FFFFFF' : '#1C252E';

  const calcMonthSavings = (totals: PlnUsageTotals, hasData: boolean): PlnSavings => {
    if (!hasData) return emptySavings;
    const energyBillRp = totals.importKwh * PLN_P1_RATE;
    const actualBillRp = Math.max(energyBillRp, PLN_MIN_BILL);
    const withoutPltsRp = Math.max(totals.consumptionKwh * PLN_P1_RATE, PLN_MIN_BILL);
    const savedKwh = Math.max(0, totals.consumptionKwh - totals.importKwh);
    const savedRp = Math.max(0, withoutPltsRp - actualBillRp);
    const selfSufficiencyPct =
      totals.consumptionKwh > 0
        ? Math.min(100, (savedKwh / totals.consumptionKwh) * 100)
        : 0;
    return {
      withoutPltsRp,
      actualBillRp,
      minimumApplied: energyBillRp < PLN_MIN_BILL,
      savedKwh,
      savedRp,
      selfSufficiencyPct,
    };
  };

  const calcYearSavings = (rows: Array<{ consumptionKwh: number; importKwh: number; productionKwh: number }>): PlnSavings => {
    const activeRows = rows.filter(
      (r) => r.consumptionKwh > 0 || r.importKwh > 0 || r.productionKwh > 0
    );
    if (activeRows.length === 0) return emptySavings;

    let withoutPltsRp = 0;
    let actualBillRp = 0;
    let minimumApplied = false;
    let savedKwh = 0;
    let totalConsumption = 0;

    for (const row of activeRows) {
      const energyBill = row.importKwh * PLN_P1_RATE;
      if (energyBill < PLN_MIN_BILL) minimumApplied = true;
      actualBillRp += Math.max(energyBill, PLN_MIN_BILL);
      withoutPltsRp += Math.max(row.consumptionKwh * PLN_P1_RATE, PLN_MIN_BILL);
      savedKwh += Math.max(0, row.consumptionKwh - row.importKwh);
      totalConsumption += row.consumptionKwh;
    }

    return {
      withoutPltsRp,
      actualBillRp,
      minimumApplied,
      savedKwh,
      savedRp: Math.max(0, withoutPltsRp - actualBillRp),
      selfSufficiencyPct:
        totalConsumption > 0 ? Math.min(100, (savedKwh / totalConsumption) * 100) : 0,
    };
  };

  const monthSavings = calcMonthSavings(
    dailyTotals,
    (data?.usage.daily.rows.length ?? 0) > 0
  );
  const yearSavings = calcYearSavings(data?.usage.monthly.rows ?? []);

  const dailyChartRows = (data?.usage.daily.rows ?? []).map((r) => ({
    label: r.label,
    name: `Tgl ${r.day}`,
    importKwh: r.importKwh,
    consumptionKwh: r.consumptionKwh,
  }));

  const monthlyChartRows = (data?.usage.monthly.rows ?? []).map((r) => ({
    label: String(r.month).padStart(2, '0'),
    name: MONTHS[r.month - 1]?.slice(0, 3) ?? r.label,
    importKwh: r.importKwh,
    consumptionKwh: r.consumptionKwh,
  }));

  const savingsCard = (
    title: string,
    subtitle: string,
    savings: PlnSavings,
    totals: PlnUsageTotals,
    icon: React.ReactNode
  ) => (
    <div className="scada-panel p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
            {title}
          </h3>
          <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {subtitle}
          </p>
        </div>
        <div
          className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
          style={{ backgroundColor: 'var(--c-primary-bg)', color: 'var(--c-primary)' }}
        >
          {icon}
        </div>
      </div>

      <div
        className="rounded-xl p-4 border"
        style={{
          backgroundColor: 'var(--bg-subtle)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
          Estimasi Penghematan
        </div>
        <div
          className="text-2xl font-bold font-data mt-1"
          style={{ color: 'var(--c-primary)' }}
        >
          {fmtRp(savings.savedRp)}
        </div>
        <div className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
          {fmtKwh(savings.savedKwh)} kWh tidak dibeli dari PLN
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 text-xs">
        <div>
          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Pemakaian beban
          </div>
          <div className="font-data font-bold mt-0.5" style={{ color: 'var(--text-primary)' }}>
            {fmtKwh(totals.consumptionKwh)} kWh
          </div>
        </div>
        <div>
          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Impor dari PLN
          </div>
          <div className="font-data font-bold mt-0.5" style={{ color: 'var(--c-warning)' }}>
            {fmtKwh(totals.importKwh)} kWh
          </div>
        </div>
        <div>
          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Estimasi tagihan PLN
          </div>
          <div className="font-data font-bold mt-0.5" style={{ color: 'var(--text-primary)' }}>
            {fmtRp(savings.actualBillRp)}
          </div>
          {savings.minimumApplied && (
            <div className="text-[10px] mt-0.5" style={{ color: 'var(--c-warning)' }}>
              Terkena rekening minimum
            </div>
          )}
        </div>
        <div>
          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Tanpa PLTS
          </div>
          <div className="font-data font-semibold mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {fmtRp(savings.withoutPltsRp)}
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between text-[11px] mb-1.5">
          <span style={{ color: 'var(--text-muted)' }}>Kemandirian energi</span>
          <span className="font-data font-bold" style={{ color: 'var(--c-primary)' }}>
            {savings.selfSufficiencyPct.toFixed(1)}%
          </span>
        </div>
        <div
          className="h-2 rounded-full overflow-hidden"
          style={{ backgroundColor: 'var(--bg-subtle)' }}
        >
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: `${Math.max(0, Math.min(100, savings.selfSufficiencyPct))}%`,
              backgroundColor: 'var(--c-primary)',
            }}
          />
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Hero */}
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
            style={{ backgroundColor: 'var(--c-warning-bg)', color: 'var(--c-warning-text)' }}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: 'var(--c-warning)' }}
            />
            <span>Miangas PLTS System • PLN Grid</span>
          </div>
          <h1
            className="text-xl sm:text-2xl font-bold tracking-tight"
            style={{ color: 'var(--hero-title)' }}
          >
            PLN &amp; Analisa Penghematan
          </h1>
          <p className="text-xs sm:text-sm" style={{ color: 'var(--hero-text)' }}>
            Tegangan, arus, daya, dan energi impor dari PLN (DeyeCloud) beserta estimasi penghematan
            dari PLTS dan baterai.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-2.5 shrink-0">
          <div
            className="flex flex-col gap-0.5 text-[11px] rounded-xl px-3 py-2 border"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--hero-text)',
            }}
          >
            <span className="font-semibold">Tarif PLN</span>
            <span className="font-data font-bold" style={{ color: 'var(--text-primary)' }}>
              {PLN_TARIFF_CLASS} • Rp{PLN_P1_RATE.toLocaleString('id-ID', { maximumFractionDigits: 2 })}/kWh
            </span>
          </div>
          <button
            type="button"
            onClick={() => loadPln(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold shadow-xs transition-opacity hover:opacity-90 cursor-pointer disabled:opacity-50"
            style={{ backgroundColor: 'var(--c-primary)', color: 'var(--c-primary-fg)' }}
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Muat Ulang
          </button>
        </div>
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

      {/* Live Summary Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-5">
        <div className="scada-panel p-3 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1.5">
            <span
              className="text-[11px] sm:text-xs font-semibold leading-tight"
              style={{ color: 'var(--text-muted)' }}
            >
              Daya dari PLN (Live)
            </span>
            <div
              className="h-7 w-7 sm:h-9 sm:w-9 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--c-warning-bg)', color: 'var(--c-warning)' }}
            >
              <PlugZap className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
          </div>
          <div
            className="mt-2 sm:mt-3 text-lg sm:text-2xl font-bold font-data leading-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            {fmtW(grid?.totalPowerW ?? 0)}{' '}
            <span className="text-[11px] sm:text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              W
            </span>
          </div>
          <div className="mt-2 flex items-center gap-1.5">
            <span
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-bold"
              style={
                gridIsActive
                  ? { backgroundColor: 'var(--c-warning-bg)', color: 'var(--c-warning-text)' }
                  : { backgroundColor: 'var(--bg-subtle)', color: 'var(--text-muted)' }
              }
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: gridIsActive ? 'var(--c-warning)' : 'var(--text-muted)' }}
              />
              {grid?.status || 'Tidak diketahui'}
            </span>
          </div>
        </div>

        <div className="scada-panel p-3 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1.5">
            <span
              className="text-[11px] sm:text-xs font-semibold leading-tight"
              style={{ color: 'var(--text-muted)' }}
            >
              Impor PLN Hari Ini
            </span>
            <div
              className="h-7 w-7 sm:h-9 sm:w-9 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--c-info-bg)', color: 'var(--c-info)' }}
            >
              <ArrowDownToLine className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
          </div>
          <div
            className="mt-2 sm:mt-3 text-lg sm:text-2xl font-bold font-data leading-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            {fmtKwh(grid?.dailyImportKwh ?? 0)}{' '}
            <span className="text-[11px] sm:text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              kWh
            </span>
          </div>
          <div className="mt-2 text-[10px] sm:text-[11px] font-data truncate" style={{ color: 'var(--text-muted)' }}>
            Total beli: {fmtKwh(grid?.totalImportKwh ?? 0)} kWh
          </div>
        </div>

        <div className="scada-panel p-3 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1.5">
            <span
              className="text-[11px] sm:text-xs font-semibold leading-tight"
              style={{ color: 'var(--text-muted)' }}
            >
              Impor PLN {MONTHS[month - 1]}
            </span>
            <div
              className="h-7 w-7 sm:h-9 sm:w-9 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--c-primary-bg)', color: 'var(--c-primary)' }}
            >
              <Zap className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
          </div>
          <div
            className="mt-2 sm:mt-3 text-lg sm:text-2xl font-bold font-data leading-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            {fmtKwh(dailyTotals.importKwh)}{' '}
            <span className="text-[11px] sm:text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              kWh
            </span>
          </div>
          <div className="mt-2 text-[10px] sm:text-[11px] font-data truncate" style={{ color: 'var(--text-muted)' }}>
            Ekspor: {fmtKwh(dailyTotals.exportKwh)} kWh
          </div>
        </div>

        <div className="scada-panel p-3 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1.5">
            <span
              className="text-[11px] sm:text-xs font-semibold leading-tight"
              style={{ color: 'var(--text-muted)' }}
            >
              Tegangan &amp; Frekuensi
            </span>
            <div
              className="h-7 w-7 sm:h-9 sm:w-9 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--c-secondary-bg)', color: 'var(--c-secondary)' }}
            >
              <Gauge className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
          </div>
          <div
            className="mt-2 sm:mt-3 text-lg sm:text-2xl font-bold font-data leading-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            {avgVoltage.toFixed(1)}{' '}
            <span className="text-[11px] sm:text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              V
            </span>
          </div>
          <div className="mt-2 text-[10px] sm:text-[11px] font-data truncate" style={{ color: 'var(--text-muted)' }}>
            {grid?.frequencyHz?.toFixed(2) ?? '0.00'} Hz • PF {grid?.powerFactor?.toFixed(2) ?? '0.00'}
          </div>
        </div>
      </div>

      {/* Per-phase live PLN */}
      <section className="scada-panel overflow-hidden">
        <div
          className="px-5 py-4 border-b flex flex-wrap items-center justify-between gap-2"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div>
            <h3 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              Tegangan, Arus &amp; Daya PLN per Fasa (Live)
            </h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Sumber: telemetri inverter DeyeCloud
              {data?.live.updatedAt
                ? ` • update ${new Date(data.live.updatedAt * 1000).toLocaleString('id-ID')}`
                : ''}
            </p>
          </div>
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold"
            style={
              grid?.relayStatus === 'Pull-in'
                ? { backgroundColor: 'var(--c-primary-bg)', color: 'var(--c-primary)' }
                : { backgroundColor: 'var(--bg-subtle)', color: 'var(--text-muted)' }
            }
          >
            <Activity className="h-3.5 w-3.5" />
            Relay: {grid?.relayStatus ?? '-'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-5">
          {(grid?.phases ?? []).map((p) => (
            <div
              key={p.phase}
              className="rounded-xl p-4 border space-y-3"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div className="flex items-center justify-between">
                <span
                  className="text-xs font-bold uppercase tracking-wide"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {p.phase}
                </span>
                <span
                  className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                  style={{
                    backgroundColor: 'var(--c-warning-bg)',
                    color: 'var(--c-warning-text)',
                  }}
                >
                  {fmtW(p.powerW)} W
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    Tegangan
                  </div>
                  <div
                    className="text-lg font-bold font-data mt-0.5"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {p.voltageV.toFixed(1)}{' '}
                    <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                      V
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    Arus
                  </div>
                  <div
                    className="text-lg font-bold font-data mt-0.5"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {p.currentA.toFixed(2)}{' '}
                    <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                      A
                    </span>
                  </div>
                </div>
              </div>
              <div
                className="h-1.5 rounded-full overflow-hidden"
                style={{ backgroundColor: 'var(--bg-surface)' }}
              >
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.max(0, Math.min(100, (p.powerW / 3000) * 100))}%`,
                    backgroundColor: 'var(--c-warning)',
                  }}
                />
              </div>
            </div>
          ))}
          {!loading && !grid && (
            <div className="sm:col-span-3 text-center text-xs py-6" style={{ color: 'var(--text-muted)' }}>
              Data PLN belum tersedia.
            </div>
          )}
        </div>

        <div
          className="px-5 py-3.5 border-t grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs"
          style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-subtle)' }}
        >
          <div>
            <span style={{ color: 'var(--text-muted)' }}>Total daya: </span>
            <span className="font-data font-bold" style={{ color: 'var(--text-primary)' }}>
              {fmtW(grid?.totalPowerW ?? 0)} W
            </span>
          </div>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>Reaktif: </span>
            <span className="font-data font-bold" style={{ color: 'var(--text-primary)' }}>
              {(grid?.reactivePowerVar ?? 0).toLocaleString('id-ID')} Var
            </span>
          </div>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>Ekspor hari ini: </span>
            <span className="font-data font-bold" style={{ color: 'var(--text-primary)' }}>
              {fmtKwh(grid?.dailyExportKwh ?? 0)} kWh
            </span>
          </div>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>Total ekspor: </span>
            <span className="font-data font-bold" style={{ color: 'var(--text-primary)' }}>
              {fmtKwh(grid?.totalExportKwh ?? 0)} kWh
            </span>
          </div>
        </div>
      </section>

      {/* Savings Analysis */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              Analisa Penghematan
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Penghematan dihitung dari tagihan tanpa PLTS dikurangi tagihan aktual dengan tarif
              P-1/TR Rp1.699,53/kWh dan rekening minimum bulanan 40 × {PLN_POWER_KVA} kVA.
            </p>
          </div>
          <span
            className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-full border"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-muted)',
            }}
          >
            <Info className="h-3.5 w-3.5" />
            {PLN_TARIFF_CLASS} • Rp{PLN_P1_RATE.toLocaleString('id-ID', { maximumFractionDigits: 2 })}/kWh
          </span>
        </div>
        <div
          className="rounded-xl p-3 text-[11px] border flex items-start gap-2"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-muted)',
          }}
        >
          <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <span>
            Rekening minimum {PLN_TARIFF_CLASS} = 40 × {PLN_POWER_KVA} kVA × Rp
            {PLN_P1_RATE.toLocaleString('id-ID', { maximumFractionDigits: 2 })} ={' '}
            <strong className="font-data" style={{ color: 'var(--text-primary)' }}>
              {fmtRp(PLN_MIN_BILL)}/bulan
            </strong>{' '}
            (setara {PLN_MIN_KWH.toLocaleString('id-ID')} kWh). Tagihan aktual tidak bisa lebih
            rendah dari nilai ini, sehingga penghematan PLTS dibatasi selisih tagihan tanpa PLTS
            terhadap rekening minimum. Belum termasuk PPJ/PPN.
          </span>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {savingsCard(
            `Bulan ${MONTHS[month - 1]} ${year}`,
            'Berdasarkan pemakaian harian bulan terpilih',
            monthSavings,
            dailyTotals,
            <Wallet className="h-4 w-4" />
          )}
          {savingsCard(
            `Tahun ${year}`,
            'Akumulasi bulanan sepanjang tahun terpilih (minimum per bulan)',
            yearSavings,
            monthlyTotals,
            <Calendar className="h-4 w-4" />
          )}
        </div>
      </section>

      {/* Filters for usage period */}
      <section className="scada-panel p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
          <CustomSelect
            ariaLabel="Pilih tahun data PLN"
            value={String(year)}
            onChange={(v) => setYear(Number(v))}
            mono
            className="w-28 text-xs"
            options={[now.getFullYear() - 1, now.getFullYear()].map((y) => ({
              value: String(y),
              label: String(y),
            }))}
          />
          <CustomSelect
            ariaLabel="Pilih bulan data PLN"
            value={String(month)}
            onChange={(v) => setMonth(Number(v))}
            className="w-40 text-xs"
            options={MONTHS.map((mName, idx) => ({
              value: String(idx + 1),
              label: mName,
            }))}
          />
        </div>
        <span className="text-xs font-data" style={{ color: 'var(--text-muted)' }}>
          {data
            ? `${data.usage.daily.rows.length} hari • ${data.usage.monthly.rows.length} bulan tercatat`
            : loading
              ? 'Memuat data PLN...'
              : '-'}
        </span>
      </section>

      {/* Usage Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="scada-panel p-5">
          <div className="mb-4">
            <h3 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              Pemakaian PLN Harian
            </h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Energi impor PLN per hari • {MONTHS[month - 1]} {year}
            </p>
          </div>
          <div className="h-64">
            {loading ? (
              <div
                className="h-full flex items-center justify-center text-xs"
                style={{ color: 'var(--text-muted)' }}
              >
                Memuat grafik pemakaian PLN...
              </div>
            ) : dailyChartRows.length === 0 ? (
              <div
                className="h-full flex items-center justify-center text-xs"
                style={{ color: 'var(--text-muted)' }}
              >
                Belum ada data PLN pada bulan ini.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyChartRows} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="label" stroke="var(--chart-axis)" fontSize={10} />
                  <YAxis stroke="var(--chart-axis)" fontSize={11} />
                  <Tooltip
                    labelFormatter={(_, payload) =>
                      payload?.[0]?.payload?.name ?? ''
                    }
                    contentStyle={{
                      backgroundColor: tooltipBg,
                      borderColor: tooltipBorder,
                      borderRadius: 12,
                      fontSize: 12,
                      color: tooltipText,
                    }}
                  />
                  <Bar
                    dataKey="importKwh"
                    name="Impor PLN (kWh)"
                    fill="#FFAB00"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="consumptionKwh"
                    name="Pemakaian Beban (kWh)"
                    fill="#00B8D9"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
          <div
            className="mt-4 pt-3 border-t flex flex-wrap gap-x-5 gap-y-1 text-xs"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <span style={{ color: 'var(--text-muted)' }}>
              Impor bulan ini:{' '}
              <strong className="font-data" style={{ color: 'var(--c-warning)' }}>
                {fmtKwh(dailyTotals.importKwh)} kWh
              </strong>
            </span>
            <span style={{ color: 'var(--text-muted)' }}>
              Pemakaian:{' '}
              <strong className="font-data" style={{ color: 'var(--text-primary)' }}>
                {fmtKwh(dailyTotals.consumptionKwh)} kWh
              </strong>
            </span>
          </div>
        </section>

        <section className="scada-panel p-5">
          <div className="mb-4">
            <h3 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              Pemakaian PLN Bulanan
            </h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Energi impor PLN per bulan • Tahun {year}
            </p>
          </div>
          <div className="h-64">
            {loading ? (
              <div
                className="h-full flex items-center justify-center text-xs"
                style={{ color: 'var(--text-muted)' }}
              >
                Memuat grafik pemakaian PLN...
              </div>
            ) : monthlyChartRows.length === 0 ? (
              <div
                className="h-full flex items-center justify-center text-xs"
                style={{ color: 'var(--text-muted)' }}
              >
                Belum ada data PLN pada tahun ini.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyChartRows} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="name" stroke="var(--chart-axis)" fontSize={10} />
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
                  <Bar
                    dataKey="importKwh"
                    name="Impor PLN (kWh)"
                    fill="#FFAB00"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="consumptionKwh"
                    name="Pemakaian Beban (kWh)"
                    fill="#00B8D9"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
          <div
            className="mt-4 pt-3 border-t flex flex-wrap gap-x-5 gap-y-1 text-xs"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <span style={{ color: 'var(--text-muted)' }}>
              Impor tahun ini:{' '}
              <strong className="font-data" style={{ color: 'var(--c-warning)' }}>
                {fmtKwh(monthlyTotals.importKwh)} kWh
              </strong>
            </span>
            <span style={{ color: 'var(--text-muted)' }}>
              Produksi PV:{' '}
              <strong className="font-data" style={{ color: 'var(--c-primary)' }}>
                {fmtKwh(monthlyTotals.productionKwh)} kWh
              </strong>
            </span>
          </div>
        </section>
      </div>

      <p className="text-[11px] flex items-start gap-1.5" style={{ color: 'var(--text-muted)' }}>
        <Sun className="h-3.5 w-3.5 shrink-0 mt-0.5" />
        Estimasi penghematan bersifat indikatif dan bukan tagihan resmi PLN. Nilai dihitung dari
        selisih pemakaian beban dengan impor PLN pada data DeyeCloud, dikalikan tarif P-1/TR
        Rp1.699,53/kWh.
      </p>
    </div>
  );
};
