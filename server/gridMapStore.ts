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

export interface GridZone {
  id: string;
  label: string;
  tag?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  tone: GridTone;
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

function readLocal(): GridMapDocument[] {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      const seeded = [buildElectricalMainGridSeed()];
      writeLocal(seeded);
      return seeded;
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as GridMapDocument[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const seeded = [buildElectricalMainGridSeed()];
      writeLocal(seeded);
      return seeded;
    }
    return parsed;
  } catch {
    return [buildElectricalMainGridSeed()];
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
          const rows = await sbFetch<SbGridMapRow[]>('plts_grid_maps', '?select=id&limit=1');
          if (!rows || rows.length === 0) {
            const seed = buildElectricalMainGridSeed();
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
    if (id !== 'electrical-main-grid') return null;
    const seed = buildElectricalMainGridSeed();
    return this.updateMap(id, {
      name: seed.name,
      subtitle: seed.subtitle,
      category: seed.category,
      data: seed.data,
    });
  }
}
