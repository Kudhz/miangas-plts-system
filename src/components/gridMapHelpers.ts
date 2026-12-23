import React from 'react';
import {
  Zap,
  Gauge,
  GitBranch,
  Server,
  Fuel,
  Cpu,
  Shield,
  Building2,
  Sun,
  BatteryCharging,
  Plug,
  Activity,
  Wind,
  Fan,
  Radio,
  Thermometer,
  Waves,
  SlidersHorizontal,
  Box,
} from 'lucide-react';
import type { GridAnchor, GridMapPayload, GridNode, GridNodeIcon, GridNodeKind, GridTone } from '../types';

export const GRID_TONE_STYLES: Record<
  GridTone,
  {
    label: string;
    stroke: string;
    accent: string;
    bg: string;
    border: string;
    text: string;
  }
> = {
  blue: {
    label: 'Biru (PLTS / Primary)',
    stroke: 'var(--c-primary)',
    accent: 'var(--c-primary)',
    bg: 'var(--c-primary-bg)',
    border: 'var(--c-primary)',
    text: 'var(--c-primary)',
  },
  emerald: {
    label: 'Hijau (MDP / Aktif)',
    stroke: 'var(--c-success)',
    accent: 'var(--c-success)',
    bg: 'var(--c-success-bg)',
    border: 'var(--c-success)',
    text: 'var(--c-success)',
  },
  amber: {
    label: 'Amber (PLN / Genset)',
    stroke: 'var(--c-warning)',
    accent: 'var(--c-warning)',
    bg: 'var(--c-warning-bg)',
    border: 'var(--c-warning)',
    text: 'var(--c-warning-text)',
  },
  red: {
    label: 'Merah (Utility / Alert)',
    stroke: 'var(--c-error)',
    accent: 'var(--c-error)',
    bg: 'var(--c-error-bg)',
    border: 'var(--c-error)',
    text: 'var(--c-error)',
  },
  purple: {
    label: 'Ungu (COS / Switch)',
    stroke: 'var(--c-secondary)',
    accent: 'var(--c-secondary)',
    bg: 'var(--c-secondary-bg)',
    border: 'var(--c-secondary)',
    text: 'var(--c-secondary)',
  },
  slate: {
    label: 'Netral (Zona / Umum)',
    stroke: 'var(--border-strong)',
    accent: 'var(--text-muted)',
    bg: 'var(--bg-subtle)',
    border: 'var(--border-strong)',
    text: 'var(--text-secondary)',
  },
};

export const GRID_ICON_MAP: Record<GridNodeIcon, React.ComponentType<{ className?: string }>> = {
  zap: Zap,
  gauge: Gauge,
  'git-branch': GitBranch,
  server: Server,
  fuel: Fuel,
  cpu: Cpu,
  shield: Shield,
  building: Building2,
  sun: Sun,
  battery: BatteryCharging,
  plug: Plug,
  activity: Activity,
  wind: Wind,
  fan: Fan,
  radio: Radio,
  thermometer: Thermometer,
  waves: Waves,
  sliders: SlidersHorizontal,
  box: Box,
};

export const GRID_ICON_OPTIONS: Array<{ value: GridNodeIcon; label: string }> = [
  { value: 'sun', label: 'Panel Surya (Sun)' },
  { value: 'wind', label: 'Turbin Angin (Wind)' },
  { value: 'fan', label: 'Rotor / Turbin (Fan)' },
  { value: 'battery', label: 'Baterai / ESS (Battery)' },
  { value: 'cpu', label: 'Inverter (CPU)' },
  { value: 'fuel', label: 'Genset (Fuel)' },
  { value: 'gauge', label: 'Meteran / kWh (Gauge)' },
  { value: 'radio', label: 'Grid PLN / Tower (Radio)' },
  { value: 'git-branch', label: 'Switch / COS (Branch)' },
  { value: 'server', label: 'Panel / MDP (Server)' },
  { value: 'shield', label: 'Breaker / MCCB (Shield)' },
  { value: 'building', label: 'Gedung / Beban (Building)' },
  { value: 'zap', label: 'Listrik / Trafo (Zap)' },
  { value: 'plug', label: 'Koneksi / Outlet (Plug)' },
  { value: 'activity', label: 'Sensor / Monitor (Activity)' },
  { value: 'thermometer', label: 'Sensor Suhu (Thermometer)' },
  { value: 'waves', label: 'Hidro / AC Bus (Waves)' },
  { value: 'sliders', label: 'Controller / ATS (Sliders)' },
  { value: 'box', label: 'Combiner / Junction (Box)' },
];

