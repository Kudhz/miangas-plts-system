import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const SUPABASE_URL = process.env.SUPABASE_URL?.replace(/\/$/, '') || '';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const isSupabaseEnabled = Boolean(SUPABASE_URL && SUPABASE_KEY);

async function sbFetch<T>(table: string, query = '', init?: RequestInit): Promise<T> {
  const url = `${SUPABASE_URL}/rest/v1/${table}${query}`;
  const res = await fetch(url, {
    ...init,
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase ${table} error (${res.status}): ${text}`);
  }
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

export type GridTone = 'blue' | 'emerald' | 'amber' | 'red' | 'purple' | 'slate';
export type GridAnchor = 'top' | 'right' | 'bottom' | 'left';
export type GridNodeKind =
  | 'device'
  | 'switch'
  | 'inverter'
  | 'breaker'
  | 'loads'
  | 'solar'
  | 'wind'
  | 'battery'
  | 'genset'
  | 'grid'
  | 'sensor';
export type GridNodeIcon =
  | 'zap'
  | 'gauge'
  | 'git-branch'
  | 'server'
  | 'fuel'
  | 'cpu'
  | 'shield'
  | 'building'
  | 'sun'
  | 'battery'
  | 'plug'
  | 'activity'
  | 'wind'
  | 'fan'
  | 'radio'
  | 'thermometer'
  | 'waves'
  | 'sliders'
  | 'box';

export type GridZoneVariant = 'default' | 'runway' | 'taxiway' | 'apron' | 'perimeter';

export interface GridZone {
  id: string;
  label: string;
  tag?: string;
  variant?: GridZoneVariant;
  x: number;
  y: number;
  width: number;
  height: number;
  tone: GridTone;
}

export interface GridLayer {
  id: string;
  code: string;
  name: string;
  description?: string;
  tone: GridTone;
  style?: 'solid' | 'dashed';
}

export interface GridAglMarker {
  id: string;
  x: number;
  y: number;
  kind:
    | 'rel_c1'
    | 'rel_c2'
    | 'threshold'
    | 'end_light'
    | 'rtil'
    | 'papi'
    | 'twy'
    | 'apron'
    | 'floodlight';
  label?: string;
  layerId?: string;
}

export interface GridStuklisItem {
  code: string;
  name: string;
  dimension: string;
}

export interface GridAglSummaryItem {
  label: string;
  count: string;
  tone: GridTone;
  shape?: 'circle' | 'square';
}

export interface GridSwitchPosition {
  key: string;
  label: string;
  active?: boolean;
  badge?: string;
}

export interface GridNode {
  id: string;
  badge?: string;
  title: string;
  subtitle?: string;
  kind: GridNodeKind;
  icon: GridNodeIcon;
  tone: GridTone;
  x: number;
  y: number;
  width: number;
  height: number;
  statusLabel?: string;
  specs?: string[];
  switchPositions?: GridSwitchPosition[];
  loadItems?: string[];
  telemetryBind?: 'inverter' | 'grid' | 'genset' | 'load' | 'pv' | 'battery' | 'none';
}

export interface GridEdge {
  id: string;
  from: string;
  to: string;
  fromAnchor: GridAnchor;
  toAnchor: GridAnchor;
  waypoints?: Array<{ x: number; y: number }>;
  label?: string;
  sublabel?: string;
  labelPos?: { x: number; y: number };
  tone: GridTone;
  style: 'solid' | 'dashed';
  animated: boolean;
  layerId?: string;
}

export interface GridNoteItem {
  id: string;
  title: string;
  body: string;
}

export interface GridMapPayload {
  canvas: { width: number; height: number };
  zones: GridZone[];
  nodes: GridNode[];
  edges: GridEdge[];
  layers?: GridLayer[];
  aglMarkers?: GridAglMarker[];
  stuklis?: GridStuklisItem[];
  aglSummary?: GridAglSummaryItem[];
  notesTitle: string;
  notes: GridNoteItem[];
  warningTitle?: string;
  warningText?: string;
}

export interface GridMapDocument {
  id: string;
  name: string;
  subtitle: string;
  category: string;
  isDefault: boolean;
  data: GridMapPayload;
  createdAt: string;
  updatedAt: string;
}

interface SbGridMapRow {
  id: string;
  name: string;
  subtitle: string;
  category: string;
  is_default: boolean;
  data: GridMapPayload;
  created_at: string;
  updated_at: string;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'grid-maps.json');

export function buildElectricalMainGridSeed(): GridMapDocument {
  const now = new Date().toISOString();
  return {
    id: 'electrical-main-grid',
    name: 'Electrical Main Grid System',
    subtitle: 'PLN 35 kVA • PLTS Inverter 20 kW + Baterai • Genset Cadangan',
    category: 'Electrical',
    isDefault: true,
    createdAt: now,
    updatedAt: now,
    data: {
      canvas: { width: 1200, height: 610 },
      zones: [
        {
          id: 'zone-gedung-a',
          label: 'GEDUNG A',
          x: 24,
          y: 28,
          width: 656,
          height: 468,
          tone: 'slate',
        },
        {
          id: 'zone-gedung-b',
          label: 'GEDUNG B',
          tag: '±2 m dari Gedung A',
          x: 752,
          y: 28,
          width: 424,
          height: 190,
          tone: 'amber',
        },
        {
          id: 'zone-gedung-c',
          label: 'GEDUNG C',
          x: 752,
          y: 294,
          width: 424,
          height: 202,
          tone: 'blue',
        },
      ],
      nodes: [
        {
          id: 'node-pln',
          badge: '1',
          title: 'METERAN PLN',
          subtitle: '3 fasa · di teras',
          kind: 'device',
          icon: 'gauge',
          tone: 'red',
          x: 48,
          y: 66,
          width: 186,
          height: 112,
          statusLabel: 'Utility Grid',
          telemetryBind: 'grid',
        },
        {
          id: 'node-cos1',
          badge: '2',
          title: 'COS 1',
          subtitle: '3-WAY · 300A',
          kind: 'switch',
          icon: 'git-branch',
          tone: 'purple',
          x: 294,
          y: 66,
          width: 162,
          height: 166,
          switchPositions: [
            { key: 'I', label: 'PLN' },
            { key: '0', label: 'OFF' },
            { key: 'II', label: 'PLTS', active: true, badge: 'NORM' },
          ],
        },
        {
          id: 'node-cos2',
          badge: '3',
          title: 'COS 2',
          subtitle: '3-WAY · 300A',
          kind: 'switch',
          icon: 'git-branch',
          tone: 'purple',
          x: 494,
          y: 66,
          width: 164,
          height: 166,
          switchPositions: [
            { key: 'I', label: 'PLN/PLTS', active: true, badge: 'NORM' },
            { key: '0', label: 'OFF' },
            { key: 'II', label: 'GENSET' },
          ],
        },
        {
          id: 'node-mdp',
          badge: '4',
          title: 'MDP',
          subtitle: 'Panel distribusi utama',
          kind: 'device',
          icon: 'server',
          tone: 'emerald',
          x: 458,
          y: 344,
          width: 200,
          height: 102,
          statusLabel: 'Active Bus',
          telemetryBind: 'load',
        },
        {
          id: 'node-loads',
          title: 'MDP Melayani',
          subtitle: '6 Zona Beban Bandara',
          kind: 'loads',
          icon: 'building',
          tone: 'emerald',
          x: 110,
          y: 320,
          width: 300,
          height: 146,
          loadItems: [
            'Perumahan Dinas',
            'Unit PK',
            'Terminal',
            'Unit PH',
            'Kantor',
            'Rumah Pompa Air',
          ],
        },
        {
          id: 'node-genset',
          badge: '5',
          title: 'GENSET',
          subtitle: 'Cadangan darurat',
          kind: 'device',
          icon: 'fuel',
          tone: 'amber',
          x: 786,
          y: 74,
          width: 274,
          height: 110,
          statusLabel: 'STANDBY',
          telemetryBind: 'genset',
        },
        {
          id: 'node-inverter',
          badge: '6',
          title: 'INVERTER PLTS',
          subtitle: 'DEYE SUN-20K · 3-PHASE HYBRID',
          kind: 'inverter',
          icon: 'cpu',
          tone: 'blue',
          x: 774,
          y: 332,
          width: 222,
          height: 142,
          specs: [
            'Panel Surya + Baterai Lithium',
            'UPS load keluar · GRID masuk',
            'CT internal di dalam inverter',
          ],
          telemetryBind: 'inverter',
        },
        {
          id: 'node-brk-inv',
          title: 'BREAKER',
          subtitle: '100A · proteksi',
          kind: 'breaker',
          icon: 'shield',
          tone: 'blue',
          x: 1012,
          y: 360,
          width: 68,
          height: 86,
        },
        {
          id: 'node-mccb',
          title: 'MCCB',
          subtitle: '300A · utama',
          kind: 'breaker',
          icon: 'shield',
          tone: 'blue',
          x: 1094,
          y: 360,
          width: 68,
          height: 86,
        },
        {
          id: 'node-brk-pln',
          title: 'BREAKER 100A',
          subtitle: 'panel Gedung C',
          kind: 'breaker',
          icon: 'shield',
          tone: 'amber',
          x: 696,
          y: 526,
          width: 148,
          height: 58,
        },
      ],
      edges: [
        {
          id: 'edge-pln-cos1',
          from: 'node-pln',
          to: 'node-cos1',
          fromAnchor: 'right',
          toAnchor: 'left',
          label: 'PLN',
          tone: 'amber',
          style: 'dashed',
          animated: true,
        },
        {
          id: 'edge-cos1-cos2',
          from: 'node-cos1',
          to: 'node-cos2',
          fromAnchor: 'right',
          toAnchor: 'left',
          tone: 'emerald',
          style: 'solid',
          animated: true,
        },
        {
          id: 'edge-cos2-mdp',
          from: 'node-cos2',
          to: 'node-mdp',
          fromAnchor: 'bottom',
          toAnchor: 'top',
          tone: 'emerald',
          style: 'solid',
          animated: true,
        },
        {
          id: 'edge-mdp-loads',
          from: 'node-mdp',
          to: 'node-loads',
          fromAnchor: 'left',
          toAnchor: 'right',
          tone: 'emerald',
          style: 'solid',
          animated: true,
        },
        {
          id: 'edge-genset-cos2',
          from: 'node-genset',
          to: 'node-cos2',
          fromAnchor: 'left',
          toAnchor: 'right',
          label: 'ke COS 2',
          labelPos: { x: 714, y: 120 },
          tone: 'amber',
          style: 'dashed',
          animated: false,
        },
        {
          id: 'edge-inv-brk',
          from: 'node-inverter',
          to: 'node-brk-inv',
          fromAnchor: 'right',
          toAnchor: 'left',
          tone: 'blue',
          style: 'solid',
          animated: true,
        },
        {
          id: 'edge-brk-mccb',
          from: 'node-brk-inv',
          to: 'node-mccb',
          fromAnchor: 'right',
          toAnchor: 'left',
          tone: 'blue',
          style: 'solid',
          animated: true,
        },
        {
          id: 'edge-mccb-cos1',
          from: 'node-mccb',
          to: 'node-cos1',
          fromAnchor: 'top',
          toAnchor: 'bottom',
          waypoints: [
            { x: 1128, y: 262 },
            { x: 375, y: 262 },
          ],
          label: 'jalur output PLTS (UPS load) — COS 1 posisi PLTS',
          labelPos: { x: 874, y: 262 },
          tone: 'blue',
          style: 'solid',
          animated: true,
        },
        {
          id: 'edge-pln-brk-pln',
          from: 'node-pln',
          to: 'node-brk-pln',
          fromAnchor: 'bottom',
          toAnchor: 'left',
          waypoints: [{ x: 82, y: 555 }],
          label: 'jalur PLN terpisah: meteran → port GRID inverter',
          sublabel: '(supplement + cas baterai + bypass otomatis)',
          labelPos: { x: 386, y: 555 },
          tone: 'amber',
          style: 'dashed',
          animated: true,
        },
        {
          id: 'edge-brk-pln-inv',
          from: 'node-brk-pln',
          to: 'node-inverter',
          fromAnchor: 'right',
          toAnchor: 'bottom',
          waypoints: [{ x: 885, y: 555 }],
          tone: 'amber',
          style: 'dashed',
          animated: true,
        },
      ],
      notesTitle: 'KETERANGAN — CARA SISTEM BEKERJA',
      notes: [
        {
          id: 'note-normal',
          title: 'Posisi normal (jangan digerakkan harian):',
          body: 'COS 1 di PLTS, COS 2 di PLN/PLTS. Perpindahan sumber terjadi otomatis di dalam Inverter.',
        },
        {
          id: 'note-siang',
          title: 'Siang hari:',
          body: 'Panel surya menyuplai seluruh gedung lewat MDP, kelebihannya mengecas baterai.',
        },
        {
          id: 'note-malam',
          title: 'Malam hari:',
          body: 'Baterai menyuplai gedung. Baterai turun sampai 30%, PLN mengambil alih otomatis (bypass) dan bisa sekalian mengecas baterai.',
        },
        {
          id: 'note-padam',
          title: 'PLN padam:',
          body: 'Gedung tetap hidup dari baterai/panel surya. Padam lama dan baterai menipis → pindah COS 2 ke GENSET, nyalakan genset.',
        },
        {
          id: 'note-perawatan',
          title: 'Inverter rusak / perawatan:',
          body: 'Pindah COS 1 ke PLN. Gedung disuplai langsung dari meteran PLN.',
        },
      ],
      warningTitle: 'DILARANG:',
      warningText:
        'Menghubungkan kabel output inverter langsung ke PLN, memindah COS saat beban puncak, membuka terminal tanpa mematikan breaker. Ragu atau trip berulang → hubungi supervisor.',
    },
  };
}

function mapSbRow(row: SbGridMapRow): GridMapDocument {
  return {
    id: row.id,
    name: row.name,
    subtitle: row.subtitle || '',
    category: row.category || 'Electrical',
    isDefault: Boolean(row.is_default),
    data: row.data,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function buildAirportCableAglSeed(): GridMapDocument {
  const now = new Date().toISOString();

  // Generate clean AGL lamp markers along Runway 03/21, Taxiways & Apron
  const aglMarkers: GridAglMarker[] = [];

  // REL Circuit 1 (odd stations, amber) & Circuit 2 (even stations, purple) along top & bottom edges of runway
  const relCount = 12;
  for (let i = 0; i < relCount; i++) {
    const x = 116 + Math.round((i * 1048) / (relCount - 1));
    const isC1 = i % 2 === 0;
    aglMarkers.push({
      id: `rel-top-${i}`,
      x,
      y: 42,
      kind: isC1 ? 'rel_c1' : 'rel_c2',
      layerId: isC1 ? '18_CABLE_FL2XCY_C1' : '19_CABLE_FL2XCY_C2',
    });
    aglMarkers.push({
      id: `rel-bot-${i}`,
      x,
      y: 110,
      kind: isC1 ? 'rel_c1' : 'rel_c2',
      layerId: isC1 ? '18_CABLE_FL2XCY_C1' : '19_CABLE_FL2XCY_C2',
    });
  }

  // Threshold (green) & End Light (red) + RTIL (white strobe) at RWY 03 (left) & RWY 21 (right)
  [46, 62, 76, 90, 106].forEach((y, idx) => {
    aglMarkers.push({
      id: `thr-03-${idx}`,
      x: 46,
      y,
      kind: idx === 0 || idx === 4 ? 'rtil' : 'threshold',
      layerId: '18_CABLE_FL2XCY_C1',
    });
    aglMarkers.push({
      id: `end-03-${idx}`,
      x: 58,
      y,
      kind: 'end_light',
      layerId: '19_CABLE_FL2XCY_C2',
    });
    aglMarkers.push({
      id: `thr-21-${idx}`,
      x: 1234,
      y,
      kind: idx === 0 || idx === 4 ? 'rtil' : 'threshold',
      layerId: '19_CABLE_FL2XCY_C2',
    });
    aglMarkers.push({
      id: `end-21-${idx}`,
      x: 1222,
      y,
      kind: 'end_light',
      layerId: '18_CABLE_FL2XCY_C1',
    });
  });

  // PAPI 03 (4 boxes) & PAPI 21 (4 boxes)
  [0, 1, 2, 3].forEach((i) => {
    aglMarkers.push({
      id: `papi-03-${i}`,
      x: 112 + i * 14,
      y: 128,
      kind: 'papi',
      label: i === 0 ? 'PAPI 03' : undefined,
      layerId: '20_CABLE_FL2XCY_PAPI_TWY',
    });
    aglMarkers.push({
      id: `papi-21-${i}`,
      x: 1126 + i * 14,
      y: 128,
      kind: 'papi',
      label: i === 0 ? 'PAPI 21' : undefined,
      layerId: '20_CABLE_FL2XCY_PAPI_TWY',
    });
  });

  // Taxiway Blue Edge Lights (West & East)
  [140, 178, 216, 254, 292].forEach((y, i) => {
    aglMarkers.push({
      id: `twy-w-l-${i}`,
      x: 248,
      y,
      kind: 'twy',
      layerId: '20_CABLE_FL2XCY_PAPI_TWY',
    });
    aglMarkers.push({
      id: `twy-w-r-${i}`,
      x: 288,
      y,
      kind: 'twy',
      layerId: '20_CABLE_FL2XCY_PAPI_TWY',
    });
    aglMarkers.push({
      id: `twy-e-l-${i}`,
      x: 992,
      y,
      kind: 'twy',
      layerId: '20_CABLE_FL2XCY_PAPI_TWY',
    });
    aglMarkers.push({
      id: `twy-e-r-${i}`,
      x: 1032,
      y,
      kind: 'twy',
      layerId: '20_CABLE_FL2XCY_PAPI_TWY',
    });
  });

  // Apron Edge Lights (Blue) & 4x Apron Floodlight @15m (FL1–FL4)
  [444, 528, 612, 696, 780, 844].forEach((x, i) => {
    aglMarkers.push({
      id: `apron-top-${i}`,
      x,
      y: 164,
      kind: 'apron',
      layerId: '20_CABLE_FL2XCY_PAPI_TWY',
    });
  });
  [488, 590, 692, 794].forEach((x, i) => {
    aglMarkers.push({
      id: `fl-${i + 1}`,
      x,
      y: 302,
      kind: 'floodlight',
      label: `FL${i + 1}`,
      layerId: '17_CABLE_FLOODLIGHT',
    });
  });

  return {
    id: 'airport-cable-agl',
    name: 'Jalur Kabel & AGL Bandara (Site Map)',
    subtitle: 'Runway 03/21 (1400×30m) • FL2XCY C1/C2 Terpisah + Power LV + PLTS + 122 Unit AGL',
    category: 'Distribution',
    isDefault: true,
    createdAt: now,
    updatedAt: now,
    data: {
      canvas: { width: 1280, height: 756 },
      layers: [
        {
          id: '15_CABLE_LV_FEEDER',
          code: '15_LV_FEEDER',
          name: 'Power LV Feeder',
          description: 'Kabel Power Tanah & Distribusi Bangunan Utama (Eksisting)',
          tone: 'red',
          style: 'dashed',
        },
        {
          id: '16_CABLE_HOUSING_PJU',
          code: '16_HOUSING_PJU',
          name: 'Perumahan & PJU',
          description: 'Kabel Distribusi Rumah Dinas (R1–R7), Pos Jaga (B8) & PJU',
          tone: 'emerald',
          style: 'dashed',
        },
        {
          id: '17_CABLE_FLOODLIGHT',
          code: '17_FLOODLIGHT',
          name: 'Floodlight Apron',
          description: 'Kabel 4× Floodlight Apron (@15m, FL1–FL4)',
          tone: 'blue',
          style: 'dashed',
        },
        {
          id: '18_CABLE_FL2XCY_C1',
          code: '18_FL2XCY_C1',
          name: 'FL2XCY Circuit 1',
          description: 'REL Stasiun Ganjil (26 unit) + Threshold/End',
          tone: 'amber',
          style: 'solid',
        },
        {
          id: '19_CABLE_FL2XCY_C2',
          code: '19_FL2XCY_C2',
          name: 'FL2XCY Circuit 2',
          description: 'REL Stasiun Genap (24 unit) + Threshold/End',
          tone: 'purple',
          style: 'solid',
        },
        {
          id: '20_CABLE_FL2XCY_PAPI_TWY',
          code: '20_PAPI_TWY',
          name: 'PAPI 21/03, TWY & Apron',
          description: 'FL2XCY PAPI (8 box), Taxiway (11) & Apron (13)',
          tone: 'blue',
          style: 'solid',
        },
      ],
      aglMarkers,
      zones: [
        {
          id: 'zone-runway',
          label: 'RUNWAY 03 / 21',
          tag: '1400 × 30 m · Angin RWY 030 / 210',
          variant: 'runway',
          x: 36,
          y: 34,
          width: 1208,
          height: 84,
          tone: 'slate',
        },
        {
          id: 'zone-twy-west',
          label: 'TWY BARAT',
          variant: 'taxiway',
          x: 242,
          y: 118,
          width: 52,
          height: 196,
          tone: 'slate',
        },
        {
          id: 'zone-twy-east',
          label: 'TWY TIMUR',
          variant: 'taxiway',
          x: 986,
          y: 118,
          width: 52,
          height: 196,
          tone: 'slate',
        },
        {
          id: 'zone-apron',
          label: 'APRON BANDARA',
          tag: '4× Floodlight @15m · 13 Apron Blue',
          variant: 'apron',
          x: 416,
          y: 156,
          width: 452,
          height: 154,
          tone: 'blue',
        },
        {
          id: 'zone-east-landside',
          label: 'ZONA TIMUR — BANGUNAN, POWERHOUSE & PLTS',
          tag: 'Pagar Perimeter • Skala DXF 1:1 Meter (Rev 20)',
          variant: 'perimeter',
          x: 36,
          y: 336,
          width: 1208,
          height: 392,
          tone: 'red',
        },
      ],
      nodes: [
        // Airside AGL terminal nodes & Manholes
        {
          id: 'node-agl-03',
          badge: '03',
          title: 'AGL SISI 03 & PAPI',
          subtitle: 'REL C1 (26) · PAPI 03 · RTIL',
          kind: 'sensor',
          icon: 'radio',
          tone: 'amber',
          x: 52,
          y: 162,
          width: 170,
          height: 84,
          statusLabel: 'Circuit 1',
        },
        {
          id: 'node-mh1',
          badge: 'MH',
          title: 'MH-1',
          subtitle: 'JB AGL Barat',
          kind: 'breaker',
          icon: 'box',
          tone: 'blue',
          x: 318,
          y: 192,
          width: 76,
          height: 74,
        },
        {
          id: 'node-floodlight',
          badge: 'FL',
          title: '4× FLOODLIGHT APRON',
          subtitle: 'Tiang @15 m · FL1 – FL4',
          kind: 'device',
          icon: 'zap',
          tone: 'blue',
          x: 542,
          y: 202,
          width: 200,
          height: 84,
          statusLabel: 'Apron Lighting',
        },
        {
          id: 'node-mh2',
          badge: 'MH',
          title: 'MH-2',
          subtitle: 'JB AGL Timur',
          kind: 'breaker',
          icon: 'box',
          tone: 'blue',
          x: 888,
          y: 192,
          width: 76,
          height: 74,
        },
        {
          id: 'node-agl-21',
          badge: '21',
          title: 'AGL SISI 21 & PAPI',
          subtitle: 'REL C2 (24) · PAPI 21 · RTIL',
          kind: 'sensor',
          icon: 'radio',
          tone: 'purple',
          x: 1058,
          y: 162,
          width: 170,
          height: 84,
          statusLabel: 'Circuit 2',
        },

        // Landside Buildings (Stuklis)
        {
          id: 'node-b2',
          badge: 'B2',
          title: 'GEDUNG PKP-PK',
          subtitle: '~32 × 22 m',
          kind: 'device',
          icon: 'building',
          tone: 'red',
          x: 56,
          y: 366,
          width: 184,
          height: 96,
          statusLabel: 'LV Feeder',
        },
        {
          id: 'node-rp',
          badge: 'RP',
          title: 'RUMAH POMPA',
          subtitle: '4 × 4 m · dlm area B2',
          kind: 'device',
          icon: 'waves',
          tone: 'blue',
          x: 56,
          y: 484,
          width: 168,
          height: 84,
          statusLabel: 'Pompa Air',
        },
        {
          id: 'node-b3',
          badge: 'B3',
          title: 'KANTOR ADMIN',
          subtitle: '~21 × 21 m',
          kind: 'device',
          icon: 'building',
          tone: 'slate',
          x: 266,
          y: 366,
          width: 184,
          height: 96,
          statusLabel: 'LV Feeder',
        },
        {
          id: 'node-rob',
          badge: 'ROB',
          title: 'ROB TOWER',
          subtitle: '4 × 4 m · Menara (~10m B3)',
          kind: 'sensor',
          icon: 'radio',
          tone: 'amber',
          x: 476,
          y: 366,
          width: 176,
          height: 92,
          statusLabel: 'Airside Comms',
        },
        {
          id: 'node-b1',
          badge: 'B1',
          title: 'TERMINAL PENUMPANG',
          subtitle: '~34 × 30 m',
          kind: 'device',
          icon: 'building',
          tone: 'emerald',
          x: 1002,
          y: 366,
          width: 218,
          height: 100,
          statusLabel: 'Beban Utama',
        },

        // Energy Core: Powerhouse (B5a), Rumah PLTS (B5b), PV Array (B4)
        {
          id: 'node-b5a',
          badge: 'B5a',
          title: 'POWERHOUSE / PH (80%)',
          subtitle: '~15 × 21 m · Pusat MDP & CCR',
          kind: 'device',
          icon: 'server',
          tone: 'emerald',
          x: 468,
          y: 486,
          width: 224,
          height: 112,
          statusLabel: 'Pusat MDP',
          telemetryBind: 'load',
        },
        {
          id: 'node-b5b',
          badge: 'B5b',
          title: 'RUMAH PLTS (20%)',
          subtitle: '~15 × 5 m · Deye 20 kW + BMS',
          kind: 'inverter',
          icon: 'cpu',
          tone: 'blue',
          x: 722,
          y: 486,
          width: 224,
          height: 112,
          specs: ['Inverter Hybrid 3-Fasa 20 kW', 'Bank Baterai Lithium 200 Ah'],
          telemetryBind: 'inverter',
        },
        {
          id: 'node-b4',
          badge: 'B4',
          title: 'PV ARRAY PLTS',
          subtitle: '6×36 = 216 Modul · Timur',
          kind: 'solar',
          icon: 'sun',
          tone: 'amber',
          x: 976,
          y: 486,
          width: 244,
          height: 114,
          statusLabel: '18+18 · 2-2-2',
          specs: ['Array 216 Panel Surya', 'Arah Timur · DC Feeder → B5b'],
          telemetryBind: 'pv',
        },

        // Housing & Entrance Gate
        {
          id: 'node-b8',
          badge: 'B8',
          title: 'POS JAGA (GERBANG)',
          subtitle: '4 × 4 m · PJU Gerbang',
          kind: 'device',
          icon: 'shield',
          tone: 'emerald',
          x: 56,
          y: 618,
          width: 174,
          height: 88,
          statusLabel: 'PJU & Pos',
        },
        {
          id: 'node-r1r2',
          badge: 'R1-2',
          title: 'RUMAH DINAS T.36',
          subtitle: '2 Unit @ 6 × 6 m',
          kind: 'device',
          icon: 'building',
          tone: 'emerald',
          x: 260,
          y: 618,
          width: 186,
          height: 88,
          statusLabel: 'Housing PJU',
        },
        {
          id: 'node-r3r7',
          badge: 'R3-7',
          title: 'RUMAH DINAS T.57',
          subtitle: '5 Unit @ 6 × 9.5 m',
          kind: 'device',
          icon: 'building',
          tone: 'emerald',
          x: 476,
          y: 618,
          width: 236,
          height: 88,
          statusLabel: 'Housing PJU',
        },
      ],
      edges: [
        // 15_CABLE_LV_FEEDER (Red dashed)
        {
          id: 'e-b4-b5b',
          from: 'node-b4',
          to: 'node-b5b',
          fromAnchor: 'left',
          toAnchor: 'right',
          label: 'DC PV',
          tone: 'amber',
          style: 'solid',
          animated: true,
          layerId: '15_CABLE_LV_FEEDER',
        },
        {
          id: 'e-b5b-b5a',
          from: 'node-b5b',
          to: 'node-b5a',
          fromAnchor: 'left',
          toAnchor: 'right',
          label: 'AC 20kW',
          tone: 'blue',
          style: 'solid',
          animated: true,
          layerId: '15_CABLE_LV_FEEDER',
        },
        {
          id: 'e-b5a-b1',
          from: 'node-b5a',
          to: 'node-b1',
          fromAnchor: 'top',
          toAnchor: 'left',
          waypoints: [
            { x: 656, y: 472 },
            { x: 960, y: 472 },
            { x: 960, y: 416 },
          ],
          label: 'LV Feeder → B1',
          labelPos: { x: 830, y: 462 },
          tone: 'red',
          style: 'dashed',
          animated: true,
          layerId: '15_CABLE_LV_FEEDER',
        },
        {
          id: 'e-b5a-rob',
          from: 'node-b5a',
          to: 'node-rob',
          fromAnchor: 'top',
          toAnchor: 'bottom',
          tone: 'red',
          style: 'dashed',
          animated: true,
          layerId: '15_CABLE_LV_FEEDER',
        },
        {
          id: 'e-b5a-b3',
          from: 'node-b5a',
          to: 'node-b3',
          fromAnchor: 'left',
          toAnchor: 'bottom',
          waypoints: [{ x: 358, y: 520 }],
          tone: 'red',
          style: 'dashed',
          animated: true,
          layerId: '15_CABLE_LV_FEEDER',
        },
        {
          id: 'e-b3-b2',
          from: 'node-b3',
          to: 'node-b2',
          fromAnchor: 'left',
          toAnchor: 'right',
          tone: 'red',
          style: 'dashed',
          animated: true,
          layerId: '15_CABLE_LV_FEEDER',
        },
        {
          id: 'e-b2-rp',
          from: 'node-b2',
          to: 'node-rp',
          fromAnchor: 'bottom',
          toAnchor: 'top',
          tone: 'red',
          style: 'dashed',
          animated: true,
          layerId: '15_CABLE_LV_FEEDER',
        },

        // 16_CABLE_HOUSING_PJU (Emerald dashed)
        {
          id: 'e-b5a-r3r7',
          from: 'node-b5a',
          to: 'node-r3r7',
          fromAnchor: 'bottom',
          toAnchor: 'top',
          label: 'Housing & PJU',
          labelPos: { x: 642, y: 608 },
          tone: 'emerald',
          style: 'dashed',
          animated: true,
          layerId: '16_CABLE_HOUSING_PJU',
        },
        {
          id: 'e-r3r7-r1r2',
          from: 'node-r3r7',
          to: 'node-r1r2',
          fromAnchor: 'left',
          toAnchor: 'right',
          tone: 'emerald',
          style: 'dashed',
          animated: true,
          layerId: '16_CABLE_HOUSING_PJU',
        },
        {
          id: 'e-r1r2-b8',
          from: 'node-r1r2',
          to: 'node-b8',
          fromAnchor: 'left',
          toAnchor: 'right',
          tone: 'emerald',
          style: 'dashed',
          animated: true,
          layerId: '16_CABLE_HOUSING_PJU',
        },

        // 17_CABLE_FLOODLIGHT (Blue dashed)
        {
          id: 'e-b5a-fl',
          from: 'node-b5a',
          to: 'node-floodlight',
          fromAnchor: 'top',
          toAnchor: 'bottom',
          waypoints: [
            { x: 670, y: 472 },
            { x: 670, y: 318 },
            { x: 642, y: 318 },
          ],
          label: '4× Floodlight @15m',
          labelPos: { x: 750, y: 320 },
          tone: 'blue',
          style: 'dashed',
          animated: true,
          layerId: '17_CABLE_FLOODLIGHT',
        },

        // 18_CABLE_FL2XCY_C1 (Amber solid — REL Stasiun Ganjil)
        {
          id: 'e-b5a-mh1-c1',
          from: 'node-b5a',
          to: 'node-mh1',
          fromAnchor: 'left',
          toAnchor: 'bottom',
          waypoints: [
            { x: 454, y: 500 },
            { x: 454, y: 322 },
            { x: 356, y: 322 },
          ],
          label: 'FL2XCY C1 (Ganjil)',
          labelPos: { x: 356, y: 322 },
          tone: 'amber',
          style: 'solid',
          animated: true,
          layerId: '18_CABLE_FL2XCY_C1',
        },
        {
          id: 'e-mh1-agl03',
          from: 'node-mh1',
          to: 'node-agl-03',
          fromAnchor: 'left',
          toAnchor: 'right',
          waypoints: [
            { x: 298, y: 229 },
            { x: 298, y: 204 },
          ],
          label: 'REL C1',
          labelPos: { x: 266, y: 184 },
          tone: 'amber',
          style: 'solid',
          animated: true,
          layerId: '18_CABLE_FL2XCY_C1',
        },

        // 19_CABLE_FL2XCY_C2 (Purple solid — REL Stasiun Genap)
        {
          id: 'e-b5a-mh2-c2',
          from: 'node-b5a',
          to: 'node-mh2',
          fromAnchor: 'top',
          toAnchor: 'bottom',
          waypoints: [
            { x: 684, y: 472 },
            { x: 684, y: 324 },
            { x: 926, y: 324 },
          ],
          label: 'FL2XCY C2 (Genap)',
          labelPos: { x: 882, y: 324 },
          tone: 'purple',
          style: 'solid',
          animated: true,
          layerId: '19_CABLE_FL2XCY_C2',
        },
        {
          id: 'e-mh2-agl21',
          from: 'node-mh2',
          to: 'node-agl-21',
          fromAnchor: 'right',
          toAnchor: 'left',
          waypoints: [
            { x: 984, y: 229 },
            { x: 984, y: 204 },
          ],
          label: 'REL C2',
          labelPos: { x: 1012, y: 184 },
          tone: 'purple',
          style: 'solid',
          animated: true,
          layerId: '19_CABLE_FL2XCY_C2',
        },

        // 20_CABLE_FL2XCY_PAPI_TWY (Blue solid — PAPI, TWY & Apron)
        {
          id: 'e-mh1-mh2-papi',
          from: 'node-mh1',
          to: 'node-mh2',
          fromAnchor: 'top',
          toAnchor: 'top',
          waypoints: [
            { x: 356, y: 138 },
            { x: 926, y: 138 },
          ],
          label: 'FL2XCY PAPI 21/03, TWY & Apron',
          labelPos: { x: 642, y: 138 },
          tone: 'blue',
          style: 'solid',
          animated: true,
          layerId: '20_CABLE_FL2XCY_PAPI_TWY',
        },
      ],
      stuklis: [
        { code: 'B1', name: 'Gedung Terminal Penumpang', dimension: '~34 × 30 m' },
        { code: 'B2', name: 'Gedung PKP-PK', dimension: '~32 × 22 m' },
        { code: 'RP', name: 'Rumah Pompa (dlm area B2)', dimension: '4 × 4 m' },
        { code: 'B3', name: 'Gedung Kantor Administrasi', dimension: '~21 × 21 m' },
        { code: 'ROB', name: 'ROB Tower (Menara, ~10m blkg B3)', dimension: '4 × 4 m' },
        { code: 'B4', name: 'PV Array PLTS (6×36 = 216 modul)', dimension: '18+18, 2-2-2, Timur' },
        { code: 'B5a', name: 'Powerhouse / PH (80% — Pusat MDP)', dimension: '~15 × 21 m' },
        { code: 'B5b', name: 'Rumah PLTS (20%)', dimension: '~15 × 5 m' },
        { code: 'R1–R2', name: 'Rumah Dinas Tipe 36 (2 Unit)', dimension: '@ 6 × 6 m' },
        { code: 'R3–R7', name: 'Rumah Dinas Tipe 57 (5 Unit)', dimension: '@ 6 × 9.5 m' },
        { code: 'B8', name: 'Pos Jaga (Gerbang Masuk)', dimension: '4 × 4 m' },
        { code: 'MH-1/2', name: 'Manhole / Junction Box AGL', dimension: 'Sisi Barat & Timur Apron' },
      ],
      aglSummary: [
        { label: 'REL Circuit 1 (Stasiun Ganjil)', count: '26 unit', tone: 'amber', shape: 'circle' },
        { label: 'REL Circuit 2 (Stasiun Genap)', count: '24 unit', tone: 'purple', shape: 'circle' },
        { label: 'Threshold Hijau Luar', count: '20 unit', tone: 'emerald', shape: 'circle' },
        { label: 'End Light Merah Dalam', count: '12 unit', tone: 'red', shape: 'circle' },
        { label: 'RTIL Putih Kedip', count: '4 unit', tone: 'slate', shape: 'circle' },
        { label: 'PAPI 21 & 03 (2×4 box)', count: '8 box', tone: 'red', shape: 'square' },
        { label: 'Taxiway (11) & Apron (13) Biru', count: '24 unit', tone: 'blue', shape: 'circle' },
        { label: 'Apron Floodlight @15m (FL1–FL4)', count: '4 unit', tone: 'blue', shape: 'circle' },
      ],
      notesTitle: 'KETERANGAN — JALUR KABEL & AGL BANDARA (REV 20 FINAL)',
      notes: [
        {
          id: 'agl-n1',
          title: 'Interleaved Circuit C1 & C2 (FL2XCY):',
          body: 'Lampu tepi landasan (REL) dipisah menjadi Circuit 1 (stasiun ganjil, 26 unit) dan Circuit 2 (stasiun genap, 24 unit) untuk redundansi sehingga landasan tetap terlihat jika satu sirkuit gangguan.',
        },
        {
          id: 'agl-n2',
          title: 'Integrasi PLTS (B4 & B5b) ke Powerhouse (B5a):',
          body: 'Array 216 panel surya (B4) masuk ke Rumah PLTS (B5b — Inverter Deye 20 kW + Baterai) lalu menyuplai pusat MDP di Powerhouse (B5a) untuk seluruh gedung sisi darat dan perumahan.',
        },
        {
          id: 'agl-n3',
          title: 'Filter 6 Layer Kabel DXF:',
          body: 'Gunakan tombol filter layer di atas kanvas untuk mengisolasi jalur LV Feeder, Perumahan & PJU, Floodlight Apron, FL2XCY C1, FL2XCY C2, atau PAPI/TWY/Apron.',
        },
      ],
      warningTitle: 'KESELAMATAN SISI UDARA & KABEL TEGANGAN SERI (CCR/FL2XCY):',
      warningText:
        'Jalur FL2XCY (C1, C2, PAPI/TWY) menggunakan arus konstan tegangan tinggi dari CCR. Wajib matikan & kunci (LOTO) CCR sebelum membuka Manhole MH-1 / MH-2 atau melakukan perawatan lampu AGL.',
    },
  };
}

export function buildAllDefaultSeeds(): GridMapDocument[] {
  return [buildElectricalMainGridSeed(), buildAirportCableAglSeed()];
}

function readLocal(): GridMapDocument[] {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      const seeded = buildAllDefaultSeeds();
      writeLocal(seeded);
      return seeded;
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as GridMapDocument[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const seeded = buildAllDefaultSeeds();
      writeLocal(seeded);
      return seeded;
    }
    // Ensure any newly introduced default preset exists without overwriting user edits
    let changed = false;
    for (const seed of buildAllDefaultSeeds()) {
      if (!parsed.some((m) => m.id === seed.id)) {
        parsed.push(seed);
        changed = true;
      }
    }
    if (changed) writeLocal(parsed);
    return parsed;
  } catch {
    return buildAllDefaultSeeds();
  }
}

function writeLocal(maps: GridMapDocument[]): void {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(maps, null, 2), 'utf-8');
  } catch {
    // Ignore read-only filesystem on serverless
  }
}

export class GridMapStore {
  private seededPromise: Promise<void> | null = null;

  private async ensureSeeded(): Promise<void> {
    if (!isSupabaseEnabled) return;
    if (!this.seededPromise) {
      this.seededPromise = (async () => {
        try {
          const rows = await sbFetch<Array<{ id: string }>>('plts_grid_maps', '?select=id');
          const existingIds = new Set((rows || []).map((r) => r.id));
          for (const seed of buildAllDefaultSeeds()) {
            if (!existingIds.has(seed.id)) {
              await sbFetch('plts_grid_maps', '', {
                method: 'POST',
                body: JSON.stringify({
                  id: seed.id,
                  name: seed.name,
                  subtitle: seed.subtitle,
                  category: seed.category,
                  is_default: seed.isDefault,
                  data: seed.data,
                  created_at: seed.createdAt,
                  updated_at: seed.updatedAt,
                }),
              });
            }
          }
        } catch (err) {
          this.seededPromise = null;
          throw err;
        }
      })();
    }
    await this.seededPromise;
  }

  getStorageType(): 'supabase' | 'local' {
    return isSupabaseEnabled ? 'supabase' : 'local';
  }

  async listMaps(): Promise<GridMapDocument[]> {
    if (isSupabaseEnabled) {
      await this.ensureSeeded();
      const rows = await sbFetch<SbGridMapRow[]>(
        'plts_grid_maps',
        '?order=is_default.desc,created_at.asc'
      );
      return rows.map(mapSbRow);
    }
    return readLocal();
  }

  async createMap(input: {
    name: string;
    subtitle?: string;
    category?: string;
    data: GridMapPayload;
  }): Promise<GridMapDocument> {
    const now = new Date().toISOString();
    const slug = input.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 32);
    const id = `${slug || 'grid-map'}-${crypto.randomBytes(3).toString('hex')}`;
    const doc: GridMapDocument = {
      id,
      name: input.name.trim(),
      subtitle: (input.subtitle || '').trim(),
      category: (input.category || 'Electrical').trim(),
      isDefault: false,
      data: input.data,
      createdAt: now,
      updatedAt: now,
    };

    if (isSupabaseEnabled) {
      await this.ensureSeeded();
      const rows = await sbFetch<SbGridMapRow[]>('plts_grid_maps', '', {
        method: 'POST',
        body: JSON.stringify({
          id: doc.id,
          name: doc.name,
          subtitle: doc.subtitle,
          category: doc.category,
          is_default: doc.isDefault,
          data: doc.data,
          created_at: doc.createdAt,
          updated_at: doc.updatedAt,
        }),
      });
      return mapSbRow(rows[0]);
    }

    const maps = readLocal();
    maps.push(doc);
    writeLocal(maps);
    return doc;
  }

  async updateMap(
    id: string,
    patch: {
      name?: string;
      subtitle?: string;
      category?: string;
      data?: GridMapPayload;
    }
  ): Promise<GridMapDocument | null> {
    const now = new Date().toISOString();
    if (isSupabaseEnabled) {
      await this.ensureSeeded();
      const body: Record<string, unknown> = { updated_at: now };
      if (patch.name !== undefined) body.name = patch.name.trim();
      if (patch.subtitle !== undefined) body.subtitle = patch.subtitle.trim();
      if (patch.category !== undefined) body.category = patch.category.trim();
      if (patch.data !== undefined) body.data = patch.data;

      const rows = await sbFetch<SbGridMapRow[]>(
        'plts_grid_maps',
        `?id=eq.${encodeURIComponent(id)}`,
        {
          method: 'PATCH',
          body: JSON.stringify(body),
        }
      );
      return rows[0] ? mapSbRow(rows[0]) : null;
    }

    const maps = readLocal();
    const idx = maps.findIndex((m) => m.id === id);
    if (idx === -1) return null;
    maps[idx] = {
      ...maps[idx],
      name: patch.name !== undefined ? patch.name.trim() : maps[idx].name,
      subtitle: patch.subtitle !== undefined ? patch.subtitle.trim() : maps[idx].subtitle,
      category: patch.category !== undefined ? patch.category.trim() : maps[idx].category,
      data: patch.data !== undefined ? patch.data : maps[idx].data,
      updatedAt: now,
    };
    writeLocal(maps);
    return maps[idx];
  }

  async deleteMap(id: string): Promise<boolean> {
    if (isSupabaseEnabled) {
      await this.ensureSeeded();
      const rows = await sbFetch<SbGridMapRow[]>(
        'plts_grid_maps',
        `?id=eq.${encodeURIComponent(id)}`,
        { method: 'DELETE' }
      );
      return rows.length > 0;
    }
    const maps = readLocal();
    const before = maps.length;
    const next = maps.filter((m) => m.id !== id);
    if (next.length === before) return false;
    writeLocal(next);
    return true;
  }

  async resetDefaultMap(id: string): Promise<GridMapDocument | null> {
    const seed = buildAllDefaultSeeds().find((s) => s.id === id);
    if (!seed) return null;
    return this.updateMap(id, {
      name: seed.name,
      subtitle: seed.subtitle,
      category: seed.category,
      data: seed.data,
    });
  }
}
