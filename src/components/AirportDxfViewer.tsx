import React, { useMemo, useRef, useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  MapPin,
  Layers,
  Activity,
  Eye,
  EyeOff,
  Compass,
  Info,
  X,
  Download,
  FileText,
} from 'lucide-react';
import { AIRPORT_DXF_DATA, type DxfPolyline } from './airportDxfData';
import type { OverviewResponse } from '../types';

interface AirportDxfViewerProps {
  overview: OverviewResponse | null;
  liveOverlay: boolean;
}

interface CableLayerMeta {
  id: string;
  code: string;
  label: string;
  description: string;
  stroke: string;
  dashed: boolean;
}

const CABLE_LAYERS: CableLayerMeta[] = [
  {
    id: '15_CABLE_LV_FEEDER',
    code: '15_LV_FEEDER',
    label: 'Power LV Feeder',
    description: 'Kabel Power Tanah & Distribusi Bangunan Utama (Eksisting)',
    stroke: '#ef4444',
    dashed: true,
  },
  {
    id: '16_CABLE_HOUSING_PJU',
    code: '16_HOUSING_PJU',
    label: 'Perumahan & PJU',
    description: 'Kabel Distribusi Rumah Dinas (R1–R7), Pos Jaga (B8) & 4× PJU',
    stroke: '#10b981',
    dashed: true,
  },
  {
    id: '17_CABLE_FLOODLIGHT',
    code: '17_FLOODLIGHT',
    label: 'Floodlight Apron',
    description: 'Kabel 4× Floodlight Apron (@15 m, stop FL4)',
    stroke: '#06b6d4',
    dashed: true,
  },
  {
    id: '18_CABLE_FL2XCY_C1',
    code: '18_FL2XCY_C1',
    label: 'FL2XCY Circuit 1',
    description: 'Sirkuit 1 REL Stasiun Ganjil (26 unit) + Threshold/End',
    stroke: '#f59e0b',
    dashed: false,
  },
  {
    id: '19_CABLE_FL2XCY_C2',
    code: '19_FL2XCY_C2',
    label: 'FL2XCY Circuit 2',
    description: 'Sirkuit 2 REL Stasiun Genap (24 unit) + Threshold/End',
    stroke: '#a855f7',
    dashed: false,
  },
  {
    id: '20_CABLE_FL2XCY_PAPI_TWY',
    code: '20_PAPI_TWY',
    label: 'PAPI 21/03, TWY & Apron',
    description: 'FL2XCY PAPI (8 box), Taxiway (11), Apron (13) & MH-1/MH-2',
    stroke: '#3b82f6',
    dashed: false,
  },
];

const CABLE_META_MAP = new Map(CABLE_LAYERS.map((l) => [l.id, l]));

