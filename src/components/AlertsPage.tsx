import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw, Siren, AlertCircle } from 'lucide-react';
import { api } from '../api';
import type { AlertItem, AlertsResponse } from '../types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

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
  const variant = level === 2 ? 'destructive' : level === 1 ? 'warning' : 'secondary';
  return <Badge variant={variant}>{LEVEL_LABEL[level] ?? `L${level}`}</Badge>;
}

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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight flex items-center gap-2">
            <Siren className="size-5 text-destructive" />
            Alert & Fault Log
          </h1>
          <p className="text-sm text-muted-foreground">
            Riwayat alarm/fault dari DeyeCloud — {data?.station.name ?? 'station'} · Inverter SN{' '}
            <span className="font-data">{data?.inverterSn ?? '-'}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Tabs value={String(days)} onValueChange={(v) => setDays(Number(v))}>
            <TabsList>
              {WINDOW_OPTIONS.map((opt) => (
                <TabsTrigger key={opt.days} value={String(opt.days)}>
                  {opt.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => fetchAlerts(days)}
            disabled={loading}
            title="Muat ulang"
            aria-label="Muat ulang log alert"
          >
            <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Event', value: summary?.total ?? 0, icon: <AlertTriangle className="size-4 text-muted-foreground" /> },
          { label: 'Masih Aktif', value: summary?.open ?? 0, icon: <Siren className="size-4 text-destructive" /> },
          { label: 'Failure', value: summary?.failure ?? 0, icon: <AlertTriangle className="size-4 text-destructive" /> },
          { label: 'Warning', value: summary?.warning ?? 0, icon: <AlertTriangle className="size-4 text-amber-500" /> },
          { label: 'Notice', value: summary?.notice ?? 0, icon: <AlertTriangle className="size-4 text-muted-foreground" /> },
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

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertDescription>Gagal memuat log alert/fault: {error}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Daftar Event Alert</CardTitle>
          <CardDescription>Menampilkan riwayat {days} hari terakhir (zona waktu WITA)</CardDescription>
        </CardHeader>
        <CardContent>
          {loading && !data ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              Memuat log alert dari DeyeCloud...
            </div>
          ) : alerts.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <CheckCircle2 className="size-10 mx-auto text-emerald-500" />
              <p className="text-sm font-medium">
                Tidak ada fault/alert pada {days} hari terakhir
              </p>
              <p className="text-xs text-muted-foreground">
                Inverter dan station dalam kondisi normal menurut catatan DeyeCloud.
              </p>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Waktu Mulai</TableHead>
                    <TableHead>Waktu Selesai</TableHead>
                    <TableHead>Level</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Alert</TableHead>
                    <TableHead>Kode</TableHead>
                    <TableHead>Perangkat</TableHead>
                    <TableHead>Penyebab & Solusi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {alerts.map((a, idx) => (
                    <TableRow key={a.alertId ?? `${a.alertStartTime}-${a.alertCode}-${idx}`}>
                      <TableCell className="font-data text-xs">{fmtTime(a.alertStartTime)}</TableCell>
                      <TableCell className="font-data text-xs text-muted-foreground">
                        {fmtTime(a.alertEndTime)}
                      </TableCell>
                      <TableCell>
                        <LevelBadge level={a.level} />
                      </TableCell>
                      <TableCell>
                        <Badge variant={a.status === 1 ? 'destructive' : 'success'}>
                          {a.status === 1 ? 'AKTIF' : 'SELESAI'}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-normal max-w-xs">
                        <div className="font-medium">{a.alertName}</div>
                        {a.description && (
                          <div className="text-xs text-muted-foreground mt-0.5">{a.description}</div>
                        )}
                      </TableCell>
                      <TableCell className="font-data text-xs text-muted-foreground">
                        {a.alertCode ?? '-'}
                      </TableCell>
                      <TableCell className="font-data text-xs text-muted-foreground">
                        <div>{a.deviceSn ?? '-'}</div>
                        {a.source === 'station' && (
                          <div className="text-[10px] opacity-75">station</div>
                        )}
                      </TableCell>
                      <TableCell className="text-xs whitespace-normal max-w-xs text-muted-foreground">
                        {a.reason && <div>Sebab: {a.reason}</div>}
                        {a.solution && <div>Solusi: {a.solution}</div>}
                        {!a.reason && !a.solution && '-'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        Sumber: DeyeCloud Open API (device/alertList & station/alertList). Waktu ditampilkan zona WITA (Asia/Makassar).
      </p>
    </div>
  );
};
