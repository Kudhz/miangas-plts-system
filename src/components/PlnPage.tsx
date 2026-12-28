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
  AlertCircle,
} from 'lucide-react';
import { api } from '../api';
import type { PlnResponse, PlnUsageTotals, ThemeMode } from '../types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface PlnPageProps {
  theme: ThemeMode;
}

const PLN_TARIFF_CLASS = 'P-1/TR';
const PLN_P1_RATE = 1699.53;
const PLN_POWER_KVA = 35;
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

  const gridStroke = theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const axisColor = theme === 'dark' ? '#a1a1aa' : '#71717a';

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

  const calcYearSavings = (
    rows: Array<{ consumptionKwh: number; importKwh: number; productionKwh: number }>
  ): PlnSavings => {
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

  const monthSavings = calcMonthSavings(dailyTotals, (data?.usage.daily.rows.length ?? 0) > 0);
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
    <Card>
      <CardHeader className="flex flex-row items-start justify-between">
        <div>
          <CardTitle className="text-base">{title}</CardTitle>
          <CardDescription>{subtitle}</CardDescription>
        </div>
        <div className="size-8 rounded-md bg-muted flex items-center justify-center text-muted-foreground">
          {icon}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-lg border bg-muted/40 p-4">
          <div className="text-xs text-muted-foreground">Estimasi Penghematan</div>
          <div className="text-2xl font-bold font-data text-emerald-600 dark:text-emerald-400 mt-1">
            {fmtRp(savings.savedRp)}
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            {fmtKwh(savings.savedKwh)} kWh tidak dibeli dari PLN
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <div className="text-muted-foreground">Pemakaian beban</div>
            <div className="font-data font-semibold mt-0.5">{fmtKwh(totals.consumptionKwh)} kWh</div>
          </div>
          <div>
            <div className="text-muted-foreground">Impor dari PLN</div>
            <div className="font-data font-semibold text-amber-600 dark:text-amber-400 mt-0.5">
              {fmtKwh(totals.importKwh)} kWh
            </div>
          </div>
          <div>
            <div className="text-muted-foreground">Estimasi tagihan PLN</div>
            <div className="font-data font-semibold mt-0.5">{fmtRp(savings.actualBillRp)}</div>
            {savings.minimumApplied && (
              <div className="text-[11px] text-amber-600 dark:text-amber-400 mt-0.5">
                Terkena rekening minimum
              </div>
            )}
          </div>
          <div>
            <div className="text-muted-foreground">Tanpa PLTS</div>
            <div className="font-data font-medium text-muted-foreground mt-0.5">
              {fmtRp(savings.withoutPltsRp)}
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Kemandirian energi</span>
            <span className="font-data font-semibold">{savings.selfSufficiencyPct.toFixed(1)}%</span>
          </div>
          <Progress value={Math.max(0, Math.min(100, savings.selfSufficiencyPct))} />
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">PLN & Analisa Penghematan</h1>
            <Badge variant="outline" className="font-data">
              {PLN_TARIFF_CLASS} • Rp{PLN_P1_RATE.toLocaleString('id-ID', { maximumFractionDigits: 2 })}/kWh
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Tegangan, arus, daya, dan energi impor dari PLN (DeyeCloud) beserta estimasi penghematan PLTS.
          </p>
        </div>

        <Button onClick={() => loadPln(true)} disabled={refreshing} size="sm">
          <RefreshCw className={`size-4 ${refreshing ? 'animate-spin' : ''}`} />
          <span>Muat Ulang</span>
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <Card className="py-3.5 sm:py-5 gap-2 sm:gap-3">
          <CardHeader className="flex flex-row items-center justify-between px-3.5 sm:px-6 pb-0">
            <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">Daya dari PLN</CardTitle>
            <PlugZap className="size-4 text-muted-foreground shrink-0" />
          </CardHeader>
          <CardContent className="px-3.5 sm:px-6 space-y-1.5">
            <div className="text-lg sm:text-2xl font-bold font-data leading-tight">
              {fmtW(grid?.totalPowerW ?? 0)}{' '}
              <span className="text-xs sm:text-sm font-normal text-muted-foreground">W</span>
            </div>
            <Badge variant={gridIsActive ? 'warning' : 'secondary'} className="text-[10px] sm:text-xs">
              {grid?.status || 'Tidak diketahui'}
            </Badge>
          </CardContent>
        </Card>

        <Card className="py-3.5 sm:py-5 gap-2 sm:gap-3">
          <CardHeader className="flex flex-row items-center justify-between px-3.5 sm:px-6 pb-0">
            <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">Impor Hari Ini</CardTitle>
            <ArrowDownToLine className="size-4 text-muted-foreground shrink-0" />
          </CardHeader>
          <CardContent className="px-3.5 sm:px-6 space-y-1">
            <div className="text-lg sm:text-2xl font-bold font-data leading-tight">
              {fmtKwh(grid?.dailyImportKwh ?? 0)}{' '}
              <span className="text-xs sm:text-sm font-normal text-muted-foreground">kWh</span>
            </div>
            <p className="text-[11px] sm:text-xs text-muted-foreground font-data truncate">
              Total: {fmtKwh(grid?.totalImportKwh ?? 0)} kWh
            </p>
          </CardContent>
        </Card>

        <Card className="py-3.5 sm:py-5 gap-2 sm:gap-3">
          <CardHeader className="flex flex-row items-center justify-between px-3.5 sm:px-6 pb-0">
            <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground truncate">
              Impor {MONTHS[month - 1]}
            </CardTitle>
            <Zap className="size-4 text-muted-foreground shrink-0" />
          </CardHeader>
          <CardContent className="px-3.5 sm:px-6 space-y-1">
            <div className="text-lg sm:text-2xl font-bold font-data leading-tight">
              {fmtKwh(dailyTotals.importKwh)}{' '}
              <span className="text-xs sm:text-sm font-normal text-muted-foreground">kWh</span>
            </div>
            <p className="text-[11px] sm:text-xs text-muted-foreground font-data truncate">
              Ekspor: {fmtKwh(dailyTotals.exportKwh)} kWh
            </p>
          </CardContent>
        </Card>

        <Card className="py-3.5 sm:py-5 gap-2 sm:gap-3">
          <CardHeader className="flex flex-row items-center justify-between px-3.5 sm:px-6 pb-0">
            <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">Tegangan & Hz</CardTitle>
            <Gauge className="size-4 text-muted-foreground shrink-0" />
          </CardHeader>
          <CardContent className="px-3.5 sm:px-6 space-y-1">
            <div className="text-lg sm:text-2xl font-bold font-data leading-tight">
              {avgVoltage.toFixed(1)}{' '}
              <span className="text-xs sm:text-sm font-normal text-muted-foreground">V</span>
            </div>
            <p className="text-[11px] sm:text-xs text-muted-foreground font-data truncate">
              {grid?.frequencyHz?.toFixed(2) ?? '0.00'} Hz • PF {grid?.powerFactor?.toFixed(2) ?? '0.00'}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Tegangan, Arus & Daya PLN per Fasa (Live)</CardTitle>
            <CardDescription>
              Sumber: telemetri inverter DeyeCloud
              {data?.live.updatedAt
                ? ` • update ${new Date(data.live.updatedAt * 1000).toLocaleString('id-ID')}`
                : ''}
            </CardDescription>
          </div>
          <Badge variant={grid?.relayStatus === 'Pull-in' ? 'success' : 'secondary'}>
            <Activity className="size-3" />
            Relay: {grid?.relayStatus ?? '-'}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {(grid?.phases ?? []).map((p) => (
              <div key={p.phase} className="rounded-lg border bg-muted/40 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase">{p.phase}</span>
                  <Badge variant="warning" className="font-data">
                    {fmtW(p.powerW)} W
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-xs text-muted-foreground">Tegangan</div>
                    <div className="text-lg font-bold font-data">
                      {p.voltageV.toFixed(1)} <span className="text-xs font-normal text-muted-foreground">V</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">Arus</div>
                    <div className="text-lg font-bold font-data">
                      {p.currentA.toFixed(2)} <span className="text-xs font-normal text-muted-foreground">A</span>
                    </div>
                  </div>
                </div>
                <Progress value={Math.max(0, Math.min(100, (p.powerW / 3000) * 100))} />
              </div>
            ))}
            {!loading && !grid && (
              <div className="sm:col-span-3 text-center text-sm text-muted-foreground py-6">
                Data PLN belum tersedia.
              </div>
            )}
          </div>

          <Separator />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <span className="text-muted-foreground">Total daya: </span>
              <span className="font-data font-semibold">{fmtW(grid?.totalPowerW ?? 0)} W</span>
            </div>
            <div>
              <span className="text-muted-foreground">Reaktif: </span>
              <span className="font-data font-semibold">
                {(grid?.reactivePowerVar ?? 0).toLocaleString('id-ID')} Var
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">Ekspor hari ini: </span>
              <span className="font-data font-semibold">{fmtKwh(grid?.dailyExportKwh ?? 0)} kWh</span>
            </div>
            <div>
              <span className="text-muted-foreground">Total ekspor: </span>
              <span className="font-data font-semibold">{fmtKwh(grid?.totalExportKwh ?? 0)} kWh</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Analisa Penghematan</h2>
          <p className="text-sm text-muted-foreground">
            Dihitung dari tagihan tanpa PLTS dikurangi tagihan aktual (tarif P-1/TR Rp1.699,53/kWh, rekening minimum 40 × {PLN_POWER_KVA} kVA).
          </p>
        </div>

        <Alert>
          <Info className="size-4" />
          <AlertDescription className="text-xs">
            Rekening minimum {PLN_TARIFF_CLASS} = 40 × {PLN_POWER_KVA} kVA × Rp
            {PLN_P1_RATE.toLocaleString('id-ID', { maximumFractionDigits: 2 })} ={' '}
            <strong className="font-data text-foreground">{fmtRp(PLN_MIN_BILL)}/bulan</strong> (setara{' '}
            {PLN_MIN_KWH.toLocaleString('id-ID')} kWh). Belum termasuk PPJ/PPN.
          </AlertDescription>
        </Alert>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {savingsCard(
            `Bulan ${MONTHS[month - 1]} ${year}`,
            'Berdasarkan pemakaian harian bulan terpilih',
            monthSavings,
            dailyTotals,
            <Wallet className="size-4" />
          )}
          {savingsCard(
            `Tahun ${year}`,
            'Akumulasi bulanan sepanjang tahun terpilih',
            yearSavings,
            monthlyTotals,
            <Calendar className="size-4" />
          )}
        </div>
      </div>

      <Card className="py-4">
        <CardContent className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Calendar className="size-4 text-muted-foreground shrink-0" />
            <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
              <SelectTrigger className="w-28 font-data">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[now.getFullYear() - 1, now.getFullYear()].map((y) => (
                  <SelectItem key={y} value={String(y)} className="font-data">
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={String(month)} onValueChange={(v) => setMonth(Number(v))}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MONTHS.map((mName, idx) => (
                  <SelectItem key={mName} value={String(idx + 1)}>
                    {mName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <span className="text-xs font-data text-muted-foreground">
            {data
              ? `${data.usage.daily.rows.length} hari • ${data.usage.monthly.rows.length} bulan tercatat`
              : loading
                ? 'Memuat data PLN...'
                : '-'}
          </span>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Pemakaian PLN Harian</CardTitle>
            <CardDescription>
              Energi impor PLN per hari • {MONTHS[month - 1]} {year}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="h-64">
              {loading ? (
                <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                  Memuat grafik pemakaian PLN...
                </div>
              ) : dailyChartRows.length === 0 ? (
                <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                  Belum ada data PLN pada bulan ini.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dailyChartRows} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis dataKey="label" stroke={axisColor} fontSize={10} />
                    <YAxis stroke={axisColor} fontSize={11} />
                    <Tooltip
                      labelFormatter={(_, payload) => payload?.[0]?.payload?.name ?? ''}
                      contentStyle={{
                        backgroundColor: 'var(--popover)',
                        borderColor: 'var(--border)',
                        borderRadius: 8,
                        fontSize: 12,
                        color: 'var(--popover-foreground)',
                      }}
                    />
                    <Bar dataKey="importKwh" name="Impor PLN (kWh)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="consumptionKwh" name="Pemakaian Beban (kWh)" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
            <Separator />
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
              <span>
                Impor bulan ini:{' '}
                <strong className="font-data text-foreground">{fmtKwh(dailyTotals.importKwh)} kWh</strong>
              </span>
              <span>
                Pemakaian:{' '}
                <strong className="font-data text-foreground">{fmtKwh(dailyTotals.consumptionKwh)} kWh</strong>
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pemakaian PLN Bulanan</CardTitle>
            <CardDescription>Energi impor PLN per bulan • Tahun {year}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="h-64">
              {loading ? (
                <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                  Memuat grafik pemakaian PLN...
                </div>
              ) : monthlyChartRows.length === 0 ? (
                <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                  Belum ada data PLN pada tahun ini.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyChartRows} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis dataKey="name" stroke={axisColor} fontSize={10} />
                    <YAxis stroke={axisColor} fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--popover)',
                        borderColor: 'var(--border)',
                        borderRadius: 8,
                        fontSize: 12,
                        color: 'var(--popover-foreground)',
                      }}
                    />
                    <Bar dataKey="importKwh" name="Impor PLN (kWh)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="consumptionKwh" name="Pemakaian Beban (kWh)" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
            <Separator />
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
              <span>
                Impor tahun ini:{' '}
                <strong className="font-data text-foreground">{fmtKwh(monthlyTotals.importKwh)} kWh</strong>
              </span>
              <span>
                Produksi PV:{' '}
                <strong className="font-data text-foreground">{fmtKwh(monthlyTotals.productionKwh)} kWh</strong>
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <p className="text-xs text-muted-foreground flex items-start gap-1.5">
        <Sun className="size-3.5 shrink-0 mt-0.5" />
        Estimasi penghematan bersifat indikatif dan bukan tagihan resmi PLN. Nilai dihitung dari selisih pemakaian beban dengan impor PLN pada data DeyeCloud, dikalikan tarif P-1/TR Rp1.699,53/kWh.
      </p>
    </div>
  );
};
