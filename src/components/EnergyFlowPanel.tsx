import React, { useEffect, useRef, useState } from 'react';
import { Sun, Radio, Fuel, Zap, BatteryCharging, Home, Cloud } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { OverviewResponse } from '../types';

type NodeId = 'pv' | 'grid' | 'gen' | 'inverter' | 'battery' | 'load' | 'cloud';

interface EnergyFlowPanelProps {
  data: OverviewResponse;
}

export const EnergyFlowPanel: React.FC<EnergyFlowPanelProps> = ({ data }) => {
  const [selected, setSelected] = useState<NodeId>('battery');
  const [inView, setInView] = useState(true);
  const canvasRef = useRef<HTMLDivElement>(null);
  const { summary, battery, system, pvStrings, phases, devices } = data;

  useEffect(() => {
    const el = canvasRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.05 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const pvActive = summary.generationPowerW > 5;
  const gridConnected =
    system.gridRelayStatus.toLowerCase() !== 'break' || Math.abs(summary.gridPowerW) > 5;
  const gridActive = Math.abs(summary.gridPowerW) > 5;
  const genActive = summary.generatorPowerW > 5;
  const loadActive = summary.consumptionPowerW > 5;
  const battPower = summary.batteryPowerW;
  const battActive = Math.abs(battPower) > 5;
  const battDischarging = battPower < -5;
  const loggerDevice = devices.find((d) => d.deviceType === 'COLLECTOR');

  const nodeStroke = (id: NodeId, accent: string) =>
    selected === id ? accent : 'var(--border)';

  const mobileCardClass = (id: NodeId) =>
    cn(
      'rounded-lg border bg-card p-2.5 text-left cursor-pointer transition-colors',
      selected === id ? 'ring-2 ring-ring border-primary' : 'hover:bg-accent/50'
    );

  return (
    <div className="space-y-3">
      <div
        ref={canvasRef}
        className={cn(
          'rounded-lg border bg-muted/30 overflow-hidden',
          !inView && 'flows-paused'
        )}
      >
        {/* Legend */}
        <div className="px-4 py-2.5 border-b bg-card flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium">Aliran Daya Real-Time</span>
          <div className="flex flex-wrap items-center gap-3 text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-amber-500" /> PV
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-emerald-500" /> Baterai
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-sky-500" /> Load 3P
            </span>
          </div>
        </div>

        {/* Mobile Vertical Topology */}
        <div className="md:hidden p-3.5 space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <button type="button" onClick={() => setSelected('pv')} className={mobileCardClass('pv')}>
              <div className="flex items-center justify-between">
                <Sun className="size-4 text-amber-500" />
                <span className="text-[10px] text-muted-foreground">PV</span>
              </div>
              <div className="mt-1.5 text-sm font-semibold font-data">{summary.generationPowerW}W</div>
              <div className="text-[10px] font-data text-muted-foreground truncate">
                {summary.dailyProductionKwh.toFixed(1)} kWh
              </div>
            </button>

            <button type="button" onClick={() => setSelected('grid')} className={mobileCardClass('grid')}>
              <div className="flex items-center justify-between">
                <Radio className={cn('size-4', gridConnected ? 'text-sky-500' : 'text-destructive')} />
                <span className="text-[10px] text-muted-foreground">PLN</span>
              </div>
              <div className="mt-1.5 text-sm font-semibold font-data">{summary.gridPowerW}W</div>
              <div className="text-[10px] font-data text-muted-foreground truncate">
                {system.gridRelayStatus}
              </div>
            </button>

            <button type="button" onClick={() => setSelected('gen')} className={mobileCardClass('gen')}>
              <div className="flex items-center justify-between">
                <Fuel className="size-4 text-muted-foreground" />
                <span className="text-[10px] text-muted-foreground">Genset</span>
              </div>
              <div className="mt-1.5 text-sm font-semibold font-data">{summary.generatorPowerW}W</div>
              <div className="text-[10px] font-data text-muted-foreground truncate">
                {genActive ? 'ON' : 'Standby'}
              </div>
            </button>
          </div>

          <div className="flex items-center justify-center" style={{ contain: 'layout paint' }}>
            <svg viewBox="0 0 240 28" className="w-full max-w-[260px] h-7">
              {/* PV -> Inverter (left port) */}
              <path
                d="M 40 0 L 40 10 Q 40 14 44 14 L 100 14 Q 104 14 104 18 L 104 28"
                fill="none"
                stroke={pvActive ? '#f59e0b' : 'var(--border)'}
                strokeWidth={pvActive ? '2.2' : '1.5'}
                className={pvActive ? 'flow-forward' : ''}
              />
              {/* PLN -> Inverter (center port) */}
              <path
                d="M 120 0 L 120 28"
                fill="none"
                stroke={gridActive ? '#0ea5e9' : 'var(--border)'}
                strokeWidth={gridActive ? '2.2' : '1.5'}
                strokeDasharray={!gridConnected ? '4 4' : undefined}
                className={gridActive ? 'flow-forward' : ''}
              />
              {/* Genset -> Inverter (right port) */}
              <path
                d="M 200 0 L 200 10 Q 200 14 196 14 L 140 14 Q 136 14 136 18 L 136 28"
                fill="none"
                stroke={genActive ? '#f59e0b' : 'var(--border)'}
                strokeWidth={genActive ? '2.2' : '1.5'}
                strokeDasharray={!genActive ? '4 4' : undefined}
                className={genActive ? 'flow-forward' : ''}
              />
            </svg>
          </div>

          <button
            type="button"
            onClick={() => setSelected('inverter')}
            className={cn(
              'w-full rounded-lg border bg-card text-foreground p-3.5 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors',
              selected === 'inverter' ? 'ring-2 ring-ring border-primary' : 'hover:bg-accent/50'
            )}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="size-9 rounded-md bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Zap className="size-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold truncate">Deye 20K</div>
                <div className="text-[11px] font-data text-emerald-600 dark:text-emerald-400">
                  3-Phase Hybrid • {system.frequencyHz.toFixed(1)}Hz
                </div>
              </div>
            </div>
            <div className="text-right font-data text-xs shrink-0">
              <div className="font-semibold">{system.acTemperatureC.toFixed(1)}°C</div>
              <div className="text-[10px] text-muted-foreground">AC Temp</div>
            </div>
          </button>

          <div className="flex items-center justify-center" style={{ contain: 'layout paint' }}>
            <svg viewBox="0 0 240 28" className="w-full max-w-[260px] h-7">
              {/* Inverter <-> Battery (left port) */}
              <path
                d="M 104 0 L 104 10 Q 104 14 100 14 L 44 14 Q 40 14 40 18 L 40 28"
                fill="none"
                stroke={battActive ? '#10b981' : 'var(--border)'}
                strokeWidth={battActive ? '2.2' : '1.5'}
                className={battActive ? (battDischarging ? 'flow-reverse' : 'flow-forward') : ''}
              />
              {/* Inverter -> Load 3P (center port) */}
              <path
                d="M 120 0 L 120 28"
                fill="none"
                stroke={loadActive ? '#0ea5e9' : 'var(--border)'}
                strokeWidth={loadActive ? '2.2' : '1.5'}
                className={loadActive ? 'flow-forward' : ''}
              />
              {/* Inverter -> Logger (right port) */}
              <path
                d="M 136 0 L 136 10 Q 136 14 140 14 L 196 14 Q 200 14 200 18 L 200 28"
                fill="none"
                stroke="#6366f1"
                strokeWidth="1.6"
                strokeOpacity="0.7"
                className="flow-forward"
              />
            </svg>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button type="button" onClick={() => setSelected('battery')} className={mobileCardClass('battery')}>
              <div className="flex items-center justify-between">
                <BatteryCharging className="size-4 text-emerald-500" />
                <span className="text-[10px] text-muted-foreground">Baterai</span>
              </div>
              <div className="mt-1.5 text-sm font-semibold font-data text-emerald-600 dark:text-emerald-400">
                {battery.soc}%
              </div>
              <div className="text-[10px] font-data text-muted-foreground truncate">
                {battery.powerW}W • {battery.voltageV.toFixed(1)}V
              </div>
            </button>

            <button type="button" onClick={() => setSelected('load')} className={mobileCardClass('load')}>
              <div className="flex items-center justify-between">
                <Home className="size-4 text-sky-500" />
                <span className="text-[10px] text-muted-foreground">Load 3P</span>
              </div>
              <div className="mt-1.5 text-sm font-semibold font-data">{summary.consumptionPowerW}W</div>
              <div className="text-[10px] font-data text-muted-foreground truncate">
                {summary.dailyConsumptionKwh.toFixed(1)} kWh
              </div>
            </button>

            <button type="button" onClick={() => setSelected('cloud')} className={mobileCardClass('cloud')}>
              <div className="flex items-center justify-between">
                <Cloud className="size-4 text-indigo-500" />
                <span className="text-[10px] text-muted-foreground">Logger</span>
              </div>
              <div className="mt-1.5 text-xs font-semibold font-data truncate">Online</div>
              <div className="text-[10px] font-data text-muted-foreground truncate">
                {data.rawCount} params
              </div>
            </button>
          </div>
        </div>

        {/* Desktop Horizontal Topology */}
        <div className="hidden md:block p-4">
          <svg
            viewBox="0 0 860 365"
            className="w-full h-auto select-none"
            role="img"
            aria-label="Diagram aliran daya real-time Miangas PLTS System"
          >
            <path
              d="M 210 68 L 285 68 Q 295 68 295 78 L 295 150 Q 295 160 305 160 L 345 160"
              fill="none"
              stroke={pvActive ? '#f59e0b' : 'var(--border)'}
              strokeWidth={pvActive ? '2.4' : '1.5'}
              className={pvActive ? 'flow-forward' : ''}
            />
            <path
              d="M 210 185 L 345 185"
              fill="none"
              stroke={gridActive ? '#0ea5e9' : 'var(--border)'}
              strokeWidth={gridActive ? '2.4' : '1.5'}
              strokeDasharray={!gridConnected ? '4 4' : undefined}
              className={gridActive ? 'flow-forward' : ''}
            />
            <path
              d="M 210 302 L 285 302 Q 295 302 295 292 L 295 220 Q 295 210 305 210 L 345 210"
              fill="none"
              stroke={genActive ? '#f59e0b' : 'var(--border)'}
              strokeWidth={genActive ? '2.4' : '1.5'}
              strokeDasharray={!genActive ? '4 4' : undefined}
              className={genActive ? 'flow-forward' : ''}
            />
            <path
              d="M 515 160 L 555 160 Q 565 160 565 150 L 565 78 Q 565 68 575 68 L 650 68"
              fill="none"
              stroke={battActive ? '#10b981' : 'var(--border)'}
              strokeWidth={battActive ? '2.6' : '1.5'}
              className={battActive ? (battDischarging ? 'flow-reverse' : 'flow-forward') : ''}
            />
            <path
              d="M 515 185 L 650 185"
              fill="none"
              stroke={loadActive ? '#0ea5e9' : 'var(--border)'}
              strokeWidth={loadActive ? '2.6' : '1.5'}
              className={loadActive ? 'flow-forward' : ''}
            />
            <path
              d="M 515 210 L 555 210 Q 565 210 565 220 L 565 292 Q 565 302 575 302 L 650 302"
              fill="none"
              stroke="#6366f1"
              strokeWidth="1.5"
              strokeOpacity="0.6"
              className="flow-forward"
            />

            {battActive && (
              <g transform="translate(565, 108)">
                <rect x="-42" y="-11" width="84" height="22" rx="11" fill="var(--card)" stroke="#10b981" strokeWidth="1.2" />
                <text x="0" y="3.5" textAnchor="middle" fill="#10b981" fontSize="10" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                  {battDischarging ? `← ${Math.abs(battPower)}W` : `${Math.abs(battPower)}W →`}
                </text>
              </g>
            )}
            {loadActive && (
              <g transform="translate(582, 185)">
                <rect x="-32" y="-11" width="64" height="22" rx="11" fill="var(--card)" stroke="#0ea5e9" strokeWidth="1.2" />
                <text x="0" y="3.5" textAnchor="middle" fill="#0ea5e9" fontSize="10" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                  {summary.consumptionPowerW}W →
                </text>
              </g>
            )}

            {/* Solar PV */}
            <g onClick={() => setSelected('pv')} className="cursor-pointer">
              <rect x="20" y="26" width="190" height="84" rx="10" fill="var(--card)" stroke={nodeStroke('pv', '#f59e0b')} strokeWidth={selected === 'pv' ? '2' : '1'} />
              <rect x="34" y="46" width="38" height="38" rx="8" fill="rgba(245,158,11,0.12)" />
              <g transform="translate(41, 53)" stroke="#f59e0b" strokeWidth="1.6" fill="none">
                <circle cx="12" cy="6" r="3" />
                <polygon points="3,22 7,12 17,12 21,22" />
                <line x1="12" y1="12" x2="12" y2="22" />
                <line x1="5" y1="17" x2="19" y2="17" />
              </g>
              <text x="84" y="54" fill="var(--muted-foreground)" fontSize="10.5" fontWeight="500">Solar PV</text>
              <text x="84" y="75" fill="var(--foreground)" fontSize="16" fontWeight="700" fontFamily="JetBrains Mono, monospace">{summary.generationPowerW} W</text>
              <text x="84" y="92" fill="#d97706" fontSize="10" fontWeight="600" fontFamily="JetBrains Mono, monospace">{summary.dailyProductionKwh.toFixed(2)} kWh</text>
            </g>

            {/* PLN Grid */}
            <g onClick={() => setSelected('grid')} className="cursor-pointer">
              <rect x="20" y="143" width="190" height="84" rx="10" fill="var(--card)" stroke={nodeStroke('grid', gridConnected ? '#0ea5e9' : '#ef4444')} strokeWidth={selected === 'grid' ? '2' : '1'} />
              <rect x="34" y="163" width="38" height="38" rx="8" fill={gridConnected ? 'rgba(14,165,233,0.12)' : 'rgba(239,68,68,0.12)'} />
              <g transform="translate(41, 170)" stroke={gridConnected ? '#0ea5e9' : '#ef4444'} strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2v20" /><path d="M5 7h14" /><path d="M7 13h10" /><path d="M8 22l4-15 4 15" />
              </g>
              <text x="84" y="171" fill="var(--muted-foreground)" fontSize="10.5" fontWeight="500">PLN Grid</text>
              <text x="84" y="192" fill="var(--foreground)" fontSize="16" fontWeight="700" fontFamily="JetBrains Mono, monospace">{summary.gridPowerW} W</text>
              <text x="84" y="209" fill={gridConnected ? '#0ea5e9' : '#ef4444'} fontSize="10" fontWeight="600" fontFamily="JetBrains Mono, monospace">{system.gridRelayStatus}</text>
            </g>

            {/* Genset */}
            <g onClick={() => setSelected('gen')} className="cursor-pointer">
              <rect x="20" y="260" width="190" height="84" rx="10" fill="var(--card)" stroke={nodeStroke('gen', '#64748b')} strokeWidth={selected === 'gen' ? '2' : '1'} />
              <rect x="34" y="280" width="38" height="38" rx="8" fill="var(--muted)" />
              <g transform="translate(41, 287)" stroke="var(--muted-foreground)" strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="6" width="14" height="14" rx="2" /><path d="M17 10h2a2 2 0 0 1 2 2v5a1 1 0 0 1-1 1h-3" /><path d="M7 11h6" /><path d="M7 15h4" />
              </g>
              <text x="84" y="288" fill="var(--muted-foreground)" fontSize="10.5" fontWeight="500">Genset</text>
              <text x="84" y="309" fill="var(--foreground)" fontSize="16" fontWeight="700" fontFamily="JetBrains Mono, monospace">{summary.generatorPowerW} W</text>
              <text x="84" y="326" fill="var(--muted-foreground)" fontSize="10" fontWeight="600" fontFamily="JetBrains Mono, monospace">{genActive ? 'RUNNING' : 'STANDBY'}</text>
            </g>

            {/* Inverter Core */}
            <g onClick={() => setSelected('inverter')} className="cursor-pointer">
              <rect x="345" y="112" width="170" height="146" rx="12" fill="var(--card)" stroke={nodeStroke('inverter', '#10b981')} strokeWidth={selected === 'inverter' ? '2' : '1.2'} />
              <rect x="408" y="128" width="44" height="44" rx="10" fill="rgba(16,185,129,0.12)" />
              <path d="M 432 138 L 422 152 L 430 152 L 428 162 L 438 148 L 430 148 Z" fill="#10b981" />
              <text x="430" y="192" textAnchor="middle" fill="var(--foreground)" fontSize="13.5" fontWeight="700">Deye 20K</text>
              <text x="430" y="209" textAnchor="middle" fill="#10b981" fontSize="10" fontWeight="600" fontFamily="JetBrains Mono, monospace">3-PHASE HYBRID</text>
              <line x1="365" y1="222" x2="495" y2="222" stroke="var(--border)" />
              <text x="430" y="241" textAnchor="middle" fill="var(--muted-foreground)" fontSize="10" fontFamily="JetBrains Mono, monospace">{system.frequencyHz.toFixed(1)}Hz • {system.acTemperatureC.toFixed(1)}°C</text>
            </g>

            {/* Battery */}
            <g onClick={() => setSelected('battery')} className="cursor-pointer">
              <rect x="650" y="26" width="190" height="84" rx="10" fill="var(--card)" stroke={nodeStroke('battery', '#10b981')} strokeWidth={selected === 'battery' ? '2' : '1'} />
              <rect x="664" y="46" width="38" height="38" rx="8" fill="rgba(16,185,129,0.12)" />
              <g transform="translate(671, 52)">
                <rect x="7" y="1" width="10" height="3" rx="1" fill="#10b981" />
                <rect x="4" y="4" width="16" height="20" rx="3" fill="none" stroke="#10b981" strokeWidth="1.7" />
                <rect x="6.5" y={6.5 + (1 - Math.min(1, battery.soc / 100)) * 15} width="11" height={Math.max(2, (battery.soc / 100) * 15)} rx="1.5" fill="#10b981" />
              </g>
              <text x="714" y="54" fill="var(--muted-foreground)" fontSize="10.5" fontWeight="500">Baterai</text>
              <text x="714" y="75" fill="#10b981" fontSize="16" fontWeight="700" fontFamily="JetBrains Mono, monospace">{battery.soc}% • {battery.powerW}W</text>
              <text x="714" y="92" fill="var(--muted-foreground)" fontSize="10" fontFamily="JetBrains Mono, monospace">{battery.voltageV.toFixed(2)}V • {battery.temperatureC.toFixed(1)}°C</text>
            </g>

            {/* Load 3P */}
            <g onClick={() => setSelected('load')} className="cursor-pointer">
              <rect x="650" y="143" width="190" height="84" rx="10" fill="var(--card)" stroke={nodeStroke('load', '#0ea5e9')} strokeWidth={selected === 'load' ? '2' : '1'} />
              <rect x="664" y="163" width="38" height="38" rx="8" fill="rgba(14,165,233,0.12)" />
              <g transform="translate(671, 170)" stroke="#0ea5e9" strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 10.5L12 3l9 7.5" /><path d="M5 9.5V20h14V9.5" /><path d="M10 20v-6h4v6" />
              </g>
              <text x="714" y="171" fill="var(--muted-foreground)" fontSize="10.5" fontWeight="500">Load 3P</text>
              <text x="714" y="192" fill="var(--foreground)" fontSize="16" fontWeight="700" fontFamily="JetBrains Mono, monospace">{summary.consumptionPowerW} W</text>
              <text x="714" y="209" fill="#0ea5e9" fontSize="9.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">L1:{phases[0]?.loadPowerW} L2:{phases[1]?.loadPowerW} L3:{phases[2]?.loadPowerW}W</text>
            </g>

            {/* Logger */}
            <g onClick={() => setSelected('cloud')} className="cursor-pointer">
              <rect x="650" y="260" width="190" height="84" rx="10" fill="var(--card)" stroke={nodeStroke('cloud', '#6366f1')} strokeWidth={selected === 'cloud' ? '2' : '1'} />
              <rect x="664" y="280" width="38" height="38" rx="8" fill="rgba(99,102,241,0.12)" />
              <g transform="translate(671, 287)" stroke="#6366f1" strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17.5 19H9a5 5 0 0 1-.5-9.97A6 6 0 0 1 20 11a4 4 0 0 1-2.5 8Z" />
              </g>
              <text x="714" y="288" fill="var(--muted-foreground)" fontSize="10.5" fontWeight="500">Logger</text>
              <text x="714" y="309" fill="var(--foreground)" fontSize="13.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">{loggerDevice?.deviceSn || 'Online'}</text>
              <text x="714" y="326" fill="#6366f1" fontSize="10" fontWeight="600" fontFamily="JetBrains Mono, monospace">{data.rawCount} params</text>
            </g>
          </svg>
        </div>
      </div>

      {/* Inspector Strip */}
      <div className="rounded-lg border bg-muted/40 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        {selected === 'battery' && (
          <>
            <Badge variant="success">
              Baterai ({battDischarging ? 'Discharging → Inverter' : battActive ? 'Charging' : 'Standby'})
            </Badge>
            <div className="flex flex-wrap gap-x-4 gap-y-1 font-data text-muted-foreground">
              <span>SOC: <strong className="text-foreground">{battery.soc}%</strong></span>
              <span>V: <strong className="text-foreground">{battery.voltageV.toFixed(2)}V</strong></span>
              <span>I: <strong className="text-foreground">{battery.currentA.toFixed(2)}A</strong></span>
              <span>T: <strong className="text-foreground">{battery.temperatureC.toFixed(1)}°C</strong></span>
            </div>
          </>
        )}
        {selected === 'pv' && (
          <>
            <Badge variant="warning">Solar PV</Badge>
            <div className="flex flex-wrap gap-x-4 gap-y-1 font-data text-muted-foreground">
              {pvStrings.map((s) => (
                <span key={s.index}>
                  PV{s.index}: <strong className="text-foreground">{s.voltageV.toFixed(1)}V</strong> ({s.powerW}W)
                </span>
              ))}
            </div>
          </>
        )}
        {selected === 'load' && (
          <>
            <Badge variant="info">Load 3P</Badge>
            <div className="flex flex-wrap gap-x-4 gap-y-1 font-data text-muted-foreground">
              {phases.map((p) => (
                <span key={p.phase}>
                  {p.phase.slice(0, 2)}: <strong className="text-foreground">{p.loadPowerW}W</strong> ({p.loadVoltageV.toFixed(1)}V)
                </span>
              ))}
            </div>
          </>
        )}
        {selected === 'inverter' && (
          <>
            <Badge variant="default">Deye 20K</Badge>
            <div className="flex flex-wrap gap-x-4 gap-y-1 font-data text-muted-foreground">
              <span>SN: <strong className="text-foreground">{data.inverterSn}</strong></span>
              <span>MAIN: <strong className="text-foreground">{system.firmwareMain}</strong></span>
              <span>AC: <strong className="text-foreground">{system.acTemperatureC.toFixed(1)}°C</strong></span>
            </div>
          </>
        )}
        {selected === 'grid' && (
          <>
            <Badge variant={gridConnected ? 'info' : 'destructive'}>PLN Grid</Badge>
            <div className="flex flex-wrap gap-x-4 gap-y-1 font-data text-muted-foreground">
              <span>Relay: <strong className="text-foreground">{system.gridRelayStatus}</strong></span>
              {phases.map((p) => (
                <span key={p.phase}>
                  {p.phase.slice(0, 2)}: <strong className="text-foreground">{p.gridVoltageV.toFixed(1)}V</strong>
                </span>
              ))}
            </div>
          </>
        )}
        {selected === 'gen' && (
          <>
            <Badge variant="secondary">Genset</Badge>
            <div className="flex flex-wrap gap-x-4 gap-y-1 font-data text-muted-foreground">
              <span>Daya: <strong className="text-foreground">{summary.generatorPowerW}W</strong></span>
              <span>Status: <strong className="text-foreground">{genActive ? 'Running' : 'Standby'}</strong></span>
            </div>
          </>
        )}
        {selected === 'cloud' && (
          <>
            <Badge variant="secondary">Logger</Badge>
            <div className="flex flex-wrap gap-x-4 gap-y-1 font-data text-muted-foreground">
              <span>SN: <strong className="text-foreground">{loggerDevice?.deviceSn || '-'}</strong></span>
              <span>Params: <strong className="text-foreground">{data.rawCount}</strong></span>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