export const NODE_KIND_PRESETS: Record<
  GridNodeKind,
  {
    label: string;
    title: string;
    subtitle: string;
    icon: GridNodeIcon;
    tone: GridTone;
    width: number;
    height: number;
    statusLabel?: string;
    specs?: string[];
    switchPositions?: Array<{ key: string; label: string; active?: boolean; badge?: string }>;
    loadItems?: string[];
    telemetryBind?: GridNode['telemetryBind'];
  }
> = {
  solar: {
    label: 'Panel Surya (Solar PV)',
    title: 'PANEL SURYA PV',
    subtitle: 'Array 20 kWp · Dual MPPT',
    icon: 'sun',
    tone: 'amber',
    width: 204,
    height: 124,
    statusLabel: 'Solar Array',
    specs: ['String PV1 & PV2 DC', 'DC Isolator + SPD'],
    telemetryBind: 'pv',
  },
  wind: {
    label: 'Turbin Angin (Wind)',
    title: 'TURBIN ANGIN',
    subtitle: 'Wind Generator · 3-Phase',
    icon: 'wind',
    tone: 'blue',
    width: 204,
    height: 124,
    statusLabel: 'Wind Hybrid',
    specs: ['Cut-in 3 m/s · Rectifier', 'Dump Load Controller'],
    telemetryBind: 'none',
  },
  battery: {
    label: 'Bank Baterai / ESS',
    title: 'BATTERY BANK',
    subtitle: 'Lithium LiFePO4 · 200Ah',
    icon: 'battery',
    tone: 'emerald',
    width: 204,
    height: 124,
    statusLabel: 'BMS Online',
    specs: ['51.2V Nominal · CAN BMS', 'Proteksi DC Breaker'],
    telemetryBind: 'battery',
  },
  inverter: {
    label: 'Inverter / Core Hybrid',
    title: 'INVERTER HYBRID',
    subtitle: 'DEYE SUN-20K · 3-PHASE',
    icon: 'cpu',
    tone: 'blue',
    width: 222,
    height: 142,
    specs: ['PV + Baterai + Grid', 'UPS Output · CT Internal'],
    telemetryBind: 'inverter',
  },
  grid: {
    label: 'PLN / Utility Grid / Trafo',
    title: 'METERAN PLN',
    subtitle: '3 Fasa · Utility Grid',
    icon: 'radio',
    tone: 'red',
    width: 190,
    height: 114,
    statusLabel: 'Utility Grid',
    telemetryBind: 'grid',
  },
  genset: {
    label: 'Genset / Generator',
    title: 'GENSET CADANGAN',
    subtitle: 'Diesel 3-Fasa · Standby',
    icon: 'fuel',
    tone: 'amber',
    width: 204,
    height: 114,
    statusLabel: 'STANDBY',
    telemetryBind: 'genset',
  },
  switch: {
    label: 'Saklar Pemilih / COS / ATS',
    title: 'SAKLAR PEMILIH',
    subtitle: 'Inverter atau Genset',
    icon: 'git-branch',
    tone: 'purple',
    width: 164,
    height: 166,
    switchPositions: [
      { key: 'I', label: 'Inverter', active: true, badge: 'NORM' },
      { key: '0', label: 'Off' },
      { key: 'II', label: 'Genset' },
    ],
    telemetryBind: 'none',
  },
  breaker: {
    label: 'Breaker / MCCB / SPD',
    title: 'BREAKER',
    subtitle: '100A · proteksi',
    icon: 'shield',
    tone: 'blue',
    width: 78,
    height: 86,
    telemetryBind: 'none',
  },
  loads: {
    label: 'Daftar Beban (Load Group)',
    title: 'PANEL BEBAN',
    subtitle: 'Distribusi Zona Beban',
    icon: 'building',
    tone: 'emerald',
    width: 280,
    height: 136,
    loadItems: ['Gedung Utama', 'Penerangan', 'Pompa Air', 'Ruang Kontrol'],
    telemetryBind: 'load',
  },
  sensor: {
    label: 'Sensor / Meter / IoT',
    title: 'SMART METER / CT',
    subtitle: 'Modbus RS485 · Logger',
    icon: 'activity',
    tone: 'purple',
    width: 190,
    height: 110,
    statusLabel: 'Monitoring',
    specs: ['Pembacaan 3-Fasa Real-Time'],
    telemetryBind: 'none',
  },
  device: {
    label: 'Perangkat / Panel Umum',
    title: 'PANEL DISTRIBUSI',
    subtitle: 'Sub-panel / Combiner',
    icon: 'server',
    tone: 'emerald',
    width: 190,
    height: 108,
    statusLabel: 'Active',
    telemetryBind: 'none',
  },
};