const BUILDING_INFO: Record<string, { name: string; dim: string; note: string }> = {
  B1: { name: 'Gedung Terminal Penumpang', dim: '~34 × 30 m', note: 'Beban utama LV Feeder dari Powerhouse (B5a)' },
  B2: { name: 'Gedung PKP-PK', dim: '~32 × 22 m', note: 'Fasilitas pemadam kebakaran bandara + area Rumah Pompa' },
  RP: { name: 'Rumah Pompa', dim: '4 × 4 m', note: 'Berada di dalam area Gedung PKP-PK (B2)' },
  B3: { name: 'Gedung Kantor Administrasi', dim: '~21 × 21 m', note: 'Kantor operasional bandara, suplai LV Feeder' },
  ROB: { name: 'ROB Tower (Menara)', dim: '4 × 4 m', note: 'Menara kontrol / komunikasi (~10 m belakang B3)' },
  B4: { name: 'PV Array PLTS (6×36 = 216 Modul)', dim: '18+18, 2-2-2, Timur', note: 'Array panel surya utama menghadap Timur menuju Rumah PLTS (B5b)' },
  B5a: { name: 'Powerhouse / PH (80%)', dim: '~15 × 21 m', note: 'Pusat MDP, COS 1/2, CCR AGL, & distribusi seluruh sisi udara/darat' },
  B5b: { name: 'Rumah PLTS (20%)', dim: '~15 × 5 m', note: 'Inverter Hybrid Deye SUN-20K 3-Fasa + Bank Baterai Lithium 200Ah' },
  R1: { name: 'Rumah Dinas Tipe 36 (Unit 1)', dim: '6 × 6 m', note: 'Suplai kabel distribusi 16_CABLE_HOUSING_PJU' },
  R2: { name: 'Rumah Dinas Tipe 36 (Unit 2)', dim: '6 × 6 m', note: 'Suplai kabel distribusi 16_CABLE_HOUSING_PJU' },
  R3: { name: 'Rumah Dinas Tipe 57 (Unit 3)', dim: '6 × 9.5 m', note: 'Suplai kabel distribusi 16_CABLE_HOUSING_PJU' },
  R4: { name: 'Rumah Dinas Tipe 57 (Unit 4)', dim: '6 × 9.5 m', note: 'Suplai kabel distribusi 16_CABLE_HOUSING_PJU' },
  R5: { name: 'Rumah Dinas Tipe 57 (Unit 5)', dim: '6 × 9.5 m', note: 'Suplai kabel distribusi 16_CABLE_HOUSING_PJU' },
  R6: { name: 'Rumah Dinas Tipe 57 (Unit 6)', dim: '6 × 9.5 m', note: 'Suplai kabel distribusi 16_CABLE_HOUSING_PJU' },
  R7: { name: 'Rumah Dinas Tipe 57 (Unit 7)', dim: '6 × 9.5 m', note: 'Suplai kabel distribusi 16_CABLE_HOUSING_PJU' },
  B8: { name: 'Pos Jaga (Gerbang Masuk)', dim: '4 × 4 m', note: 'Ujung jalur distribusi Perumahan & PJU' },
  'MH-1': { name: 'Manhole / JB AGL 1 (Barat)', dim: 'Junction Box AGL', note: 'Titik percabangan jalur FL2XCY Circuit 1, TWY & PAPI sisi Barat' },
  'MH-2': { name: 'Manhole / JB AGL 2 (Timur)', dim: 'Junction Box AGL', note: 'Titik percabangan jalur FL2XCY Circuit 2, Floodlight & Apron Timur' },
  'PJU-1': { name: 'Tiang PJU-1', dim: 'Penerangan Jalan', note: 'Jalur 16_CABLE_HOUSING_PJU area perumahan' },
  'PJU-2': { name: 'Tiang PJU-2', dim: 'Penerangan Jalan', note: 'Jalur 16_CABLE_HOUSING_PJU akses Powerhouse' },
  'PJU-3': { name: 'Tiang PJU-3', dim: 'Penerangan Jalan', note: 'Jalur 16_CABLE_HOUSING_PJU sisi kantor/ROB' },
  'PJU-4': { name: 'Tiang PJU-4', dim: 'Penerangan Jalan', note: 'Jalur 16_CABLE_HOUSING_PJU sisi barat kantor' },
};

type ViewPreset = 'east' | 'full';

interface ViewBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

const FULL_VB: ViewBox = {
  x: -35,
  y: -25,
  w: AIRPORT_DXF_DATA.bounds.width + 70,
  h: AIRPORT_DXF_DATA.bounds.height + 50,
};

const EAST_VB: ViewBox = {
  x: 1445,
  y: 120,
  w: 360,
  h: 405,
};

function ptsToPath(pts: [number, number][], closed: boolean): string {
  if (pts.length === 0) return '';
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    d += ` L ${pts[i][0]} ${pts[i][1]}`;
  }
  if (closed) d += ' Z';
  return d;
}

