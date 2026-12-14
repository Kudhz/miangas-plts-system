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
import { Sun, Zap, BatteryCharging, Thermometer } from 'lucide-react';
import type { NavPage, OverviewResponse, ThemeMode } from '../types';
import { EnergyFlowPanel } from './EnergyFlowPanel';
import { BrandLogo } from './BrandLogo';

interface OverviewPageProps {
  data: OverviewResponse;
  theme: ThemeMode;
  onNavigate: (page: NavPage) => void;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({ data, theme, onNavigate }) => {
  const [viewTab, setViewTab] = useState<'topology' | 'trend' | 'devices'>('topology');
  const { summary, phases, battery, system, history, station, devices } = data;

  const totalPhaseW = Math.max(1, phases.reduce((a, b) => a + b.loadPowerW, 0));
  const phaseColors = ['var(--c-primary)', 'var(--c-info)', 'var(--c-secondary)'];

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

  const tooltipBg = theme === 'dark' ? '#1C252E' : '#FFFFFF';
  const tooltipBorder = theme === 'dark' ? 'rgba(145,158,171,0.24)' : '#E5E7EB';
  const tooltipText = theme === 'dark' ? '#FFFFFF' : '#1C252E';

  return (
    <div className="space-y-6">
      {/* Adaptive Hero Banner (Follows Active Light & Dark Theme) */}
      <section
        className="rounded-2xl p-6 lg:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6 border transition-colors"
        style={{
          backgroundColor: 'var(--bg-hero)',
          borderColor: 'var(--bg-hero-border)',
        }}
      >
        <div className="flex items-center gap-4 max-w-2xl">
          <BrandLogo size={52} className="hidden sm:block shadow-sm" />
          <div className="space-y-2">
            <div
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold tracking-wide uppercase"
              style={{
                backgroundColor: 'var(--c-primary-bg)',
                color: 'var(--c-primary)',
              }}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#22c55e]" />
              <span>
                Inverter Online • {station?.gridInterconnectionType === 'BATTERY_BACKUP' ? 'Battery Backup' : 'Hybrid'}
              </span>
            </div>
            <h1
              className="text-xl sm:text-2xl font-bold tracking-tight"
              style={{ color: 'var(--hero-title)' }}
            >
              Miangas PLTS System 20KWP
            </h1>
          </div>
        </div>

        {/* Adaptive Readiness Card inside Hero */}
        <div
          className="rounded-xl p-4 w-full lg:w-72 shrink-0 border"
          style={{
            backgroundColor: 'var(--bg-hero-card)',
            borderColor: 'var(--bg-hero-card-border)',
          }}
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium" style={{ color: 'var(--hero-text)' }}>
              Kesiapan Baterai (SOC)
            </span>
            <span className="text-base font-bold font-data" style={{ color: 'var(--c-primary)' }}>
              {battery.soc}%
            </span>
          </div>
          <div
            className="mt-2.5 h-2 w-full rounded-full overflow-hidden"
            style={{ backgroundColor: 'var(--hero-track)' }}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.min(100, Math.max(0, battery.soc))}%`,
                backgroundColor: 'var(--c-primary)',
              }}
            />
          </div>
          <div className="mt-2 text-[11px] font-data" style={{ color: 'var(--hero-muted)' }}>
            {battery.ratedCapacityAh} Ah Lithium • {battery.temperatureC.toFixed(1)} °C •{' '}
            {battery.powerW} W
          </div>
        </div>
      </section>

      {/* 4 KPI Stat Cards (Compact 2x2 on mobile, 4-col on desktop) */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-5">
        {/* Card 1: Produksi PV */}
        <div className="scada-panel p-3 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1.5 sm:gap-2">
            <span className="text-[11px] sm:text-xs font-semibold leading-tight" style={{ color: 'var(--text-muted)' }}>
              Produksi PV
            </span>
            <div
              className="h-7 w-7 sm:h-10 sm:w-10 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--c-primary-bg)', color: 'var(--c-primary)' }}
            >
              <Sun className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
            </div>
          </div>
          <div className="mt-2 sm:mt-3 text-lg sm:text-[26px] font-bold font-data leading-tight" style={{ color: 'var(--text-primary)' }}>
            {summary.dailyProductionKwh.toFixed(2)}{' '}
            <span className="text-[11px] sm:text-sm font-medium" style={{ color: 'var(--text-muted)' }}>
              kWh
            </span>
          </div>
          <div className="mt-2 sm:mt-3 flex flex-wrap items-center gap-1 sm:gap-2 text-[10px] sm:text-xs">
            <span
              className="px-1.5 sm:px-2 py-0.5 rounded-md font-bold text-[10px] sm:text-[11px]"
              style={{ backgroundColor: 'var(--c-primary-bg)', color: 'var(--c-primary)' }}
            >
              {summary.generationPowerW} W live
            </span>
            <span className="font-data text-[10px] sm:text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
              Total {summary.totalProductionKwh.toLocaleString('id-ID')} kWh
            </span>
          </div>
        </div>

        {/* Card 2: Pemakaian Beban */}
        <div className="scada-panel p-3 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1.5 sm:gap-2">
            <span className="text-[11px] sm:text-xs font-semibold leading-tight" style={{ color: 'var(--text-muted)' }}>
              Beban Aktif
            </span>
            <div
              className="h-7 w-7 sm:h-10 sm:w-10 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--c-info-bg)', color: 'var(--c-info)' }}
            >
              <Zap className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
            </div>
          </div>
          <div className="mt-2 sm:mt-3 text-lg sm:text-[26px] font-bold font-data leading-tight" style={{ color: 'var(--text-primary)' }}>
            {summary.consumptionPowerW.toLocaleString('id-ID')}{' '}
            <span className="text-[11px] sm:text-sm font-medium" style={{ color: 'var(--text-muted)' }}>
              W
            </span>
          </div>
          <div className="mt-2 sm:mt-3 flex flex-wrap items-center gap-1 sm:gap-2 text-[10px] sm:text-xs">
            <span
              className="px-1.5 sm:px-2 py-0.5 rounded-md font-bold text-[10px] sm:text-[11px]"
              style={{ backgroundColor: 'var(--c-info-bg)', color: 'var(--c-info)' }}
            >
              {summary.dailyConsumptionKwh.toFixed(2)} kWh
            </span>
            <span className="text-[10px] sm:text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
              Hari ini
            </span>
          </div>
        </div>

        {/* Card 3: Baterai & BMS */}
        <div className="scada-panel p-3 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1.5 sm:gap-2">
            <span className="text-[11px] sm:text-xs font-semibold leading-tight" style={{ color: 'var(--text-muted)' }}>
              Baterai & BMS
            </span>
            <div
              className="h-7 w-7 sm:h-10 sm:w-10 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--c-secondary-bg)', color: 'var(--c-secondary)' }}
            >
              <BatteryCharging className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
            </div>
          </div>
          <div className="mt-2 sm:mt-3 text-lg sm:text-[26px] font-bold font-data leading-tight" style={{ color: 'var(--text-primary)' }}>
            {battery.soc}%{' '}
            <span className="text-[11px] sm:text-sm font-medium" style={{ color: 'var(--text-muted)' }}>
              / 100
            </span>
          </div>
          <div className="mt-2 sm:mt-3 flex flex-wrap items-center gap-1 sm:gap-2 text-[10px] sm:text-xs">
            <span
              className="px-1.5 sm:px-2 py-0.5 rounded-md font-bold text-[10px] sm:text-[11px] font-data"
              style={{ backgroundColor: 'var(--c-secondary-bg)', color: 'var(--c-secondary)' }}
            >
              {battery.voltageV.toFixed(2)} V
            </span>
            <span className="font-data text-[10px] sm:text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
              {battery.currentA.toFixed(2)} A
            </span>
          </div>
        </div>

        {/* Card 4: Suhu & Frekuensi */}
        <div className="scada-panel p-3 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1.5 sm:gap-2">
            <span className="text-[11px] sm:text-xs font-semibold leading-tight" style={{ color: 'var(--text-muted)' }}>
              Thermal & Grid
            </span>
            <div
              className="h-7 w-7 sm:h-10 sm:w-10 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--c-warning-bg)', color: 'var(--c-warning)' }}
            >
              <Thermometer className="h-3.5 w-3.5 sm:h-5 sm:w-5" />
            </div>
          </div>
          <div className="mt-2 sm:mt-3 text-lg sm:text-[26px] font-bold font-data leading-tight" style={{ color: 'var(--text-primary)' }}>
            {system.acTemperatureC.toFixed(1)}{' '}
            <span className="text-[11px] sm:text-sm font-medium" style={{ color: 'var(--text-muted)' }}>
              °C
            </span>
          </div>
          <div className="mt-2 sm:mt-3 flex flex-wrap items-center gap-1 sm:gap-2 text-[10px] sm:text-xs">
            <span
              className="px-1.5 sm:px-2 py-0.5 rounded-md font-bold text-[10px] sm:text-[11px] font-data"
              style={{ backgroundColor: 'var(--c-warning-bg)', color: 'var(--c-warning-text)' }}
            >
              {system.frequencyHz.toFixed(1)} Hz
            </span>
            <span className="text-[10px] sm:text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
              Grid: {system.gridRelayStatus}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Split Row (8 cols Main Panel + 4 cols Target/3-Phase Panel — Exact KawanCPNS Layout) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left 8 Columns: Switchable Main Panel (Topology / Trend / Devices) */}
        <section className="scada-panel p-5 xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
            <div>
              <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                Monitoring Operasi Real-Time
              </h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Topologi aliran daya, tren beban, dan status perangkat terhubung
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex p-1 rounded-xl border"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                {[
                  { id: 'topology', label: 'Topologi' },
                  { id: 'trend', label: 'Tren Daya' },
                  { id: 'devices', label: 'Perangkat' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setViewTab(t.id as 'topology' | 'trend' | 'devices')}
                    className="px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                    style={
                      viewTab === t.id
                        ? { backgroundColor: 'var(--bg-surface)', color: 'var(--c-primary)' }
                        : { color: 'var(--text-muted)' }
                    }
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('reports')}
                className="px-3.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                Lihat Laporan
              </button>
            </div>
          </div>

          {viewTab === 'topology' && <EnergyFlowPanel data={data} />}

          {viewTab === 'trend' && (
            <div className="h-80 pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 12, left: -14, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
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
                  <Area type="monotone" dataKey="pvW" name="PV (W)" stroke="#FFAB00" strokeWidth={2.5} fill="#FFAB00" fillOpacity={0.14} />
                  <Area type="monotone" dataKey="loadW" name="Load (W)" stroke="#00B8D9" strokeWidth={2.5} fill="#00B8D9" fillOpacity={0.14} />
                  <Area type="monotone" dataKey="batteryW" name="Baterai (W)" stroke="#00A76F" strokeWidth={2.5} fill="#00A76F" fillOpacity={0.14} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          {viewTab === 'devices' && (
            <div className="overflow-x-auto pt-1">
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
                    <th className="px-4 py-3 font-bold rounded-l-lg">Perangkat</th>
                    <th className="px-4 py-3 font-bold">Serial Number</th>
                    <th className="px-4 py-3 font-bold">Product ID</th>
                    <th className="px-4 py-3 font-bold rounded-r-lg">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
                  {devices.map((d) => (
                    <tr key={d.deviceSn} style={{ borderColor: 'var(--border-hairline)' }}>
                      <td className="px-4 py-3.5 font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {d.deviceType === 'INVERTER'
                          ? 'Inverter 20K'
                          : d.deviceType === 'COLLECTOR'
                            ? 'Logger WiFi'
                            : d.deviceType}
                      </td>
                      <td className="px-4 py-3.5 font-data text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {d.deviceSn}
                      </td>
                      <td className="px-4 py-3.5 font-data text-xs" style={{ color: 'var(--text-muted)' }}>
                        {d.productId}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold"
                          style={
                            d.connectStatus === 1
                              ? { backgroundColor: 'var(--c-primary-bg)', color: 'var(--c-primary)' }
                              : { backgroundColor: 'var(--c-error-bg)', color: 'var(--c-error)' }
                          }
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              d.connectStatus === 1 ? 'bg-[#00A76F]' : 'bg-[#FF5630]'
                            }`}
                          />
                          {d.connectStatus === 1 ? 'Online' : 'Offline'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Right 4 Columns: 3-Phase Load Balance (Exact KawanCPNS "Target Passing Grade BKN" Card) */}
        <section className="scada-panel p-5 xl:col-span-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              Distribusi Beban 3-Fasa
            </h2>
            <span
              className="px-2.5 py-0.5 rounded-md text-xs font-bold"
              style={{ backgroundColor: 'var(--c-primary-bg)', color: 'var(--c-primary)' }}
            >
              Aman
            </span>
          </div>