export const GRID_TONE_OPTIONS: Array<{ value: GridTone; label: string }> = (
  Object.keys(GRID_TONE_STYLES) as GridTone[]
).map((key) => ({
  value: key,
  label: GRID_TONE_STYLES[key].label,
}));

export const GRID_CATEGORY_OPTIONS = [
  { value: 'Electrical', label: 'Electrical Main Grid' },
  { value: 'Solar & Battery', label: 'Solar & Battery DC' },
  { value: 'Distribution', label: 'Panel Distribusi' },
  { value: 'Network', label: 'Monitoring & Network' },
  { value: 'Custom', label: 'Custom Topology' },
];

export function getNodeAnchorPoint(node: GridNode, anchor: GridAnchor): { x: number; y: number } {
  switch (anchor) {
    case 'top':
      return { x: node.x + node.width / 2, y: node.y };
    case 'right':
      return { x: node.x + node.width, y: node.y + node.height / 2 };
    case 'bottom':
      return { x: node.x + node.width / 2, y: node.y + node.height };
    case 'left':
      return { x: node.x, y: node.y + node.height / 2 };
  }
}

export function buildEdgePathPoints(
  fromNode: GridNode,
  toNode: GridNode,
  fromAnchor: GridAnchor,
  toAnchor: GridAnchor,
  waypoints?: Array<{ x: number; y: number }>
): Array<{ x: number; y: number }> {
  const start = getNodeAnchorPoint(fromNode, fromAnchor);
  const end = getNodeAnchorPoint(toNode, toAnchor);

  if (waypoints && waypoints.length > 0) {
    return [start, ...waypoints, end];
  }

  // Orthogonal elbow routing when not aligned
  const dx = Math.abs(start.x - end.x);
  const dy = Math.abs(start.y - end.y);
  if (dx < 8 || dy < 8) {
    return [start, end];
  }

  if (fromAnchor === 'right' || fromAnchor === 'left') {
    const midX = Math.round((start.x + end.x) / 2);
    return [start, { x: midX, y: start.y }, { x: midX, y: end.y }, end];
  }
  const midY = Math.round((start.y + end.y) / 2);
  return [start, { x: start.x, y: midY }, { x: end.x, y: midY }, end];
}

export function pointsToSvgPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  if (points.length === 2) return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;

  const radius = 10;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const next = points[i + 1];

    const v1x = curr.x - prev.x;
    const v1y = curr.y - prev.y;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const len1 = Math.hypot(v1x, v1y);
    const len2 = Math.hypot(v2x, v2y);

    if (len1 < 1 || len2 < 1) {
      d += ` L ${curr.x} ${curr.y}`;
      continue;
    }

    const r = Math.min(radius, len1 / 2, len2 / 2);
    const p1x = curr.x - (v1x / len1) * r;
    const p1y = curr.y - (v1y / len1) * r;
    const p2x = curr.x + (v2x / len2) * r;
    const p2y = curr.y + (v2y / len2) * r;

    d += ` L ${p1x.toFixed(1)} ${p1y.toFixed(1)} Q ${curr.x} ${curr.y} ${p2x.toFixed(1)} ${p2y.toFixed(1)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x} ${last.y}`;
  return d;
}

export function getSwitchActiveKey(
  node: GridNode,
  overrides: Record<string, string>
): string | null {
  if (node.kind !== 'switch' || !node.switchPositions || node.switchPositions.length === 0) {
    return null;
  }
  if (overrides[node.id]) return overrides[node.id];
  const active = node.switchPositions.find((p) => p.active);
  return active ? active.key : node.switchPositions[0].key;
}

export function isSwitchPositionOff(key: string, label: string): boolean {
  const k = key.trim().toUpperCase();
  const l = label.trim().toUpperCase();
  return k === '0' || l === 'OFF' || l.includes('MATI');
}