export const AirportDxfViewer: React.FC<AirportDxfViewerProps> = ({ overview, liveOverlay }) => {
  const [preset, setPreset] = useState<ViewPreset>('east');
  const [vb, setVb] = useState<ViewBox>(EAST_VB);
  const [activeLayers, setActiveLayers] = useState<string[]>([]);
  const [showAgl, setShowAgl] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showPerimeter, setShowPerimeter] = useState(true);
  const [animateCables, setAnimateCables] = useState(true);
  const [cursorMeters, setCursorMeters] = useState<{ x: number; y: number } | null>(null);
  const [selectedInfo, setSelectedInfo] = useState<{
    title: string;
    badge: string;
    detail: string;
    extra?: string;
    color: string;
  } | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const panRef = useRef<{
    startClientX: number;
    startClientY: number;
    origVb: ViewBox;
  } | null>(null);
  const [isPanning, setIsPanning] = useState(false);

  const applyPreset = (next: ViewPreset) => {
    setPreset(next);
    setVb(next === 'east' ? EAST_VB : FULL_VB);
  };

  const toggleLayer = (layerId: string) => {
    setActiveLayers((prev) =>
      prev.includes(layerId) ? prev.filter((id) => id !== layerId) : [...prev, layerId]
    );
  };

  const isCableActive = (layerId: string) =>
    activeLayers.length === 0 || activeLayers.includes(layerId);

  // Adaptive stroke & font scale based on current viewBox width (in meters)
  const unitScale = useMemo(() => {
    // At East Zone (w ≈ 360m), unit ≈ 1; at Full Airport (w ≈ 1946m), unit ≈ 5.4
    return Math.max(0.25, vb.w / 360);
  }, [vb.w]);

  const zoomAt = (factor: number, cx?: number, cy?: number) => {
    setVb((prev) => {
      const nextW = Math.max(70, Math.min(FULL_VB.w * 1.15, prev.w * factor));
      const nextH = (nextW / prev.w) * prev.h;
      const focusX = cx ?? prev.x + prev.w / 2;
      const focusY = cy ?? prev.y + prev.h / 2;
      const ratioX = (focusX - prev.x) / prev.w;
      const ratioY = (focusY - prev.y) / prev.h;
      return {
        x: focusX - ratioX * nextW,
        y: focusY - ratioY * nextH,
        w: nextW,
        h: nextH,
      };
    });
  };

  const clientToSvg = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const x = vb.x + ((clientX - rect.left) / rect.width) * vb.w;
    const y = vb.y + ((clientY - rect.top) / rect.height) * vb.h;
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    (e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId);
    panRef.current = {
      startClientX: e.clientX,
      startClientY: e.clientY,
      origVb: vb,
    };
    setIsPanning(true);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (svg) {
      const pt = clientToSvg(e.clientX, e.clientY);
      if (pt) {
        const realY = AIRPORT_DXF_DATA.bounds.maxY - pt.y;
        setCursorMeters({ x: pt.x, y: realY });
      }
    }

    if (!panRef.current || !svg) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const dxPx = e.clientX - panRef.current.startClientX;
    const dyPx = e.clientY - panRef.current.startClientY;
    const dx = (dxPx / rect.width) * panRef.current.origVb.w;
    const dy = (dyPx / rect.height) * panRef.current.origVb.h;
    setVb({
      ...panRef.current.origVb,
      x: panRef.current.origVb.x - dx,
      y: panRef.current.origVb.y - dy,
    });
  };

  const handlePointerUp = () => {
    panRef.current = null;
    setIsPanning(false);
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const pt = clientToSvg(e.clientX, e.clientY);
    const factor = e.deltaY > 0 ? 1.18 : 0.85;
    zoomAt(factor, pt?.x, pt?.y);
  };

  // Group polylines into infrastructure vs cables for crisp layering
  const { infraPolys, cablePolys } = useMemo(() => {
    const infra: DxfPolyline[] = [];
    const cables: DxfPolyline[] = [];
    for (const pl of AIRPORT_DXF_DATA.polylines) {
      if (CABLE_META_MAP.has(pl.layer)) {
        cables.push(pl);
      } else {
        infra.push(pl);
      }
    }
    return { infraPolys: infra, cablePolys: cables };
  }, []);

  // Dynamic scale bar length (meters)
  const scaleBarMeters = useMemo(() => {
    const approx = vb.w * 0.14;
    const steps = [10, 20, 50, 100, 200, 400];
    return steps.find((s) => s >= approx) ?? 400;
  }, [vb.w]);

  const handleSelectCable = (pl: DxfPolyline, e: React.MouseEvent) => {
    e.stopPropagation();
    const meta = CABLE_META_MAP.get(pl.layer);
    if (!meta) return;
    const totalM = AIRPORT_DXF_DATA.cableLengthsM[pl.layer] ?? pl.lengthM;
    setSelectedInfo({
      title: meta.label,
      badge: meta.code,
      detail: meta.description,
      extra: `Segmen ini: ${pl.lengthM.toLocaleString('id-ID')} m • Total layer: ${totalM.toLocaleString('id-ID')} m`,
      color: meta.stroke,
    });
  };

  const handleSelectBuilding = (code: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const info = BUILDING_INFO[code];
    if (!info) return;
    setSelectedInfo({
      title: `${code} — ${info.name}`,
      badge: info.dim,
      detail: info.note,
      color: 'var(--c-primary)',
    });
  };

  return (
    <div className="flex flex-col">
      {/* DXF Top Toolbar: View Presets, Zoom Controls & Visibility Toggles */}
      <div
        className="px-4 py-2.5 border-b flex flex-wrap items-center justify-between gap-2.5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        {/* View Presets */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className="text-[10.5px] font-bold uppercase tracking-wider mr-1 inline-flex items-center gap-1"
            style={{ color: 'var(--text-muted)' }}
          >
            <Compass className="h-3.5 w-3.5" />
            Tampilan DXF 1:1:
          </span>
          <button
            type="button"
            onClick={() => applyPreset('east')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors"
            style={{
              backgroundColor: preset === 'east' ? 'var(--c-primary)' : 'var(--bg-surface)',
              borderColor: preset === 'east' ? 'var(--c-primary)' : 'var(--border-hairline)',
              color: preset === 'east' ? '#ffffff' : 'var(--text-secondary)',
            }}
          >
            <MapPin className="h-3 w-3" />
            Detail Zona Timur (1:1750)
          </button>
          <button
            type="button"
            onClick={() => applyPreset('full')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors"
            style={{
              backgroundColor: preset === 'full' ? 'var(--c-primary)' : 'var(--bg-surface)',
              borderColor: preset === 'full' ? 'var(--c-primary)' : 'var(--border-hairline)',
              color: preset === 'full' ? '#ffffff' : 'var(--text-secondary)',
            }}
          >
            <Maximize2 className="h-3 w-3" />
            Peta Keseluruhan RWY 03/21 (1:6500)
          </button>
        </div>

        {/* Layer Visibility & Zoom */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowAgl((v) => !v)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-medium cursor-pointer ui-hover-surface"
            style={{
              backgroundColor: showAgl ? 'var(--c-primary-bg)' : 'var(--bg-surface)',
              borderColor: showAgl ? 'var(--c-primary)' : 'var(--border-hairline)',
              color: showAgl ? 'var(--c-primary)' : 'var(--text-muted)',
            }}
          >
            {showAgl ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            AGL (122)
          </button>
          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-medium cursor-pointer ui-hover-surface"
            style={{
              backgroundColor: showLabels ? 'var(--c-primary-bg)' : 'var(--bg-surface)',
              borderColor: showLabels ? 'var(--c-primary)' : 'var(--border-hairline)',
              color: showLabels ? 'var(--c-primary)' : 'var(--text-muted)',
            }}
          >
            Label
          </button>
          <button
            type="button"
            onClick={() => setShowPerimeter((v) => !v)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-medium cursor-pointer ui-hover-surface"
            style={{
              backgroundColor: showPerimeter ? 'var(--c-primary-bg)' : 'var(--bg-surface)',
              borderColor: showPerimeter ? 'var(--c-primary)' : 'var(--border-hairline)',
              color: showPerimeter ? 'var(--c-primary)' : 'var(--text-muted)',
            }}
          >
            Pagar/Pantai
          </button>
          <button
            type="button"
            onClick={() => setAnimateCables((v) => !v)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-medium cursor-pointer ui-hover-surface"
            style={{
              backgroundColor: animateCables ? 'var(--c-success-bg)' : 'var(--bg-surface)',
              borderColor: animateCables ? 'var(--c-success)' : 'var(--border-hairline)',
              color: animateCables ? 'var(--c-success)' : 'var(--text-muted)',
            }}
          >
            <Activity className="h-3 w-3" />
            Aliran
          </button>

          <div
            className="h-4 w-px mx-0.5 hidden sm:block"
            style={{ backgroundColor: 'var(--border-hairline)' }}
          />

          <button
            type="button"
            onClick={() => zoomAt(1.28)}
            className="p-1.5 rounded-lg border cursor-pointer ui-hover-surface"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
            aria-label="Perkecil"
            title="Perkecil"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => zoomAt(0.76)}
            className="p-1.5 rounded-lg border cursor-pointer ui-hover-surface"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
            aria-label="Perbesar"
            title="Perbesar"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>

          <div
            className="h-4 w-px mx-0.5 hidden sm:block"
            style={{ backgroundColor: 'var(--border-hairline)' }}
          />

          <a
            href="/cad/miangas_panel_listrik_AFL.dxf"
            download="miangas_panel_listrik_AFL.dxf"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ui-hover-surface"
            style={{
              backgroundColor: 'var(--c-primary-bg)',
              borderColor: 'var(--c-primary)',
              color: 'var(--c-primary)',
            }}
            title="Unduh file AutoCAD DXF (2 Lembar Standar Kemenhub / UPBU Melonguane)"
          >
            <Download className="h-3 w-3" />
            DXF
          </a>
          <a
            href="/cad/miangas_panel_listrik_AFL.pdf"
            download="miangas_panel_listrik_AFL.pdf"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ui-hover-surface"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
            title="Unduh file PDF A3 (2 Lembar Sisi Udara & Sisi Darat)"
          >
            <FileText className="h-3 w-3" />
            PDF
          </a>
        </div>
      </div>

      {/* 6 DXF Cable Layer Filter Bar with Real Meter Lengths */}
      <div
        className="px-4 py-2.5 border-b flex flex-wrap items-center gap-1.5"
        style={{
          backgroundColor: 'var(--bg-subtle)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <span
          className="text-[10.5px] font-bold uppercase tracking-wider mr-1 inline-flex items-center gap-1"
          style={{ color: 'var(--text-muted)' }}
        >
          <Layers className="h-3.5 w-3.5" />
          6 Layer Kabel DXF:
        </span>
        <button
          type="button"
          onClick={() => setActiveLayers([])}
          className="px-2.5 py-1 rounded-full border text-[11px] font-semibold cursor-pointer transition-colors"
          style={{
            backgroundColor: activeLayers.length === 0 ? 'var(--c-primary)' : 'var(--bg-surface)',
            borderColor: activeLayers.length === 0 ? 'var(--c-primary)' : 'var(--border-hairline)',
            color: activeLayers.length === 0 ? '#ffffff' : 'var(--text-secondary)',
          }}
        >
          Semua Layer
        </button>
        {CABLE_LAYERS.map((layer) => {
          const isOn = activeLayers.includes(layer.id);
          const meters = AIRPORT_DXF_DATA.cableLengthsM[layer.id] ?? 0;
          return (
            <button
              key={layer.id}
              type="button"
              onClick={() => toggleLayer(layer.id)}
              title={`${layer.code} — ${layer.description} (${meters.toLocaleString('id-ID')} m)`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-semibold cursor-pointer transition-colors ui-hover-surface"
              style={{
                backgroundColor: isOn ? 'var(--bg-surface)' : 'var(--bg-surface)',
                borderColor: isOn ? layer.stroke : 'var(--border-hairline)',
                boxShadow: isOn ? `0 0 0 1px ${layer.stroke}` : undefined,
                color: isOn ? 'var(--text-primary)' : 'var(--text-secondary)',
              }}
            >
              <span
                className="inline-block w-3.5 h-0"
                style={{
                  borderTopWidth: '2.5px',
                  borderTopStyle: layer.dashed ? 'dashed' : 'solid',
                  borderTopColor: layer.stroke,
                }}
              />
              <span>{layer.label}</span>
              <span className="text-[10px] font-data opacity-75">
                {meters >= 1000 ? `${(meters / 1000).toFixed(2)}km` : `${Math.round(meters)}m`}
              </span>
            </button>
          );
        })}
      </div>

      {/* Interactive 1:1 Vector DXF Viewport */}
      <div
        className="relative w-full overflow-hidden"
        style={{
          height: 'min(72vh, 660px)',
          minHeight: '420px',
          backgroundColor: 'var(--bg-canvas)',
        }}
      >
        <svg
          ref={svgRef}
          viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
          preserveAspectRatio="xMidYMid meet"
          className={`w-full h-full select-none touch-none ${
            isPanning ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          onClick={() => setSelectedInfo(null)}
        >
          {/* Layer 1: Infrastructure (Coastline, Perimeter, Access, Runway, Taxiway, Apron, Buildings) */}
          {infraPolys.map((pl, idx) => {
            if ((pl.layer === '08_COASTLINE' || pl.layer === '07_ZONE_BOUNDARY') && !showPerimeter) {
              return null;
            }
            const d = ptsToPath(pl.pts, pl.closed);
            if (!d) return null;

            if (pl.layer === '08_COASTLINE') {
              return (
                <path
                  key={`inf-${idx}`}
                  d={d}
                  fill="none"
                  stroke="#06b6d4"
                  strokeOpacity={0.45}
                  strokeWidth={1.1 * unitScale}
                  strokeDasharray={`${5 * unitScale} ${3 * unitScale}`}
                />
              );
            }

            if (pl.layer === '07_ZONE_BOUNDARY') {
              return (
                <path
                  key={`inf-${idx}`}
                  d={d}
                  fill="none"
                  stroke="#b91c1c"
                  strokeOpacity={0.55}
                  strokeWidth={1.1 * unitScale}
                  strokeDasharray={`${4 * unitScale} ${3 * unitScale}`}
                />
              );
            }

            if (pl.layer === '01_RUNWAY') {
              const isMainSurface = pl.closed && pl.lengthM > 500;
              return (
                <path
                  key={`inf-${idx}`}
                  d={d}
                  fill={isMainSurface ? 'color-mix(in srgb, var(--text-primary) 22%, var(--bg-surface))' : 'none'}
                  stroke={isMainSurface ? 'var(--text-secondary)' : 'var(--text-muted)'}
                  strokeOpacity={isMainSurface ? 0.75 : 0.45}
                  strokeWidth={(isMainSurface ? 1.2 : 0.7) * unitScale}
                />
              );
            }

            if (pl.layer === '02_TAXIWAY' || pl.layer === '03_APRON') {
              return (
                <path
                  key={`inf-${idx}`}
                  d={d}
                  fill="color-mix(in srgb, var(--text-primary) 13%, var(--bg-surface))"
                  stroke="var(--border-strong)"
                  strokeWidth={0.9 * unitScale}
                />
              );
            }

            if (pl.layer === '04_ACCESS_AIRSIDE' || pl.layer === '05_ACCESS_LANDSIDE') {
              return (
                <path
                  key={`inf-${idx}`}
                  d={d}
                  fill={pl.closed ? 'color-mix(in srgb, var(--bg-subtle) 65%, transparent)' : 'none'}
                  stroke="var(--border-strong)"
                  strokeOpacity={0.65}
                  strokeWidth={0.7 * unitScale}
                />
              );
            }

            if (pl.layer === '06_BUILDINGS_LANDSIDE') {
              // Color-code PV Array rows (B4: x > 1612 & y > 430 in flipped SVG coords) vs buildings
              const minX = Math.min(...pl.pts.map((p) => p[0]));
              const maxY = Math.max(...pl.pts.map((p) => p[1]));
              const isPvArray = minX > 1612 && maxY > 435;
              const isPowerhouse = minX > 1585 && minX < 1615 && maxY > 435 && maxY < 478;
              return (
                <path
                  key={`inf-${idx}`}
                  d={d}
                  fill={
                    isPvArray
                      ? 'color-mix(in srgb, var(--c-primary) 34%, var(--bg-surface))'
                      : isPowerhouse
                        ? 'color-mix(in srgb, var(--c-success) 26%, var(--bg-surface))'
                        : 'color-mix(in srgb, var(--c-primary-bg) 55%, var(--bg-surface))'
                  }
                  stroke={
                    isPvArray
                      ? 'var(--c-primary)'
                      : isPowerhouse
                        ? 'var(--c-success)'
                        : 'var(--border-strong)'
                  }
                  strokeWidth={0.9 * unitScale}
                />
              );
            }

            return (
              <path
                key={`inf-${idx}`}
                d={d}
                fill="none"
                stroke="var(--border-strong)"
                strokeWidth={0.7 * unitScale}
              />
            );
          })}

          {/* Layer 2: 6 DXF Electrical Cable Layers (Exact 1:1 Routes) */}
          {cablePolys.map((pl, idx) => {
            const meta = CABLE_META_MAP.get(pl.layer);
            if (!meta) return null;
            const d = ptsToPath(pl.pts, pl.closed);
            const on = isCableActive(pl.layer);
            const sw = (on ? 1.85 : 1.0) * unitScale;

            return (
              <g
                key={`cab-${idx}`}
                opacity={on ? 0.96 : 0.12}
                className="cursor-pointer"
                onClick={(e) => handleSelectCable(pl, e)}
              >
                {/* Wide transparent hit target for easy clicking */}
                <path d={d} fill="none" stroke="transparent" strokeWidth={8 * unitScale} />
                {/* Base cable line */}
                <path
                  d={d}
                  fill="none"
                  stroke={meta.stroke}
                  strokeWidth={sw}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={meta.dashed ? `${4.5 * unitScale} ${3 * unitScale}` : undefined}
                  strokeOpacity={animateCables && on ? 0.42 : 0.92}
                />
                {/* Animated flow overlay */}
                {animateCables && on && (
                  <path
                    d={d}
                    fill="none"
                    stroke={meta.stroke}
                    strokeWidth={sw}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={`${5 * unitScale} ${7 * unitScale}`}
                    className="flow-forward"
                  />
                )}
              </g>
            );
          })}

          {/* Layer 3: Exact AGL Lamps & PJU Circles (130 units) */}
          {showAgl &&
            AIRPORT_DXF_DATA.circles.map((c, idx) => {
              let fill = '#3b82f6';
              let stroke = 'var(--bg-surface)';
              let cableLayer = '20_CABLE_FL2XCY_PAPI_TWY';
              let isSquare = false;

              if (c.layer === '10_AGL_RWY_C1') {
                fill = '#f59e0b';
                cableLayer = '18_CABLE_FL2XCY_C1';
              } else if (c.layer === '11_AGL_RWY_C2') {
                fill = '#a855f7';
                cableLayer = '19_CABLE_FL2XCY_C2';
              } else if (c.layer === '12_AGL_THR_END_RTIL') {
                cableLayer = '18_CABLE_FL2XCY_C1';
                if (c.color === '3') fill = '#10b981'; // Threshold green
                else if (c.color === '1') fill = '#ef4444'; // End light red
                else if (c.color === '7') {
                  fill = '#ffffff';
                  stroke = '#334155';
                } else {
                  fill = '#f59e0b';
                }
              } else if (c.layer === '13_AGL_TWY_APRON') {
                fill = '#3b82f6';
                cableLayer = '20_CABLE_FL2XCY_PAPI_TWY';
              } else if (c.layer === '14_AGL_PAPI_FLOOD') {
                if (c.color === '1') {
                  fill = '#ef4444';
                  isSquare = true;
                  cableLayer = '20_CABLE_FL2XCY_PAPI_TWY';
                } else {
                  fill = '#06b6d4';
                  cableLayer = '17_CABLE_FLOODLIGHT';
                }
              } else if (c.layer === '16_CABLE_HOUSING_PJU') {
                fill = '#10b981';
                cableLayer = '16_CABLE_HOUSING_PJU';
              }

              const on = isCableActive(cableLayer);
              const r = Math.max(c.r, 1.35 * unitScale);

              if (isSquare) {
                return (
                  <rect
                    key={`agl-${idx}`}
                    x={c.x - r}
                    y={c.y - r}
                    width={r * 2}
                    height={r * 2}
                    rx={0.3 * unitScale}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={0.35 * unitScale}
                    opacity={on ? 0.95 : 0.14}
                  />
                );
              }
              return (
                <circle
                  key={`agl-${idx}`}
                  cx={c.x}
                  cy={c.y}
                  r={r}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={0.4 * unitScale}
                  opacity={on ? 0.95 : 0.14}
                />
              );
            })}

          {/* Layer 4: DXF Text Labels (Interactive Building Codes, MH-1/2, PJU-1..4, RWY 03/21) */}
          {showLabels &&
            AIRPORT_DXF_DATA.texts.map((tx, idx) => {
              const isRunwayNum = tx.layer === '01_RUNWAY';
              const isMh = tx.text.startsWith('MH-');
              const isPju = tx.text.startsWith('PJU-');
              const isKnown = Boolean(BUILDING_INFO[tx.text]);
              // Hide tiny housing/PJU labels when zoomed all the way out to full runway
              if (!isRunwayNum && vb.w > 1100 && (isPju || tx.text.startsWith('R') || tx.text === 'RP')) {
                return null;
              }
              const fontSize = isRunwayNum
                ? Math.max(9, tx.h * 0.95)
                : Math.max(3.1, Math.min(tx.h * 1.15, 5.2) * Math.max(0.85, unitScale * 0.9));

              return (
                <g
                  key={`txt-${idx}`}
                  className={isKnown ? 'cursor-pointer' : 'pointer-events-none'}
                  onClick={(e) => isKnown && handleSelectBuilding(tx.text, e)}
                >
                  <text
                    x={tx.x}
                    y={tx.y}
                    fontSize={fontSize}
                    fontWeight={isRunwayNum ? 800 : 700}
                    fill={
                      isRunwayNum
                        ? 'var(--text-primary)'
                        : isMh
                          ? '#2563eb'
                          : isPju
                            ? '#059669'
                            : 'var(--text-primary)'
                    }
                    stroke="var(--bg-canvas)"
                    strokeWidth={fontSize * 0.28}
                    paintOrder="stroke"
                    textAnchor="middle"
                    dominantBaseline="central"
                  >
                    {tx.text}
                  </text>
                </g>
              );
            })}
        </svg>

        {/* Floating Live DeyeCloud Telemetry Pill (B4 PV / B5b PLTS / B5a Powerhouse) */}
        {liveOverlay && overview && (
          <div
            className="absolute top-3 left-3 rounded-xl border px-3 py-2 shadow-sm backdrop-blur-xs pointer-events-none hidden sm:flex items-center gap-3 text-[11px]"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--bg-surface) 90%, transparent)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: 'var(--c-warning-text)' }}>
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--c-warning)' }} />
              B4 PV: <span className="font-data font-bold">{overview.summary.generationPowerW} W</span>
            </span>
            <span style={{ color: 'var(--border-strong)' }}>•</span>
            <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: 'var(--c-primary)' }}>
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--c-primary)' }} />
              B5b PLTS: <span className="font-data font-bold">SOC {overview.summary.batterySoc}%</span>
            </span>
            <span style={{ color: 'var(--border-strong)' }}>•</span>
            <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: 'var(--c-success)' }}>
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--c-success)' }} />
              B5a MDP: <span className="font-data font-bold">{overview.summary.consumptionPowerW} W</span>
            </span>
          </div>
        )}

        {/* Selected Cable / Building Info Popover */}
        {selectedInfo && (
          <div
            className="absolute top-3 right-3 max-w-xs rounded-xl border p-3 shadow-lg fade-enter"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
              borderLeftWidth: '4px',
              borderLeftColor: selectedInfo.color,
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                  {selectedInfo.title}
                </div>
                <span
                  className="inline-block mt-0.5 text-[10px] font-data font-semibold px-1.5 py-0.5 rounded"
                  style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-muted)' }}
                >
                  {selectedInfo.badge}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedInfo(null)}
                className="p-0.5 rounded cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="text-[11px] leading-relaxed mt-1.5" style={{ color: 'var(--text-secondary)' }}>
              {selectedInfo.detail}
            </p>
            {selectedInfo.extra && (
              <div
                className="text-[10.5px] font-data font-semibold mt-1.5 pt-1.5 border-t"
                style={{ borderColor: 'var(--border-hairline)', color: 'var(--c-primary)' }}
              >
                {selectedInfo.extra}
              </div>
            )}
          </div>
        )}

        {/* Bottom Scale Bar, Cursor Coordinates (Meters) & Interaction Hint */}
        <div
          className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none"
        >
          <div
            className="px-2.5 py-1.5 rounded-lg border text-[10.5px] font-data flex items-center gap-2.5"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--bg-surface) 92%, transparent)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
          >
            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-1.5 border-b-2 border-x-2"
                style={{
                  width: `${Math.max(36, Math.min(110, (scaleBarMeters / vb.w) * 600))}px`,
                  borderColor: 'var(--text-primary)',
                }}
              />
              <strong style={{ color: 'var(--text-primary)' }}>{scaleBarMeters} m</strong>
            </span>
            {cursorMeters && (
              <span className="hidden sm:inline opacity-80">
                X: {cursorMeters.x.toFixed(1)}m · Y: {cursorMeters.y.toFixed(1)}m
              </span>
            )}
          </div>

          <div
            className="px-2.5 py-1 rounded-lg border text-[10.5px] inline-flex items-center gap-1.5"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--bg-surface) 92%, transparent)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-muted)',
            }}
          >
            <Info className="h-3 w-3 shrink-0" />
            <span>Geser untuk pan • Ctrl+Scroll / +/- untuk zoom • Klik kabel atau kode bangunan</span>
          </div>
        </div>
      </div>
    </div>
  );
};
