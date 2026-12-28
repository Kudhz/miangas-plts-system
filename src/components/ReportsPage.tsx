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
import {
  Download,
  FileJson,
  Printer,
  Calendar,
  TrendingUp,
  Zap,
  Sun,
  Battery,
  PlugZap,
  AlertCircle,
} from 'lucide-react';
import { api } from '../api';
import type { EnergyReportResponse, IntradayResponse, ThemeMode } from '../types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
      // keep previous intraday data
    }
  }, [intradayDate]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  useEffect(() => {
    loadIntraday();
  }, [loadIntraday]);

  const gridStroke = theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const axisColor = theme === 'dark' ? '#a1a1aa' : '#71717a';

  const csvUrl = api.getExportUrl(period, 'csv', year, period === 'daily' ? month : undefined);
  const jsonUrl = api.getExportUrl(period, 'json', year, period === 'daily' ? month : undefined);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            {period === 'monthly'
              ? `Laporan Bulanan — ${year}`
              : `Laporan Harian — ${MONTHS[month - 1]} ${year}`}
          </h1>
          <p className="text-sm text-muted-foreground">
            Produksi PV, pemakaian beban, siklus baterai, dan beban puncak langsung dari DeyeCloud Open API.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button asChild size="sm">
            <a href={csvUrl} download>
              <Download className="size-4" />
              <span>Export CSV</span>
            </a>
          </Button>
          <Button asChild variant="outline" size="sm">
            <a href={jsonUrl} download>
              <FileJson className="size-4" />
              <span>JSON</span>
            </a>
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="size-4" />
            <span>PDF</span>
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <Card className="py-4">
        <CardContent className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <Tabs value={period} onValueChange={(v) => setPeriod(v as 'daily' | 'monthly')}>
              <TabsList>
                <TabsTrigger value="daily">Per Hari</TabsTrigger>
                <TabsTrigger value="monthly">Per Bulan</TabsTrigger>
              </TabsList>
            </Tabs>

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

              {period === 'daily' && (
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
              )}
            </div>
          </div>

          <span className="text-xs font-data text-muted-foreground">
            {report ? `${report.rows.length} periode tercatat` : 'Memuat...'}
          </span>
        </CardContent>
      </Card>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* 5 Summary Cards — 2-col on mobile, 5-col on desktop */}
      {report && (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
          <Card className="py-5 gap-2">
            <CardHeader className="flex flex-row items-center justify-between pb-0">
              <CardTitle className="text-xs font-medium text-muted-foreground">Total Produksi PV</CardTitle>
              <Sun className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent className="space-y-1.5">
              <div className="text-xl font-bold font-data">
                {report.totals.productionKwh.toLocaleString('id-ID')}{' '}
                <span className="text-xs font-normal text-muted-foreground">kWh</span>
              </div>
              <Badge variant="secondary" className="font-data text-[11px]">
                Avg {report.totals.avgDailyKwh} kWh/{period === 'monthly' ? 'bln' : 'hari'}
              </Badge>
            </CardContent>
          </Card>

          <Card className="py-5 gap-2">
            <CardHeader className="flex flex-row items-center justify-between pb-0">
              <CardTitle className="text-xs font-medium text-muted-foreground">Total Pemakaian</CardTitle>
              <Zap className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-xl font-bold font-data">
                {report.totals.consumptionKwh.toLocaleString('id-ID')}{' '}
                <span className="text-xs font-normal text-muted-foreground">kWh</span>
              </div>
              <p className="text-xs text-muted-foreground">Periode terpilih</p>
            </CardContent>
          </Card>

          <Card className="py-5 gap-2">
            <CardHeader className="flex flex-row items-center justify-between pb-0">
              <CardTitle className="text-xs font-medium text-muted-foreground">Pemakaian PLN</CardTitle>
              <PlugZap className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-xl font-bold font-data">
                {report.totals.gridImportKwh.toLocaleString('id-ID')}{' '}
                <span className="text-xs font-normal text-muted-foreground">kWh</span>
              </div>
              <p className="text-xs text-muted-foreground font-data">
                Ekspor: {report.totals.gridExportKwh.toLocaleString('id-ID')} kWh
              </p>
            </CardContent>
          </Card>

          <Card className="py-5 gap-2">
            <CardHeader className="flex flex-row items-center justify-between pb-0">
              <CardTitle className="text-xs font-medium text-muted-foreground">Beban Puncak (Maks)</CardTitle>
              <TrendingUp className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-xl font-bold font-data">
                {Math.max(report.totals.maxPeakLoadW ?? 0, intraday?.peakLoadW ?? 0).toLocaleString('id-ID')}{' '}
                <span className="text-xs font-normal text-muted-foreground">W</span>
              </div>
              <p className="text-xs text-muted-foreground font-data truncate">
                {report.totals.maxPeakLoadDate
                  ? `${report.totals.maxPeakLoadDate}${report.totals.maxPeakLoadTime ? ` · ${report.totals.maxPeakLoadTime}` : ''}`
                  : `Intraday: ${intraday?.peakLoadW ?? 0} W`}
              </p>
            </CardContent>
          </Card>

          <Card className="py-5 gap-2">
            <CardHeader className="flex flex-row items-center justify-between pb-0">
              <CardTitle className="text-xs font-medium text-muted-foreground">Siklus Baterai</CardTitle>
              <Battery className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-xl font-bold font-data">
                {report.totals.chargeKwh.toLocaleString('id-ID')}{' '}
                <span className="text-xs font-normal text-muted-foreground">kWh</span>
              </div>
              <p className="text-xs text-muted-foreground font-data">
                Discharge: {report.totals.dischargeKwh.toLocaleString('id-ID')} kWh
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Progres Produksi vs Pemakaian</CardTitle>
            <CardDescription>
              Perbandingan energi kWh ({period === 'daily' ? `${MONTHS[month - 1]} ${year}` : `Tahun ${year}`})
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              {loading ? (
                <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                  Memuat grafik laporan...
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report?.rows ?? []} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis dataKey="label" stroke={axisColor} fontSize={11} />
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
                    <Bar dataKey="productionKwh" name="Produksi PV (kWh)" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="consumptionKwh" name="Pemakaian (kWh)" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="gridImportKwh" name="Impor PLN (kWh)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Kurva Beban Puncak</CardTitle>
              <CardDescription>
                Peak <strong className="font-data text-foreground">{intraday?.peakLoadW ?? 0} W</strong> • Avg{' '}
                <span className="font-data">{intraday?.avgLoadW ?? 0} W</span>
              </CardDescription>
            </div>
            <Input
              type="date"
              aria-label="Pilih tanggal kurva beban puncak"
              value={intradayDate}
              onChange={(e) => setIntradayDate(e.target.value)}
              className="w-36 h-8 text-xs font-data"
            />
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={intraday?.points ?? []} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="time" stroke={axisColor} fontSize={10} />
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
                  <Area type="monotone" dataKey="loadW" name="Beban (W)" stroke="#0ea5e9" strokeWidth={2} fill="#0ea5e9" fillOpacity={0.14} />
                  <Area type="monotone" dataKey="pvW" name="Solar PV (W)" stroke="#10b981" strokeWidth={2} fill="#10b981" fillOpacity={0.14} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Data Table */}
      <Card>
        <CardHeader>
          <CardTitle>Rincian Data Energi ({period === 'daily' ? 'Harian' : 'Bulanan'})</CardTitle>
          <CardDescription>Data energi terurut kronologis dari DeyeCloud (WITA)</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Periode</TableHead>
                  <TableHead>Produksi PV (kWh)</TableHead>
                  <TableHead>Pemakaian (kWh)</TableHead>
                  <TableHead>Beban Puncak (W)</TableHead>
                  <TableHead>Charge (kWh)</TableHead>
                  <TableHead>Discharge (kWh)</TableHead>
                  <TableHead>Impor PLN (kWh)</TableHead>
                  <TableHead>Ekspor PLN (kWh)</TableHead>
                  <TableHead>Full Power (h)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="font-data">
                {(report?.rows ?? []).length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-24 text-center font-sans text-muted-foreground">
                      {loading ? 'Memuat data...' : 'Tidak ada data pada periode yang dipilih.'}
                    </TableCell>
                  </TableRow>
                ) : (
                  report?.rows.map((r) => (
                    <TableRow key={r.label}>
                      <TableCell className="font-semibold">{r.label}</TableCell>
                      <TableCell className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {r.productionKwh.toFixed(2)}
                      </TableCell>
                      <TableCell className="font-semibold text-sky-600 dark:text-sky-400">
                        {r.consumptionKwh.toFixed(2)}
                      </TableCell>
                      <TableCell>
                        {r.peakLoadW !== null ? (
                          <div className="inline-flex items-center gap-2">
                            <span className="font-semibold">
                              {r.peakLoadW.toLocaleString('id-ID')} W
                            </span>
                            <Badge variant="warning" className="font-sans text-[10px]">
                              {r.peakLoadTime ? `Maks ${r.peakLoadTime}` : 'Maks'}
                            </Badge>
                          </div>
                        ) : (
                          <span className="text-muted-foreground font-sans">—</span>
                        )}
                      </TableCell>
                      <TableCell>{r.chargeKwh.toFixed(2)}</TableCell>
                      <TableCell className="text-muted-foreground">{r.dischargeKwh.toFixed(2)}</TableCell>
                      <TableCell className="font-semibold text-amber-600 dark:text-amber-400">
                        {r.gridImportKwh.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{r.gridExportKwh.toFixed(2)}</TableCell>
                      <TableCell className="text-muted-foreground">{r.fullPowerHours.toFixed(2)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