          <div className="space-y-3">
            {phases.map((p, idx) => {
              const sharePct = Math.round((p.loadPowerW / totalPhaseW) * 100);
              const color = phaseColors[idx % phaseColors.length];
              return (
                <div key={p.phase} className="scada-inset p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
                      {p.phase} • Output AC
                    </span>
                    <span className="font-data font-bold" style={{ color }}>
                      {p.loadPowerW} W ({p.loadVoltageV.toFixed(1)}V)
                    </span>
                  </div>
                  <div
                    className="h-2 w-full rounded-full overflow-hidden"
                    style={{ backgroundColor: 'var(--bg-elevated)' }}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${Math.max(8, sharePct)}%`, backgroundColor: color }}
                    />
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    Porsi {sharePct}% dari total beban aktif {summary.consumptionPowerW} W
                  </div>
                </div>
              );
            })}
          </div>

          <div
            className="pt-3 border-t flex items-center justify-between text-xs"
            style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-muted)' }}
          >
            <span>Charge / Discharge Hari Ini</span>
            <span className="font-data font-bold" style={{ color: 'var(--text-primary)' }}>
              {summary.dailyChargeKwh.toFixed(1)} / {summary.dailyDischargeKwh.toFixed(1)} kWh
            </span>
          </div>
        </section>
      </div>
    </div>
  );
};
