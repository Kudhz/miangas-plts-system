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
} from 'lucide-react';
import type { GridAnchor, GridMapPayload, GridNode, GridNodeIcon, GridTone } from '../types';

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
};

export const GRID_ICON_OPTIONS: Array<{ value: GridNodeIcon; label: string }> = [
  { value: 'gauge', label: 'Meteran (Gauge)' },
  { value: 'git-branch', label: 'Switch / COS (Branch)' },
  { value: 'server', label: 'Panel / MDP (Server)' },
  { value: 'cpu', label: 'Inverter (CPU)' },
  { value: 'fuel', label: 'Genset (Fuel)' },
  { value: 'shield', label: 'Breaker / MCCB (Shield)' },
  { value: 'building', label: 'Gedung / Beban (Building)' },
  { value: 'sun', label: 'Panel Surya (Sun)' },
  { value: 'battery', label: 'Baterai (Battery)' },
  { value: 'zap', label: 'Listrik (Zap)' },
  { value: 'plug', label: 'Koneksi / Grid (Plug)' },
  { value: 'activity', label: 'Sensor / Monitor (Activity)' },
];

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