export function computeDynamicEdgeFlow(
  edge: {
    id: string;
    from: string;
    to: string;
    animated: boolean;
    style: 'solid' | 'dashed';
  },
  nodes: GridNode[],
  overrides: Record<string, string>
): { animated: boolean; energized: boolean; style: 'solid' | 'dashed' } {
  // Specialized real electrical logic for Electrical Main Grid System (Saklar Pemilih Inverter/Off/Genset)
  const selectorNode = nodes.find((n) => n.id === 'node-selector');
  if (selectorNode) {
    const sel = getSwitchActiveKey(selectorNode, overrides) ?? 'I';
    const selOff = sel === '0';
    const onGenset = sel === 'II';
    const onInverter = !selOff && !onGenset;
    const mdpLive = !selOff;

    // Sumber utama selalu mengisi inverter (PLN + PLTS + baterai)
    if (
      edge.id === 'edge-pln-inv' ||
      edge.id === 'edge-plts-inv' ||
      edge.id === 'edge-inv-battery'
    ) {
      return { animated: true, energized: true, style: 'solid' };
    }
    // Output inverter menuju saklar pemilih aktif saat posisi Inverter
    if (
      edge.id === 'edge-inv-mcb' ||
      edge.id === 'edge-mcb-selector' ||
      (edge.to === 'node-selector' && edge.from !== 'node-genset')
    ) {
      return {
        animated: onInverter,
        energized: onInverter,
        style: onInverter ? 'solid' : 'dashed',
      };
    }
    // Genset aktif hanya saat saklar pemilih di posisi Genset
    if (
      edge.id === 'edge-genset-selector' ||
      (edge.from === 'node-genset' && edge.to === 'node-selector')
    ) {
      return {
        animated: onGenset,
        energized: onGenset,
        style: onGenset ? 'solid' : 'dashed',
      };
    }
    // MDP dan seluruh beban energized saat saklar tidak OFF
    if (edge.from === 'node-selector' || edge.from === 'node-mdp') {
      return {
        animated: mdpLive,
        energized: mdpLive,
        style: mdpLive ? 'solid' : 'dashed',
      };
    }
    return { animated: edge.animated, energized: true, style: edge.style };
  }

  const cos1Node = nodes.find((n) => n.id === 'node-cos1');
  const cos2Node = nodes.find((n) => n.id === 'node-cos2');

  // Legacy logic for older stored Electrical Main Grid maps (COS 1 + COS 2)
  if (cos1Node && cos2Node) {
    const c1 = getSwitchActiveKey(cos1Node, overrides) ?? 'II';
    const c2 = getSwitchActiveKey(cos2Node, overrides) ?? 'I';
    const c1Off = c1 === '0';
    const c2Off = c2 === '0';
    const mdpLive = (!c2Off && c2 === 'II') || (c2 === 'I' && !c1Off);

    switch (edge.id) {
      case 'edge-pln-cos1':
        return {
          animated: c1 === 'I',
          energized: c1 === 'I',
          style: c1 === 'I' ? 'solid' : 'dashed',
        };
      case 'edge-inv-brk':
      case 'edge-brk-mccb':
      case 'edge-mccb-cos1':
        return {
          animated: c1 === 'II',
          energized: c1 === 'II',
          style: c1 === 'II' ? 'solid' : 'dashed',
        };
      case 'edge-cos1-cos2':
        return {
          animated: !c1Off && c2 === 'I',
          energized: !c1Off && c2 === 'I',
          style: !c1Off && c2 === 'I' ? 'solid' : 'dashed',
        };
      case 'edge-genset-cos2':
        return {
          animated: c2 === 'II',
          energized: c2 === 'II',
          style: c2 === 'II' ? 'solid' : 'dashed',
        };
      case 'edge-cos2-mdp':
      case 'edge-mdp-loads':
        return {
          animated: mdpLive,
          energized: mdpLive,
          style: mdpLive ? 'solid' : 'dashed',
        };
      default:
        return { animated: edge.animated, energized: true, style: edge.style };
    }
  }

  // Generic switch logic for custom maps
  const fromNode = nodes.find((n) => n.id === edge.from);
  if (fromNode && fromNode.kind === 'switch') {
    const activeKey = getSwitchActiveKey(fromNode, overrides);
    const activePos = fromNode.switchPositions?.find((p) => p.key === activeKey);
    if (activePos && isSwitchPositionOff(activePos.key, activePos.label)) {
      return { animated: false, energized: false, style: 'dashed' };
    }
  }

  return { animated: edge.animated, energized: true, style: edge.style };
}

