import React, { useState } from 'react';
import { Sun, Radio, Fuel, Zap, BatteryCharging, Home, Cloud } from 'lucide-react';
import type { OverviewResponse } from '../types';

type NodeId = 'pv' | 'grid' | 'gen' | 'inverter' | 'battery' | 'load' | 'cloud';

interface EnergyFlowPanelProps {
  data: OverviewResponse;
}

export const EnergyFlowPanel: React.FC<EnergyFlowPanelProps> = ({ data }) => {
  const [selected, setSelected] = useState<NodeId>('battery');
  const { summary, battery, system, pvStrings, phases, devices } = data;

  const pvActive = summary.generationPowerW > 5;
  const gridConnected =
    system.gridRelayStatus.toLowerCase() !== 'break' || Math.abs(summary.gridPowerW) > 5;
  const gridActive = Math.abs(summary.gridPowerW) > 5;
  const genActive = summary.generatorPowerW > 5;
  const loadActive = summary.consumptionPowerW > 5;
  const battPower = summary.batteryPowerW;
  const battActive = Math.abs(battPower) > 5;
  // Backend menormalisasi tanda Deye: positif = charging, negatif = discharging.
  const battDischarging = battPower < -5;
  const loggerDevice = devices.find((d) => d.deviceType === 'COLLECTOR');

  const nodeStroke = (id: NodeId, accent: string) =>
    selected === id ? accent : 'var(--border-strong)';

  const mobileCardStyle = (id: NodeId, accent: string): React.CSSProperties => ({
    backgroundColor: 'var(--bg-surface)',
    borderColor: selected === id ? accent : 'var(--border-hairline)',
    boxShadow: selected === id ? `0 0 0 2px ${accent}25` : 'none',
  });

  return (
    <div className="space-y-3">
      {/* Real-Time Workflow Canvas */}
      <div
        className="scada-canvas rounded-2xl border overflow-hidden"
        style={{ borderColor: 'var(--border-hairline)' }}
      >
        {/* Top Legend Strip */}
        <div
          className="px-4 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 text-[11px]"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <span className="font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Aliran Daya Real-Time
          </span>
          <div className="flex flex-wrap items-center gap-3 font-medium" style={{ color: 'var(--text-muted)' }}>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#f59e0b]" /> PV
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#16a34a]" /> Baterai
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--c-primary)' }} /> Load 3P
            </span>
          </div>
        </div>

        {/* === MOBILE VERTICAL TOPOLOGY (< md) — 100% Fits Mobile Screen === */}
        <div className="md:hidden p-3.5 space-y-3">
          {/* Row 1: Input Sources */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setSelected('pv')}
              className="rounded-xl border p-2.5 text-left cursor-pointer"
              style={mobileCardStyle('pv', '#f59e0b')}
            >
              <div className="flex items-center justify-between">
                <Sun className="h-4 w-4 text-[#f59e0b]" />
                <span className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  PV
                </span>
              </div>
              <div className="mt-1.5 text-sm font-bold font-data" style={{ color: 'var(--text-primary)' }}>
                {summary.generationPowerW}W
              </div>
              <div className="text-[10px] font-data truncate" style={{ color: 'var(--c-warning-text)' }}>
                {summary.dailyProductionKwh.toFixed(1)} kWh
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSelected('grid')}
              className="rounded-xl border p-2.5 text-left cursor-pointer"
              style={mobileCardStyle('grid', gridConnected ? 'var(--c-primary)' : '#ef4444')}
            >
              <div className="flex items-center justify-between">
                <Radio className="h-4 w-4" style={{ color: gridConnected ? 'var(--c-primary)' : '#ef4444' }} />
                <span className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  PLN
                </span>
              </div>
              <div className="mt-1.5 text-sm font-bold font-data" style={{ color: 'var(--text-primary)' }}>
                {summary.gridPowerW}W
              </div>
              <div
                className="text-[10px] font-data truncate"
                style={{ color: gridConnected ? 'var(--c-primary)' : 'var(--c-error)' }}
              >
                {system.gridRelayStatus}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSelected('gen')}
              className="rounded-xl border p-2.5 text-left cursor-pointer"
              style={mobileCardStyle('gen', '#64748b')}
            >
              <div className="flex items-center justify-between">
                <Fuel className="h-4 w-4" style={{ color: 'var(--text-muted)' }} />
                <span className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  Genset
                </span>
              </div>
              <div className="mt-1.5 text-sm font-bold font-data" style={{ color: 'var(--text-primary)' }}>
                {summary.generatorPowerW}W
              </div>
              <div className="text-[10px] font-data truncate" style={{ color: 'var(--text-muted)' }}>
                {genActive ? 'ON' : 'Standby'}
              </div>
            </button>
          </div>

          {/* Vertical Flow Connector (Inputs -> Inverter) */}
          <div className="flex items-center justify-center">
            <svg viewBox="0 0 240 24" className="w-full max-w-[240px] h-6">
              <path
                d="M 40 0 L 40 12 L 200 12 L 200 0 M 120 0 L 120 24"
                fill="none"
                stroke={pvActive || gridActive || genActive ? 'var(--c-primary)' : 'var(--wire-idle)'}
                strokeWidth="2"
                className={pvActive || gridActive || genActive ? 'flow-forward' : ''}
              />
            </svg>
          </div>

          {/* Row 2: Central Inverter Core */}
          <button
            type="button"
            onClick={() => setSelected('inverter')}
            className="w-full rounded-2xl border p-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-hero)',
              borderColor: selected === 'inverter' ? 'var(--c-primary)' : 'var(--bg-hero-border)',
            }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--c-primary-bg)', color: 'var(--c-primary)' }}
              >
                <Zap className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold truncate" style={{ color: 'var(--hero-title)' }}>
                  Deye 20K
                </div>
                <div className="text-[11px] font-data" style={{ color: 'var(--c-primary)' }}>
                  3-Phase Hybrid • {system.frequencyHz.toFixed(1)}Hz
                </div>
              </div>
            </div>
            <div className="text-right font-data text-xs shrink-0" style={{ color: 'var(--hero-text)' }}>
              <div className="font-bold">{system.acTemperatureC.toFixed(1)}°C</div>
              <div className="text-[10px]" style={{ color: 'var(--hero-muted)' }}>
                AC Temp
              </div>
            </div>
          </button>

          {/* Vertical Flow Connector (Inverter <-> Outputs) */}
          <div className="flex items-center justify-center">
            <svg viewBox="0 0 240 28" className="w-full max-w-[240px] h-7">
              <path
                d="M 120 0 L 120 14 L 40 14 L 40 28"
                fill="none"
                stroke={battActive ? '#16a34a' : 'var(--wire-idle)'}
                strokeWidth="2.2"
                className={battActive ? (battDischarging ? 'flow-reverse' : 'flow-forward') : ''}
              />
              <path
                d="M 120 0 L 120 28"
                fill="none"
                stroke={loadActive ? 'var(--c-primary)' : 'var(--wire-idle)'}
                strokeWidth="2.2"
                className={loadActive ? 'flow-forward' : ''}
              />
              <path
                d="M 120 14 L 200 14 L 200 28"
                fill="none"
                stroke="#6366f1"
                strokeWidth="1.6"
                className="flow-forward"
              />
            </svg>
          </div>

          {/* Row 3: Battery, Load 3P, Logger */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setSelected('battery')}
              className="rounded-xl border p-2.5 text-left cursor-pointer"
              style={mobileCardStyle('battery', '#16a34a')}
            >
              <div className="flex items-center justify-between">
                <BatteryCharging className="h-4 w-4 text-[#16a34a]" />
                <span className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  Baterai
                </span>
              </div>
              <div className="mt-1.5 text-sm font-bold font-data text-[#16a34a]">
                {battery.soc}%
              </div>
              <div className="text-[10px] font-data truncate" style={{ color: 'var(--text-muted)' }}>
                {battery.powerW}W • {battery.voltageV.toFixed(1)}V
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSelected('load')}
              className="rounded-xl border p-2.5 text-left cursor-pointer"
              style={mobileCardStyle('load', 'var(--c-primary)')}
            >
              <div className="flex items-center justify-between">
                <Home className="h-4 w-4" style={{ color: 'var(--c-primary)' }} />
                <span className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  Load 3P
                </span>
              </div>
              <div className="mt-1.5 text-sm font-bold font-data" style={{ color: 'var(--text-primary)' }}>
                {summary.consumptionPowerW}W
              </div>
              <div className="text-[10px] font-data truncate" style={{ color: 'var(--c-primary)' }}>
                {summary.dailyConsumptionKwh.toFixed(1)} kWh
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSelected('cloud')}
              className="rounded-xl border p-2.5 text-left cursor-pointer"
              style={mobileCardStyle('cloud', '#6366f1')}
            >
              <div className="flex items-center justify-between">
                <Cloud className="h-4 w-4 text-[#6366f1]" />
                <span className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  Logger
                </span>
              </div>
              <div className="mt-1.5 text-xs font-bold font-data truncate" style={{ color: 'var(--text-primary)' }}>
                Online
              </div>
              <div className="text-[10px] font-data truncate" style={{ color: 'var(--c-secondary)' }}>
                {data.rawCount} params
              </div>
            </button>
          </div>
        </div>

        {/* === DESKTOP / TABLET HORIZONTAL TOPOLOGY (md+) === */}
        <div className="hidden md:block p-4 lg:p-5">
          <svg
            viewBox="0 0 860 365"
            className="w-full h-auto select-none"
            role="img"
            aria-label="Diagram aliran daya real-time Miangas PLTS System"
          >
            {/* 1. Solar PV -> Inverter */}
            <path
              d="M 210 68 L 285 68 Q 295 68 295 78 L 295 150 Q 295 160 305 160 L 345 160"
              fill="none"
              stroke={pvActive ? '#f59e0b' : 'var(--wire-idle)'}
              strokeWidth={pvActive ? '2.5' : '1.5'}
              className={pvActive ? 'flow-forward' : ''}
            />

            {/* 2. PLN Grid <-> Inverter */}
            <path
              d="M 210 185 L 345 185"
              fill="none"
              stroke={gridActive ? 'var(--c-primary)' : 'var(--wire-idle)'}
              strokeWidth={gridActive ? '2.5' : '1.5'}
              strokeDasharray={!gridConnected ? '4 4' : undefined}
              className={gridActive ? 'flow-forward' : ''}
            />

            {/* 3. Genset -> Inverter */}
            <path
              d="M 210 302 L 285 302 Q 295 302 295 292 L 295 220 Q 295 210 305 210 L 345 210"
              fill="none"
              stroke={genActive ? '#f59e0b' : 'var(--wire-idle)'}
              strokeWidth={genActive ? '2.5' : '1.5'}
              strokeDasharray={!genActive ? '4 4' : undefined}
              className={genActive ? 'flow-forward' : ''}
            />

            {/* 4. Battery <-> Inverter */}
            <path
              d="M 515 160 L 555 160 Q 565 160 565 150 L 565 78 Q 565 68 575 68 L 650 68"
              fill="none"
              stroke={battActive ? '#16a34a' : 'var(--wire-idle)'}
              strokeWidth={battActive ? '2.8' : '1.5'}
              className={battActive ? (battDischarging ? 'flow-reverse' : 'flow-forward') : ''}
            />

            {/* 5. Inverter -> Load 3P */}
            <path
              d="M 515 185 L 650 185"
              fill="none"
              stroke={loadActive ? 'var(--c-primary)' : 'var(--wire-idle)'}
              strokeWidth={loadActive ? '2.8' : '1.5'}
              className={loadActive ? 'flow-forward' : ''}
            />

            {/* 6. Inverter -> Logger */}
            <path
              d="M 515 210 L 555 210 Q 565 210 565 220 L 565 292 Q 565 302 575 302 L 650 302"
              fill="none"
              stroke="#6366f1"
              strokeWidth="1.6"
              strokeOpacity="0.6"
              className="flow-forward"
            />

            {/* Live Power Pills */}
            {battActive && (
              <g transform="translate(565, 108)">
                <rect x="-42" y="-11" width="84" height="22" rx="11" fill="var(--bg-surface)" stroke="#16a34a" strokeWidth="1.2" />
                <text x="0" y="3.5" textAnchor="middle" fill="#16a34a" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  {battDischarging ? `← ${Math.abs(battPower)}W` : `${Math.abs(battPower)}W →`}
                </text>
              </g>
            )}
            {loadActive && (
              <g transform="translate(582, 185)">
                <rect x="-32" y="-11" width="64" height="22" rx="11" fill="var(--bg-surface)" stroke="var(--c-primary)" strokeWidth="1.2" />
                <text x="0" y="3.5" textAnchor="middle" fill="var(--c-primary)" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                  {summary.consumptionPowerW}W →
                </text>
              </g>
            )}

            {/* NODE 1: Solar PV */}
            <g onClick={() => setSelected('pv')} className="cursor-pointer">
              <rect x="20" y="26" width="190" height="84" rx="14" fill="var(--bg-surface)" stroke={nodeStroke('pv', '#f59e0b')} strokeWidth={selected === 'pv' ? '2' : '1.2'} />
              <rect x="34" y="44" width="40" height="40" rx="10" fill="var(--c-warning-bg)" />
              <g transform="translate(42, 52)" stroke="#f59e0b" strokeWidth="1.6" fill="none">
                <circle cx="12" cy="6" r="3" />
                <polygon points="3,22 7,12 17,12 21,22" />
                <line x1="12" y1="12" x2="12" y2="22" />
                <line x1="5" y1="17" x2="19" y2="17" />
              </g>
              <text x="86" y="54" fill="var(--text-muted)" fontSize="10.5" fontWeight="600">Solar PV</text>
              <text x="86" y="75" fill="var(--text-primary)" fontSize="16" fontWeight="700" fontFamily="JetBrains Mono, monospace">{summary.generationPowerW} W</text>
              <text x="86" y="92" fill="var(--c-warning-text)" fontSize="10" fontWeight="600" fontFamily="JetBrains Mono, monospace">{summary.dailyProductionKwh.toFixed(2)} kWh</text>
            </g>

            {/* NODE 2: PLN Grid */}
            <g onClick={() => setSelected('grid')} className="cursor-pointer">
              <rect x="20" y="143" width="190" height="84" rx="14" fill="var(--bg-surface)" stroke={nodeStroke('grid', gridConnected ? 'var(--c-primary)' : '#ef4444')} strokeWidth={selected === 'grid' ? '2' : '1.2'} />
              <rect x="34" y="161" width="40" height="40" rx="10" fill={gridConnected ? 'var(--c-primary-bg)' : 'var(--c-error-bg)'} />
              <g transform="translate(42, 169)" stroke={gridConnected ? 'var(--c-primary)' : '#ef4444'} strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2v20" /><path d="M5 7h14" /><path d="M7 13h10" /><path d="M8 22l4-15 4 15" />
              </g>
              <text x="86" y="171" fill="var(--text-muted)" fontSize="10.5" fontWeight="600">PLN Grid</text>
              <text x="86" y="192" fill="var(--text-primary)" fontSize="16" fontWeight="700" fontFamily="JetBrains Mono, monospace">{summary.gridPowerW} W</text>
              <text x="86" y="209" fill={gridConnected ? 'var(--c-primary)' : 'var(--c-error)'} fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">{system.gridRelayStatus}</text>
            </g>

            {/* NODE 3: Genset */}
            <g onClick={() => setSelected('gen')} className="cursor-pointer">
              <rect x="20" y="260" width="190" height="84" rx="14" fill="var(--bg-surface)" stroke={nodeStroke('gen', '#64748b')} strokeWidth={selected === 'gen' ? '2' : '1.2'} />
              <rect x="34" y="278" width="40" height="40" rx="10" fill="var(--bg-subtle)" />
              <g transform="translate(42, 286)" stroke="var(--text-muted)" strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="6" width="14" height="14" rx="2" /><path d="M17 10h2a2 2 0 0 1 2 2v5a1 1 0 0 1-1 1h-3" /><path d="M7 11h6" /><path d="M7 15h4" />
              </g>
              <text x="86" y="288" fill="var(--text-muted)" fontSize="10.5" fontWeight="600">Genset</text>
              <text x="86" y="309" fill="var(--text-primary)" fontSize="16" fontWeight="700" fontFamily="JetBrains Mono, monospace">{summary.generatorPowerW} W</text>
              <text x="86" y="326" fill="var(--text-muted)" fontSize="10" fontWeight="600" fontFamily="JetBrains Mono, monospace">{genActive ? 'RUNNING' : 'STANDBY'}</text>
            </g>

            {/* CENTER CORE: Deye 20K */}
            <g onClick={() => setSelected('inverter')} className="cursor-pointer">
              <rect x="345" y="112" width="170" height="146" rx="18" fill="var(--bg-hero)" stroke={selected === 'inverter' ? 'var(--c-primary)' : 'var(--bg-hero-border)'} strokeWidth={selected === 'inverter' ? '2.5' : '1.5'} />
              <rect x="408" y="128" width="44" height="44" rx="12" fill="var(--c-primary-bg)" />
              <path d="M 432 138 L 422 152 L 430 152 L 428 162 L 438 148 L 430 148 Z" fill="var(--c-primary)" />
              <text x="430" y="192" textAnchor="middle" fill="var(--hero-title)" fontSize="13.5" fontWeight="700">Deye 20K</text>
              <text x="430" y="209" textAnchor="middle" fill="var(--c-primary)" fontSize="10.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">3-PHASE HYBRID</text>
              <line x1="365" y1="222" x2="495" y2="222" stroke="var(--border-hairline)" />
              <text x="430" y="241" textAnchor="middle" fill="var(--hero-text)" fontSize="10" fontFamily="JetBrains Mono, monospace">{system.frequencyHz.toFixed(1)}Hz • {system.acTemperatureC.toFixed(1)}°C</text>
            </g>

            {/* NODE 4: Baterai */}
            <g onClick={() => setSelected('battery')} className="cursor-pointer">
              <rect x="650" y="26" width="190" height="84" rx="14" fill="var(--bg-surface)" stroke={nodeStroke('battery', '#16a34a')} strokeWidth={selected === 'battery' ? '2' : '1.2'} />
              <rect x="664" y="44" width="40" height="40" rx="10" fill="var(--c-success-bg)" />
              <g transform="translate(672, 51)">
                <rect x="7" y="1" width="10" height="3" rx="1" fill="#16a34a" />
                <rect x="4" y="4" width="16" height="20" rx="3" fill="none" stroke="#16a34a" strokeWidth="1.7" />
                <rect x="6.5" y={6.5 + (1 - Math.min(1, battery.soc / 100)) * 15} width="11" height={Math.max(2, (battery.soc / 100) * 15)} rx="1.5" fill="#16a34a" />
              </g>
              <text x="716" y="54" fill="var(--text-muted)" fontSize="10.5" fontWeight="600">Baterai</text>
              <text x="716" y="75" fill="var(--c-success)" fontSize="16" fontWeight="700" fontFamily="JetBrains Mono, monospace">{battery.soc}% • {battery.powerW}W</text>
              <text x="716" y="92" fill="var(--text-muted)" fontSize="10" fontFamily="JetBrains Mono, monospace">{battery.voltageV.toFixed(2)}V • {battery.temperatureC.toFixed(1)}°C</text>
            </g>

            {/* NODE 5: Load 3P */}
            <g onClick={() => setSelected('load')} className="cursor-pointer">
              <rect x="650" y="143" width="190" height="84" rx="14" fill="var(--bg-surface)" stroke={nodeStroke('load', 'var(--c-primary)')} strokeWidth={selected === 'load' ? '2' : '1.2'} />
              <rect x="664" y="161" width="40" height="40" rx="10" fill="var(--c-primary-bg)" />
              <g transform="translate(672, 169)" stroke="var(--c-primary)" strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 10.5L12 3l9 7.5" /><path d="M5 9.5V20h14V9.5" /><path d="M10 20v-6h4v6" />
              </g>
              <text x="716" y="171" fill="var(--text-muted)" fontSize="10.5" fontWeight="600">Load 3P</text>
              <text x="716" y="192" fill="var(--text-primary)" fontSize="16" fontWeight="700" fontFamily="JetBrains Mono, monospace">{summary.consumptionPowerW} W</text>
              <text x="716" y="209" fill="var(--c-primary)" fontSize="9.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">L1:{phases[0]?.loadPowerW} L2:{phases[1]?.loadPowerW} L3:{phases[2]?.loadPowerW}W</text>
            </g>

            {/* NODE 6: Logger */}
            <g onClick={() => setSelected('cloud')} className="cursor-pointer">
              <rect x="650" y="260" width="190" height="84" rx="14" fill="var(--bg-surface)" stroke={nodeStroke('cloud', '#6366f1')} strokeWidth={selected === 'cloud' ? '2' : '1.2'} />
              <rect x="664" y="278" width="40" height="40" rx="10" fill="var(--c-secondary-bg)" />
              <g transform="translate(672, 286)" stroke="#6366f1" strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17.5 19H9a5 5 0 0 1-.5-9.97A6 6 0 0 1 20 11a4 4 0 0 1-2.5 8Z" />
              </g>
              <text x="716" y="288" fill="var(--text-muted)" fontSize="10.5" fontWeight="600">Logger</text>
              <text x="716" y="309" fill="var(--text-primary)" fontSize="13.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">{loggerDevice?.deviceSn || 'Online'}</text>
              <text x="716" y="326" fill="var(--c-secondary)" fontSize="10" fontWeight="600" fontFamily="JetBrains Mono, monospace">{data.rawCount} params</text>
            </g>
          </svg>
        </div>
      </div>

      {/* Selected Node Inspector Strip */}
      <div className="scada-inset px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        {selected === 'battery' && (
          <>
            <span className="font-bold" style={{ color: 'var(--c-success)' }}>
              Baterai ({battDischarging ? 'Discharging → Inverter' : battActive ? 'Charging' : 'Standby'})
            </span>
            <div className="flex flex-wrap gap-x-4 gap-y-1 font-data" style={{ color: 'var(--text-secondary)' }}>
              <span>SOC: <strong>{battery.soc}%</strong></span>
              <span>V: <strong>{battery.voltageV.toFixed(2)}V</strong></span>
              <span>I: <strong>{battery.currentA.toFixed(2)}A</strong></span>
              <span>T: <strong>{battery.temperatureC.toFixed(1)}°C</strong></span>
            </div>
          </>
        )}
        {selected === 'pv' && (
          <>
            <span className="font-bold" style={{ color: 'var(--c-warning-text)' }}>Solar PV</span>
            <div className="flex flex-wrap gap-x-4 gap-y-1 font-data" style={{ color: 'var(--text-secondary)' }}>
              {pvStrings.map((s) => (
                <span key={s.index}>PV{s.index}: <strong>{s.voltageV.toFixed(1)}V</strong> ({s.powerW}W)</span>
              ))}
            </div>
          </>
        )}
        {selected === 'load' && (
          <>
            <span className="font-bold" style={{ color: 'var(--c-primary)' }}>Load 3P</span>
            <div className="flex flex-wrap gap-x-4 gap-y-1 font-data" style={{ color: 'var(--text-secondary)' }}>
              {phases.map((p) => (
                <span key={p.phase}>{p.phase.slice(0, 2)}: <strong>{p.loadPowerW}W</strong> ({p.loadVoltageV.toFixed(1)}V)</span>
              ))}
            </div>
          </>
        )}
        {selected === 'inverter' && (
          <>
            <span className="font-bold" style={{ color: 'var(--c-primary)' }}>Deye 20K</span>
            <div className="flex flex-wrap gap-x-4 gap-y-1 font-data" style={{ color: 'var(--text-secondary)' }}>
              <span>SN: <strong>{data.inverterSn}</strong></span>
              <span>MAIN: <strong>{system.firmwareMain}</strong></span>
              <span>AC: <strong>{system.acTemperatureC.toFixed(1)}°C</strong></span>
            </div>
          </>
        )}
        {selected === 'grid' && (
          <>
            <span className="font-bold" style={{ color: gridConnected ? 'var(--c-primary)' : 'var(--c-error)' }}>PLN Grid</span>
            <div className="flex flex-wrap gap-x-4 gap-y-1 font-data" style={{ color: 'var(--text-secondary)' }}>
              <span>Relay: <strong>{system.gridRelayStatus}</strong></span>
              {phases.map((p) => (
                <span key={p.phase}>{p.phase.slice(0, 2)}: <strong>{p.gridVoltageV.toFixed(1)}V</strong></span>
              ))}
            </div>
          </>
        )}
        {selected === 'gen' && (
          <>
            <span className="font-bold" style={{ color: 'var(--text-secondary)' }}>Genset</span>
            <div className="flex flex-wrap gap-x-4 gap-y-1 font-data" style={{ color: 'var(--text-secondary)' }}>
              <span>Daya: <strong>{summary.generatorPowerW}W</strong></span>
              <span>Status: <strong>{genActive ? 'Running' : 'Standby'}</strong></span>
            </div>
          </>
        )}
        {selected === 'cloud' && (
          <>
            <span className="font-bold" style={{ color: 'var(--c-secondary)' }}>Logger</span>
            <div className="flex flex-wrap gap-x-4 gap-y-1 font-data" style={{ color: 'var(--text-secondary)' }}>
              <span>SN: <strong>{loggerDevice?.deviceSn || '-'}</strong></span>
              <span>Params: <strong>{data.rawCount}</strong></span>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
