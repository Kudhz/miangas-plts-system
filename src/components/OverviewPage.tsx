import React, { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Sun, Zap, BatteryCharging, Thermometer, ArrowUpRight } from 'lucide-react';
import type { NavPage, OverviewResponse, ThemeMode } from '../types';
import { EnergyFlowPanel } from './EnergyFlowPanel';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface OverviewPageProps {
  data: OverviewResponse;
  theme: ThemeMode;
  onNavigate: (page: NavPage) => void;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({ data, theme, onNavigate }) => {
  const [viewTab, setViewTab] = useState<'topology' | 'trend' | 'devices'>('topology');
  const { summary, phases, battery, system, history, station, devices } = data;

  const totalPhaseW = Math.max(1, phases.reduce((a, b) => a + b.loadPowerW, 0));

  const trendData =
    history.length > 0
      ? history
      : [
          {
            label: 'Sekarang',
            pvW: summary.generationPowerW,
            loadW: summary.consumptionPowerW,
            batteryW: summary.batteryPowerW,
            soc: summary.batterySoc,
          },
        ];

  const gridStroke = theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const axisColor = theme === 'dark' ? '#a1a1aa' : '#71717a';

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">Miangas PLTS System 20KWP</h1>
            <Badge variant="success">
              Online •{' '}
              {station?.gridInterconnectionType === 'BATTERY_BACKUP' ? 'Battery Backup' : 'Hybrid'}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Ringkasan telemetri real-time solar PV, beban 3-fasa, baterai BMS, dan jaringan PLN.
          </p>
        </div>

        <Card className="py-3 px-4 w-full sm:w-72 gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground font-medium">Kesiapan Baterai (SOC)</span>
            <span className="font-data font-semibold text-sm">{battery.soc}%</span>
          </div>
          <Progress value={Math.min(100, Math.max(0, battery.soc))} />
          <div className="text-[11px] font-data text-muted-foreground">
            {battery.ratedCapacityAh} Ah • {battery.temperatureC.toFixed(1)} °C • {battery.powerW} W
          </div>
        </Card>
      </div>

      {/* 4 KPI Cards — 2x2 on mobile/tablet, 1x4 on desktop */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <Card className="py-3.5 sm:py-5 gap-2 sm:gap-3">
          <CardHeader className="flex flex-row items-center justify-between px-3.5 sm:px-6 pb-0">
            <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">Produksi PV</CardTitle>
            <Sun className="size-4 text-muted-foreground shrink-0" />
          </CardHeader>
          <CardContent className="px-3.5 sm:px-6 space-y-1.5">
            <div className="text-lg sm:text-2xl font-bold font-data leading-tight">
              {summary.dailyProductionKwh.toFixed(2)}{' '}
              <span className="text-xs sm:text-sm font-normal text-muted-foreground">kWh</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground">
              <Badge variant="secondary" className="font-data text-[10px] sm:text-[11px] px-1.5">
                {summary.generationPowerW} W live
              </Badge>
              <span className="font-data truncate">
                {summary.totalProductionKwh.toLocaleString('id-ID')} kWh
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="py-3.5 sm:py-5 gap-2 sm:gap-3">
          <CardHeader className="flex flex-row items-center justify-between px-3.5 sm:px-6 pb-0">
            <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">Beban Aktif</CardTitle>
            <Zap className="size-4 text-muted-foreground shrink-0" />
          </CardHeader>
          <CardContent className="px-3.5 sm:px-6 space-y-1.5">
            <div className="text-lg sm:text-2xl font-bold font-data leading-tight">
              {summary.consumptionPowerW.toLocaleString('id-ID')}{' '}
              <span className="text-xs sm:text-sm font-normal text-muted-foreground">W</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground">
              <Badge variant="secondary" className="font-data text-[10px] sm:text-[11px] px-1.5">
                {summary.dailyConsumptionKwh.toFixed(2)} kWh
              </Badge>
              <span>Hari ini</span>
            </div>
          </CardContent>
        </Card>

        <Card className="py-3.5 sm:py-5 gap-2 sm:gap-3">
          <CardHeader className="flex flex-row items-center justify-between px-3.5 sm:px-6 pb-0">
            <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">Baterai & BMS</CardTitle>
            <BatteryCharging className="size-4 text-muted-foreground shrink-0" />
          </CardHeader>
          <CardContent className="px-3.5 sm:px-6 space-y-1.5">
            <div className="text-lg sm:text-2xl font-bold font-data leading-tight">
              {battery.soc}%{' '}
              <span className="text-xs sm:text-sm font-normal text-muted-foreground">/ 100</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground font-data">
              <Badge variant="secondary" className="font-data text-[10px] sm:text-[11px] px-1.5">
                {battery.voltageV.toFixed(2)} V
              </Badge>
              <span>{battery.currentA.toFixed(2)} A</span>
            </div>
          </CardContent>
        </Card>

        <Card className="py-3.5 sm:py-5 gap-2 sm:gap-3">
          <CardHeader className="flex flex-row items-center justify-between px-3.5 sm:px-6 pb-0">
            <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">Thermal & Grid</CardTitle>
            <Thermometer className="size-4 text-muted-foreground shrink-0" />
          </CardHeader>
          <CardContent className="px-3.5 sm:px-6 space-y-1.5">
            <div className="text-lg sm:text-2xl font-bold font-data leading-tight">
              {system.acTemperatureC.toFixed(1)}{' '}
              <span className="text-xs sm:text-sm font-normal text-muted-foreground">°C</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs text-muted-foreground">
              <Badge variant="secondary" className="font-data text-[10px] sm:text-[11px] px-1.5">
                {system.frequencyHz.toFixed(1)} Hz
              </Badge>
              <span className="truncate">Grid: {system.gridRelayStatus}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <Card className="xl:col-span-8">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle>Monitoring Operasi Real-Time</CardTitle>
              <CardDescription>
                Topologi aliran daya, tren beban, dan status perangkat terhubung
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Tabs
                value={viewTab}
                onValueChange={(v) => setViewTab(v as 'topology' | 'trend' | 'devices')}
              >
                <TabsList>
                  <TabsTrigger value="topology">Topologi</TabsTrigger>
                  <TabsTrigger value="trend">Tren Daya</TabsTrigger>
                  <TabsTrigger value="devices">Perangkat</TabsTrigger>
                </TabsList>
              </Tabs>
              <Button variant="outline" size="sm" onClick={() => onNavigate('reports')}>
                <span>Laporan</span>
                <ArrowUpRight className="size-3.5" />
              </Button>
            </div>
          </CardHeader>

          <CardContent>
            {viewTab === 'topology' && <EnergyFlowPanel data={data} />}

            {viewTab === 'trend' && (
              <div className="h-80 pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 10, right: 12, left: -14, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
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
                    <Area
                      type="monotone"
                      dataKey="pvW"
                      name="PV (W)"
                      stroke="#f59e0b"
                      strokeWidth={2}
                      fill="#f59e0b"
                      fillOpacity={0.14}
                    />
                    <Area
                      type="monotone"
                      dataKey="loadW"
                      name="Load (W)"
                      stroke="#0ea5e9"
                      strokeWidth={2}
                      fill="#0ea5e9"
                      fillOpacity={0.14}
                    />
                    <Area
                      type="monotone"
                      dataKey="batteryW"
                      name="Baterai (W)"
                      stroke="#10b981"
                      strokeWidth={2}
                      fill="#10b981"
                      fillOpacity={0.14}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}

            {viewTab === 'devices' && (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Perangkat</TableHead>
                      <TableHead>Serial Number</TableHead>
                      <TableHead>Product ID</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {devices.map((d) => (
                      <TableRow key={d.deviceSn}>
                        <TableCell className="font-medium">
                          {d.deviceType === 'INVERTER'
                            ? 'Inverter 20K'
                            : d.deviceType === 'COLLECTOR'
                              ? 'Logger WiFi'
                              : d.deviceType}
                        </TableCell>
                        <TableCell className="font-data text-xs text-muted-foreground">
                          {d.deviceSn}
                        </TableCell>
                        <TableCell className="font-data text-xs text-muted-foreground">
                          {d.productId}
                        </TableCell>
                        <TableCell>
                          <Badge variant={d.connectStatus === 1 ? 'success' : 'destructive'}>
                            {d.connectStatus === 1 ? 'Online' : 'Offline'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right Column: 3-Phase Load Distribution */}
        <Card className="xl:col-span-4">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Distribusi Beban 3-Fasa</CardTitle>
              <CardDescription>Keseimbangan beban AC output</CardDescription>
            </div>
            <Badge variant="success">Aman</Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            {phases.map((p) => {
              const sharePct = Math.round((p.loadPowerW / totalPhaseW) * 100);
              return (
                <div key={p.phase} className="rounded-lg border bg-muted/40 p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">{p.phase} • Output AC</span>
                    <span className="font-data font-semibold">
                      {p.loadPowerW} W ({p.loadVoltageV.toFixed(1)}V)
                    </span>
                  </div>
                  <Progress value={Math.max(4, sharePct)} />
                  <div className="text-[11px] text-muted-foreground">
                    Porsi {sharePct}% dari total beban aktif {summary.consumptionPowerW} W
                  </div>
                </div>
              );
            })}

            <Separator />

            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Charge / Discharge Hari Ini</span>
              <span className="font-data font-semibold">
                {summary.dailyChargeKwh.toFixed(1)} / {summary.dailyDischargeKwh.toFixed(1)} kWh
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
