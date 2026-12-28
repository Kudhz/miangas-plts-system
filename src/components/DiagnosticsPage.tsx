import React from 'react';
import type { OverviewResponse } from '../types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface DiagnosticsPageProps {
  data: OverviewResponse;
}

export const DiagnosticsPage: React.FC<DiagnosticsPageProps> = ({ data }) => {
  const { pvStrings, phases, battery, system, summary, devices } = data;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">3-Phase & BMS Diagnostics</h1>
        <p className="text-sm text-muted-foreground">
          Pembacaan tegangan AC, arus, string PV MPPT, kesehatan BMS lithium, dan firmware inverter.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Telemetri Listrik 3-Fasa (L1 / L2 / L3)</CardTitle>
          <CardDescription>Pembacaan tegangan AC, arus, daya beban, dan generator per fasa</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fasa</TableHead>
                  <TableHead>AC Voltage (V)</TableHead>
                  <TableHead>AC Current (A)</TableHead>
                  <TableHead>Load Voltage (V)</TableHead>
                  <TableHead>Load Power (W)</TableHead>
                  <TableHead>Gen Voltage (V)</TableHead>
                  <TableHead>Gen Power (W)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="font-data">
                {phases.map((p) => (
                  <TableRow key={p.phase}>
                    <TableCell className="font-sans font-medium">{p.phase}</TableCell>
                    <TableCell className="text-muted-foreground">{p.gridVoltageV.toFixed(2)}</TableCell>
                    <TableCell className="text-muted-foreground">{p.gridCurrentA.toFixed(2)}</TableCell>
                    <TableCell className="font-medium text-sky-600 dark:text-sky-400">
                      {p.loadVoltageV.toFixed(2)}
                    </TableCell>
                    <TableCell className="font-semibold">{p.loadPowerW}</TableCell>
                    <TableCell className="text-muted-foreground">{p.genVoltageV.toFixed(2)}</TableCell>
                    <TableCell className="text-muted-foreground">{p.genPowerW}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Input String Solar PV (MPPT)</CardTitle>
            <CardDescription>Tegangan DC, arus DC, dan daya sesaat masing-masing string PV</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>String</TableHead>
                    <TableHead>Voltage (V)</TableHead>
                    <TableHead>Current (A)</TableHead>
                    <TableHead>Power (W)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="font-data">
                  {pvStrings.map((s) => (
                    <TableRow key={s.index}>
                      <TableCell className="font-sans font-medium">PV{s.index}</TableCell>
                      <TableCell className="font-medium text-amber-600 dark:text-amber-400">
                        {s.voltageV.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{s.currentA.toFixed(2)}</TableCell>
                      <TableCell className="font-semibold">{s.powerW}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Kesehatan Baterai & BMS</CardTitle>
            <CardDescription>Parameter aktual inverter dan laporan BMS lithium</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
              {[
                ['SOC / BMS', `${battery.soc}% / ${battery.bmsSoc}%`, 'text-emerald-600 dark:text-emerald-400'],
                ['Suhu Baterai', `${battery.temperatureC.toFixed(1)} °C`, ''],
                ['Tegangan / BMS', `${battery.voltageV.toFixed(2)}V / ${battery.bmsVoltageV.toFixed(2)}V`, ''],
                ['Arus Total / BMS', `${battery.currentA.toFixed(2)}A / ${battery.bmsCurrentA}A`, ''],
                ['Kapasitas Rated', `${battery.ratedCapacityAh} Ah`, ''],
                ['Charge Limit', `${battery.chargeVoltageV.toFixed(2)} V`, ''],
                ['Charge Harian / Total', `${summary.dailyChargeKwh.toFixed(1)} / ${summary.totalChargeKwh.toFixed(1)} kWh`, 'text-muted-foreground'],
                ['Discharge Harian / Total', `${summary.dailyDischargeKwh.toFixed(1)} / ${summary.totalDischargeKwh.toFixed(1)} kWh`, 'text-muted-foreground'],
              ].map(([label, val, cls]) => (
                <div key={label} className="flex justify-between border-b pb-2">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className={`font-data font-semibold ${cls}`}>{val}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Perangkat & Versi Firmware</CardTitle>
          <CardDescription>Status koneksi perangkat dan versi firmware inverter</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2.5">
            {devices.map((d) => (
              <div key={d.deviceSn} className="rounded-lg border bg-muted/40 px-4 py-3 flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium">
                    {d.deviceType === 'INVERTER'
                      ? 'Inverter 20K'
                      : d.deviceType === 'COLLECTOR'
                        ? 'Logger WiFi'
                        : d.deviceType}
                  </div>
                  <div className="text-xs font-data text-muted-foreground">
                    SN: {d.deviceSn} • Product: {d.productId}
                  </div>
                </div>
                <Badge variant={d.connectStatus === 1 ? 'success' : 'destructive'}>
                  {d.connectStatus === 1 ? 'ONLINE' : 'OFFLINE'}
                </Badge>
              </div>
            ))}
          </div>
          <dl className="rounded-lg border bg-muted/40 grid grid-cols-2 gap-4 text-sm p-4">
            <div>
              <dt className="text-xs text-muted-foreground">Firmware MAIN</dt>
              <dd className="font-data font-semibold mt-0.5">{system.firmwareMain}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Firmware HMI</dt>
              <dd className="font-data font-semibold mt-0.5">{system.firmwareHmi}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Protokol</dt>
              <dd className="font-data font-semibold mt-0.5">{system.protocolVersion}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Suhu AC Inverter</dt>
              <dd className="font-data font-semibold mt-0.5">{system.acTemperatureC.toFixed(1)} °C</dd>
            </div>
          </dl>
        </CardContent>
      </Card>
    </div>
  );
};