export function getActiveSupplyStatus(
  nodes: GridNode[],
  overrides: Record<string, string>
): { label: string; tone: GridTone } | null {
  const selectorNode = nodes.find((n) => n.id === 'node-selector');
  if (selectorNode) {
    const sel = getSwitchActiveKey(selectorNode, overrides) ?? 'I';
    if (sel === '0') {
      return { label: 'Suplai MDP: OFF (Saklar Pemilih = OFF)', tone: 'red' };
    }
    if (sel === 'II') {
      return { label: 'Suplai MDP: GENSET 100 kVA (Saklar Pemilih = Genset)', tone: 'amber' };
    }
    return {
      label: 'Suplai MDP: PLTS + PLN Hybrid Normal (Saklar Pemilih = Inverter)',
      tone: 'emerald',
    };
  }

  const cos1Node = nodes.find((n) => n.id === 'node-cos1');
  const cos2Node = nodes.find((n) => n.id === 'node-cos2');
  if (!cos1Node || !cos2Node) return null;

  const c1 = getSwitchActiveKey(cos1Node, overrides) ?? 'II';
  const c2 = getSwitchActiveKey(cos2Node, overrides) ?? 'I';

  if (c2 === '0') {
    return { label: 'Suplai MDP: OFF (COS 2 Terputus)', tone: 'red' };
  }
  if (c2 === 'II') {
    return { label: 'Suplai MDP: GENSET Cadangan (COS 2 = II)', tone: 'amber' };
  }
  if (c1 === '0') {
    return { label: 'Suplai MDP: OFF (COS 1 Terputus)', tone: 'red' };
  }
  if (c1 === 'I') {
    return { label: 'Suplai MDP: PLN Langsung / Bypass (COS 1 = I)', tone: 'amber' };
  }
  return { label: 'Suplai MDP: PLTS Hybrid Normal (COS 1 = II · COS 2 = I)', tone: 'emerald' };
}

export function getMidpoint(points: Array<{ x: number; y: number }>): { x: number; y: number } {
  if (points.length === 0) return { x: 0, y: 0 };
  if (points.length === 1) return points[0];
  let total = 0;
  const segs: number[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const len = Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y);
    segs.push(len);
    total += len;
  }
  const half = total / 2;
  let acc = 0;
  for (let i = 0; i < segs.length; i++) {
    if (acc + segs[i] >= half && segs[i] > 0) {
      const t = (half - acc) / segs[i];
      return {
        x: Math.round(points[i].x + (points[i + 1].x - points[i].x) * t),
        y: Math.round(points[i].y + (points[i + 1].y - points[i].y) * t),
      };
    }
    acc += segs[i];
  }
  return points[Math.floor(points.length / 2)];
}

