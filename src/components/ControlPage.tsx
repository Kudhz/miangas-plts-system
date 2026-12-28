import React, { useEffect, useState } from 'react';
import { ShieldAlert, CheckCircle2, RefreshCw, Send, AlertTriangle } from 'lucide-react';
import { api } from '../api';
import type { InverterConfigResponse } from '../types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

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
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Inverter Control</h1>
          <p className="text-sm text-muted-foreground">
            Pengaturan Work Mode, Energy Pattern, Charging Baterai, dan jadwal Time-of-Use (TOU).
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadConfig} disabled={loading}>
          <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Cek Ulang Izin</span>
        </Button>
      </div>

      <Alert variant={config?.permissionGranted ? 'success' : error ? 'destructive' : 'warning'}>
        {config?.permissionGranted ? (
          <CheckCircle2 className="size-4" />
        ) : (
          <ShieldAlert className="size-4" />
        )}
        <AlertTitle>Status Izin Commission Control DeyeCloud</AlertTitle>
        <AlertDescription>
          {loading ? (
            'Memeriksa izin endpoint config/system, config/battery, dan config/tou...'
          ) : error ? (
            error
          ) : config?.permissionGranted ? (
            <>
              Izin Commission Control aktif untuk Inverter SN{' '}
              <span className="font-data font-medium">{config.deviceSn}</span>.
            </>
          ) : (
            <div className="space-y-1">
              <p>{config?.permissionMessage}</p>
              <p className="text-xs opacity-80">
                Semua form kontrol terhubung ke endpoint resmi DeyeCloud (<span className="font-data">/v1.0/order/*</span>) dan otomatis mencatat Audit Log.
              </p>
            </div>
          )}
        </AlertDescription>
      </Alert>

      {lastResult && (
        <Alert variant={lastResult.ok ? 'success' : 'destructive'}>
          {lastResult.ok ? <CheckCircle2 className="size-4" /> : <AlertTriangle className="size-4" />}
          <AlertDescription>{lastResult.message}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>System Work Mode & Prioritas</CardTitle>
            <CardDescription>
              Mengatur perilaku ekspor grid dan prioritas suplai energi inverter
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2.5">
              <Label>Work Mode</Label>
              <Select value={workMode} onValueChange={setWorkMode}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="SELLING_FIRST">Selling First</SelectItem>
                  <SelectItem value="ZERO_EXPORT_TO_LOAD">Zero Export to Load</SelectItem>
                  <SelectItem value="ZERO_EXPORT_TO_CT">Zero Export to CT</SelectItem>
                </SelectContent>
              </Select>
              <Button
                type="button"
                onClick={() =>
                  setPending({
                    title: 'Ubah System Work Mode',
                    action: 'workMode',
                    summary: `Mengubah Work Mode inverter ${inverterSn} menjadi ${workMode}.`,
                    payload: { workMode },
                  })
                }
              >
                <Send className="size-4" />
                <span>Kirim Work Mode</span>
              </Button>
            </div>

            <Separator />

            <div className="space-y-2.5">
              <Label>Energy Pattern</Label>
              <Select value={energyPattern} onValueChange={setEnergyPattern}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="BATTERY_FIRST">Battery First (Prioritas Isi Baterai)</SelectItem>
                  <SelectItem value="LOAD_FIRST">Load First (Prioritas Suplai Beban)</SelectItem>
                </SelectContent>
              </Select>
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setPending({
                    title: 'Ubah Energy Pattern',
                    action: 'energyPattern',
                    summary: `Mengubah Energy Pattern inverter ${inverterSn} menjadi ${energyPattern}.`,
                    payload: { energyPattern },
                  })
                }
              >
                <Send className="size-4" />
                <span>Kirim Energy Pattern</span>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Kontrol Baterai & Time of Use</CardTitle>
            <CardDescription>
              Aktifkan mode charging atau atur jadwal Time-of-Use (TOU) dengan batas aman
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Mode Baterai</Label>
                  <Select value={batteryMode} onValueChange={setBatteryMode}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="GRID_CHARGE">Grid Charge</SelectItem>
                      <SelectItem value="GEN_CHARGE">Generator Charge</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select
                    value={batteryAction}
                    onValueChange={(v) => setBatteryAction(v as 'on' | 'off')}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="on">Aktif (ON)</SelectItem>
                      <SelectItem value="off">Nonaktif (OFF)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setPending({
                    title: 'Kontrol Mode Charging Baterai',
                    action: 'batteryMode',
                    summary: `Mengatur ${batteryMode} menjadi ${batteryAction.toUpperCase()} pada inverter ${inverterSn}.`,
                    payload: { batteryModeType: batteryMode, action: batteryAction },
                  })
                }
              >
                <Send className="size-4" />
                <span>Terapkan Mode Baterai</span>
              </Button>
            </div>

            <Separator />

            <div className="space-y-3">
              <Label>Slot Time-of-Use (TOU)</Label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="tou-start" className="text-xs text-muted-foreground">Mulai</Label>
                  <Input
                    id="tou-start"
                    type="time"
                    value={touStart}
                    onChange={(e) => setTouStart(e.target.value)}
                    className="font-data"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="tou-end" className="text-xs text-muted-foreground">Selesai</Label>
                  <Input
                    id="tou-end"
                    type="time"
                    value={touEnd}
                    onChange={(e) => setTouEnd(e.target.value)}
                    className="font-data"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="tou-power" className="text-xs text-muted-foreground">Max (W)</Label>
                  <Input
                    id="tou-power"
                    type="number"
                    min={500}
                    max={20000}
                    step={100}
                    value={touPowerW}
                    onChange={(e) => setTouPowerW(Number(e.target.value))}
                    className="font-data"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="tou-soc" className="text-xs text-muted-foreground">SOC (%)</Label>
                  <Input
                    id="tou-soc"
                    type="number"
                    min={15}
                    max={100}
                    value={touSoc}
                    onChange={(e) => setTouSoc(Number(e.target.value))}
                    className="font-data"
                  />
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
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
              >
                <Send className="size-4" />
                <span>Kirim Jadwal TOU</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={Boolean(pending)} onOpenChange={(open) => !open && !executing && setPending(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="size-5 text-amber-500" />
              Konfirmasi Eksekusi Kontrol Inverter
            </DialogTitle>
            <DialogDescription>{pending?.summary}</DialogDescription>
          </DialogHeader>
          {pending && (
            <pre className="rounded-md border bg-muted p-3 text-xs font-data overflow-x-auto">
              {JSON.stringify(pending.payload, null, 2)}
            </pre>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPending(null)} disabled={executing}>
              Batal
            </Button>
            <Button onClick={confirmAndExecute} disabled={executing}>
              {executing ? 'Mengirim...' : 'Ya, Kirim Perintah'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