export function buildSolarDcTemplate(): GridMapPayload {
  return {
    canvas: { width: 1120, height: 520 },
    zones: [
      {
        id: 'zone-roof',
        label: 'ATAP SOLAR ARRAY',
        tag: 'DC High Voltage',
        x: 28,
        y: 36,
        width: 280,
        height: 430,
        tone: 'amber',
      },
      {
        id: 'zone-inverter-room',
        label: 'RUANG INVERTER & BATERAI',
        tag: 'Gedung C',
        x: 360,
        y: 36,
        width: 720,
        height: 430,
        tone: 'blue',
      },
    ],
    nodes: [
      {
        id: 'pv-str-1',
        badge: '1',
        title: 'PV STRING 1',
        subtitle: 'MPPT 1 · Array Timur',
        kind: 'device',
        icon: 'sun',
        tone: 'amber',
        x: 56,
        y: 92,
        width: 224,
        height: 110,
        statusLabel: 'DC Input',
      },
      {
        id: 'pv-str-2',
        badge: '2',
        title: 'PV STRING 2',
        subtitle: 'MPPT 2 · Array Barat',
        kind: 'device',
        icon: 'sun',
        tone: 'amber',
        x: 56,
        y: 286,
        width: 224,
        height: 110,
        statusLabel: 'DC Input',
      },
      {
        id: 'dc-spd',
        badge: '3',
        title: 'DC COMBINER & SPD',
        subtitle: 'Fuse + Surge Protection',
        kind: 'breaker',
        icon: 'shield',
        tone: 'amber',
        x: 400,
        y: 194,
        width: 150,
        height: 110,
      },
      {
        id: 'inv-core',
        badge: '4',
        title: 'INVERTER DEYE 20K',
        subtitle: 'Dual MPPT · Hybrid 3P',
        kind: 'inverter',
        icon: 'cpu',
        tone: 'blue',
        x: 616,
        y: 174,
        width: 220,
        height: 150,
        specs: ['MPPT 1 & 2 DC Input', '48V/51.2V Battery Bus', 'AC 3-Phase Output'],
        telemetryBind: 'inverter',
      },
      {
        id: 'batt-bank',
        badge: '5',
        title: 'BATTERY BANK',
        subtitle: 'Lithium 200Ah · BMS CAN',
        kind: 'device',
        icon: 'battery',
        tone: 'emerald',
        x: 890,
        y: 192,
        width: 164,
        height: 114,
        statusLabel: 'BMS Online',
      },
    ],
    edges: [
      {
        id: 'e-pv1-spd',
        from: 'pv-str-1',
        to: 'dc-spd',
        fromAnchor: 'right',
        toAnchor: 'left',
        label: 'PV1 DC',
        tone: 'amber',
        style: 'solid',
        animated: true,
      },
      {
        id: 'e-pv2-spd',
        from: 'pv-str-2',
        to: 'dc-spd',
        fromAnchor: 'right',
        toAnchor: 'left',
        label: 'PV2 DC',
        tone: 'amber',
        style: 'solid',
        animated: true,
      },
      {
        id: 'e-spd-inv',
        from: 'dc-spd',
        to: 'inv-core',
        fromAnchor: 'right',
        toAnchor: 'left',
        label: 'DC Bus',
        tone: 'blue',
        style: 'solid',
        animated: true,
      },
      {
        id: 'e-inv-batt',
        from: 'inv-core',
        to: 'batt-bank',
        fromAnchor: 'right',
        toAnchor: 'left',
        label: 'Charge / Discharge',
        tone: 'emerald',
        style: 'solid',
        animated: true,
      },
    ],
    notesTitle: 'CATATAN SISTEM DC SOLAR & BATERAI',
    notes: [
      {
        id: 'n-1',
        title: 'Proteksi DC:',
        body: 'Pastikan DC isolator dan SPD aktif sebelum menyalakan inverter.',
      },
      {
        id: 'n-2',
        title: 'Komunikasi BMS:',
        body: 'Kabel CAN/RS485 antara inverter dan rack baterai harus terpasang kencang agar SOC terbaca akurat.',
      },
    ],
    warningTitle: 'PERHATIAN:',
    warningText: 'Jangan mencabut konektor MC4 saat array PV masih berbeban (arcing DC tegangan tinggi).',
  };
}

export function buildBlankTemplate(): GridMapPayload {
  return {
    canvas: { width: 1120, height: 520 },
    zones: [
      {
        id: 'zone-main',
        label: 'ZONA UTAMA',
        x: 36,
        y: 36,
        width: 520,
        height: 360,
        tone: 'slate',
      },
    ],
    nodes: [
      {
        id: 'node-source',
        badge: '1',
        title: 'SUMBER DAYA',
        subtitle: 'Input utama',
        kind: 'device',
        icon: 'zap',
        tone: 'blue',
        x: 72,
        y: 120,
        width: 190,
        height: 108,
        statusLabel: 'Active',
      },
      {
        id: 'node-panel',
        badge: '2',
        title: 'PANEL DISTRIBUSI',
        subtitle: 'Output beban',
        kind: 'device',
        icon: 'server',
        tone: 'emerald',
        x: 332,
        y: 120,
        width: 190,
        height: 108,
        statusLabel: 'Normal',
      },
    ],
    edges: [
      {
        id: 'edge-1',
        from: 'node-source',
        to: 'node-panel',
        fromAnchor: 'right',
        toAnchor: 'left',
        label: 'Feeder Utama',
        tone: 'emerald',
        style: 'solid',
        animated: true,
      },
    ],
    notesTitle: 'KETERANGAN TOPOLOGI',
    notes: [
      {
        id: 'n-1',
        title: 'Deskripsi:',
        body: 'Klik Mode Edit untuk menambahkan zona, perangkat, jalur koneksi, dan catatan operasional.',
      },
    ],
    warningTitle: 'KESELAMATAN:',
    warningText: 'Matikan breaker utama sebelum melakukan perawatan panel.',
  };
}
