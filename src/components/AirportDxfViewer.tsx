import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Plane,
  Building2,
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
import {
  AIRPORT_DXF_SHEETS,
  type DxfPolyline,
  type DxfSheetId,
} from './airportDxfData';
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
    id: '15_KABEL_LV_FEEDER',
    code: '15_LV_FEEDER',
    label: 'Power LV Feeder',
    description: 'Kabel Power Tanah & Distribusi Bangunan Utama (PLTS → PH → Terminal/Kantor/PKP-PK)',
    stroke: '#ef4444',
    dashed: true,
  },
  {
    id: '16_KABEL_HOUSING_PJU',
    code: '16_HOUSING_PJU',
    label: 'Perumahan & PJU',
    description: 'Kabel Distribusi Rumah Dinas (R1–R7), Pos Jaga (B8) & 4× PJU Sisi Darat',
    stroke: '#f97316',
    dashed: true,
  },
  {
    id: '17_KABEL_FLOODLIGHT',
    code: '17_FLOODLIGHT',
    label: 'Floodlight Apron',
    description: 'Kabel 4× Floodlight Apron (@15 m, FL1–FL4)',
    stroke: '#0ea5e9',
    dashed: true,
  },
  {
    id: '18_KABEL_RUNWAY_C1',
    code: '18_RUNWAY_C1',
    label: 'FL2XCY Circuit 1',
    description: 'Sirkuit 1 Runway Edge Lights (REL Ganjil, 26 unit) + Threshold/End',
    stroke: '#ef4444',
    dashed: false,
  },
  {
    id: '19_KABEL_RUNWAY_C2',
    code: '19_RUNWAY_C2',
    label: 'FL2XCY Circuit 2',
    description: 'Sirkuit 2 Runway Edge Lights (REL Genap, 24 unit) + Threshold/End',
    stroke: '#22c55e',
    dashed: false,
  },
  {
    id: '20_KABEL_PAPI_TWY_RTIL',
    code: '20_PAPI_TWY_RTIL',
    label: 'PAPI, TWY & RTIL',
    description: 'FL2XCY PAPI 03/21 (8 box), Taxiway (11), Apron (13), RTIL & MH-1/MH-2',
    stroke: '#3b82f6',
    dashed: false,
  },
];

const CABLE_META_MAP = new Map(CABLE_LAYERS.map((l) => [l.id, l]));

const AIRSIDE_CALLOUT_INFO: Record<string, { name: string; dim: string; note: string }> = {
  '1': { name: 'PAPI 03 (4 Box)', dim: 'Sisi Udara • RWY 03', note: 'Precision Approach Path Indicator ujung Runway 03 (4 unit box lampu)' },
  '2': { name: 'Runway Edge Lights (REL C1 & C2)', dim: '50 Unit • Sirkuit Ganjil/Genap', note: 'Lampu tepi landasan pacu dual-circuit FL2XCY (C1: 26 unit, C2: 24 unit)' },
  '3': { name: 'Power House / Panel CCR AGL (B5a)', dim: '~15 × 21 m', note: 'Pusat MDP, COS 1/2, CCR AGL & distribusi seluruh sisi udara/darat' },
  '4,5,6': { name: 'Threshold, End & RTIL', dim: '20 THR • 12 END • 4 RTIL', note: 'Runway Threshold Lights (hijau), Runway End Lights (merah) & RTIL' },
  '7': { name: 'Taxiway Edge Lights', dim: '11 Unit • Biru', note: 'Lampu tepi jalur taxiway penghubung runway menuju apron' },
  '8': { name: 'Apron Edge Lights', dim: '13 Unit • Biru', note: 'Lampu batas area parkir pesawat (apron)' },
  '9': { name: 'Apron Floodlight @15m', dim: '4 Unit (FL1–FL4)', note: 'Lampu sorot penerangan area apron dari jalur 17_KABEL_FLOODLIGHT' },
  '10': { name: 'Manhole / JB AGL (MH-1 & MH-2)', dim: 'Junction Box AGL', note: 'Titik percabangan jalur FL2XCY Circuit 1/2, TWY, PAPI & Apron' },
  '11': { name: 'PAPI 21 (4 Box)', dim: 'Sisi Udara • RWY 21', note: 'Precision Approach Path Indicator ujung Runway 21 (4 unit box lampu)' },
  '12': { name: 'Rumah PLTS & PV Array 20 kWp', dim: 'B5b + B4 (216 Modul)', note: 'Inverter Hybrid Deye SUN-20K 3-Fasa, Bank Baterai Lithium & Array PV' },
};

const LANDSIDE_CALLOUT_INFO: Record<string, { name: string; dim: string; note: string }> = {
  '1 (B1)': { name: 'Gedung Terminal Penumpang', dim: '~34 × 30 m', note: 'Beban utama LV Feeder dari Powerhouse (B5a)' },
  '2 (B2)': { name: 'Gedung PKP-PK', dim: '~32 × 22 m', note: 'Fasilitas pemadam kebakaran bandara + area Rumah Pompa' },
  '3 (RP)': { name: 'Rumah Pompa', dim: '4 × 4 m', note: 'Berada di dalam area Gedung PKP-PK (B2)' },
  '4 (B3)': { name: 'Gedung Kantor Administrasi', dim: '~21 × 21 m', note: 'Kantor operasional bandara, suplai LV Feeder' },
  '5 (ROB)': { name: 'ROB Tower (Menara)', dim: '4 × 4 m', note: 'Menara kontrol / komunikasi (~10 m belakang B3)' },
  '6 (B5a)': { name: 'Powerhouse / PH (80%)', dim: '~15 × 21 m', note: 'Pusat MDP, COS 1/2, CCR AGL & distribusi seluruh sisi udara/darat' },
  '7 (B5b)': { name: 'Rumah PLTS (20%)', dim: '~15 × 5 m', note: 'Inverter Hybrid Deye SUN-20K 3-Fasa + Bank Baterai Lithium 200Ah' },
  '8 (PV B4 - 216 MODUL)': { name: 'PV Array PLTS (6×36 = 216 Modul)', dim: '18+18, 2-2-2, Timur', note: 'Array panel surya utama menghadap Timur menuju Rumah PLTS (B5b)' },
  '9': { name: 'Rumah Dinas Tipe 36 (R1–R2)', dim: '2 Unit • 6 × 6 m', note: 'Suplai kabel distribusi 16_KABEL_HOUSING_PJU' },
  '10': { name: 'Rumah Dinas Tipe 57 (R3–R7)', dim: '5 Unit • 6 × 9.5 m', note: 'Suplai kabel distribusi 16_KABEL_HOUSING_PJU' },
  R1: { name: 'Rumah Dinas Tipe 36 (Unit 1)', dim: '6 × 6 m', note: 'Suplai kabel distribusi 16_KABEL_HOUSING_PJU' },
  R2: { name: 'Rumah Dinas Tipe 36 (Unit 2)', dim: '6 × 6 m', note: 'Suplai kabel distribusi 16_KABEL_HOUSING_PJU' },
  R3: { name: 'Rumah Dinas Tipe 57 (Unit 3)', dim: '6 × 9.5 m', note: 'Suplai kabel distribusi 16_KABEL_HOUSING_PJU' },
  R4: { name: 'Rumah Dinas Tipe 57 (Unit 4)', dim: '6 × 9.5 m', note: 'Suplai kabel distribusi 16_KABEL_HOUSING_PJU' },
  R5: { name: 'Rumah Dinas Tipe 57 (Unit 5)', dim: '6 × 9.5 m', note: 'Suplai kabel distribusi 16_KABEL_HOUSING_PJU' },
  R6: { name: 'Rumah Dinas Tipe 57 (Unit 6)', dim: '6 × 9.5 m', note: 'Suplai kabel distribusi 16_KABEL_HOUSING_PJU' },
  R7: { name: 'Rumah Dinas Tipe 57 (Unit 7)', dim: '6 × 9.5 m', note: 'Suplai kabel distribusi 16_KABEL_HOUSING_PJU' },
  '11 (B8)': { name: 'Pos Jaga (Gerbang Masuk)', dim: '4 × 4 m', note: 'Ujung jalur distribusi Perumahan & PJU' },
  '12 (PJU-1)': { name: 'Tiang PJU-1', dim: 'Penerangan Jalan', note: 'Jalur 16_KABEL_HOUSING_PJU area perumahan' },
  '12 (PJU-2)': { name: 'Tiang PJU-2', dim: 'Penerangan Jalan', note: 'Jalur 16_KABEL_HOUSING_PJU akses Powerhouse' },
  '12 (PJU-3)': { name: 'Tiang PJU-3', dim: 'Penerangan Jalan', note: 'Jalur 16_KABEL_HOUSING_PJU sisi kantor/ROB' },
  '12 (PJU-4)': { name: 'Tiang PJU-4', dim: 'Penerangan Jalan', note: 'Jalur 16_KABEL_HOUSING_PJU sisi barat kantor' },
  '13 (FL1-4)': { name: 'Apron Floodlight (FL1–FL4)', dim: '4 Unit @15m', note: 'Penerangan apron dari jalur 17_KABEL_FLOODLIGHT' },
  '14 (MH-1)': { name: 'Manhole / JB AGL 1 (Barat)', dim: 'Junction Box AGL', note: 'Titik percabangan jalur FL2XCY Circuit 1, TWY & PAPI sisi Barat' },
  '14 (MH-2)': { name: 'Manhole / JB AGL 2 (Timur)', dim: 'Junction Box AGL', note: 'Titik percabangan jalur FL2XCY Circuit 2, Floodlight & Apron Timur' },
};

interface ViewBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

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
  // Default terbuka di Sisi Udara (Airside) pas di tengah tanpa scroll
  const [sheetId, setSheetId] = useState<DxfSheetId>('airside');
  const [vb, setVb] = useState<ViewBox>(AIRPORT_DXF_SHEETS.airside.defaultViewBox);
  const [activeLayers, setActiveLayers] = useState<string[]>([]);
  const [showAgl, setShowAgl] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showPerimeter, setShowPerimeter] = useState(true);
  const [animateCables, setAnimateCables] = useState(true);
  const [cursorMeters, setCursorMeters] = useState<{ x: number; y: number } | null>(null);
  const [selectedCableIdx, setSelectedCableIdx] = useState<number | null>(null);
  const [selectedInfo, setSelectedInfo] = useState<{
    title: string;
    badge: string;
    detail: string;
    extra?: string;
    color: string;
  } | null>(null);

  const sheet = AIRPORT_DXF_SHEETS[sheetId];
  const defaultVb = sheet.defaultViewBox;
  const zoomPct = Math.round((defaultVb.w / vb.w) * 100);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [inView, setInView] = useState(true);
  const panRef = useRef<{
    startClientX: number;
    startClientY: number;
    origVb: ViewBox;
  } | null>(null);
  const [isPanning, setIsPanning] = useState(false);

  // Pause SVG cable animations whenever the map viewport scrolls off-screen
  useEffect(() => {
    const el = viewportRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: '80px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const switchSheet = (next: DxfSheetId) => {
    setSheetId(next);
    setVb(AIRPORT_DXF_SHEETS[next].defaultViewBox);
    setSelectedInfo(null);
    setSelectedCableIdx(null);
    setCursorMeters(null);
  };

  const resetView = () => {
    setVb(defaultVb);
  };

  const toggleLayer = (layerId: string) => {
    setActiveLayers((prev) =>
      prev.includes(layerId) ? prev.filter((id) => id !== layerId) : [...prev, layerId],
    );
  };

  const isCableActive = (layerId: string) =>
    activeLayers.length === 0 || activeLayers.includes(layerId);

  // Proportional pixel unit matched to Melonguane 1600px Grid Map canvas
  const px = useMemo(() => vb.w / 1600, [vb.w]);
  // Height-aware CAD line unit so square/tall sheets (Sisi Darat) don't shrink to sub-pixel hairlines
  const infraPx = useMemo(() => {
    const screenUnit = Math.max(vb.w / 1600, vb.h / 640);
    return sheetId === 'landside' ? screenUnit * 1.45 : screenUnit * 1.15;
  }, [vb.w, vb.h, sheetId]);

  const zoomAt = (factor: number, cx?: number, cy?: number) => {
    setVb((prev) => {
      const minW = sheetId === 'landside' ? 35 : 90;
      const maxW = defaultVb.w * 1.4;
      const nextW = Math.max(minW, Math.min(maxW, prev.w * factor));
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
    // Account for preserveAspectRatio="xMidYMid meet" letterboxing
    const scale = Math.min(rect.width / vb.w, rect.height / vb.h);
    const renderedW = vb.w * scale;
    const renderedH = vb.h * scale;
    const offsetX = (rect.width - renderedW) / 2;
    const offsetY = (rect.height - renderedH) / 2;
    const x = vb.x + (clientX - rect.left - offsetX) / scale;
    const y = vb.y + (clientY - rect.top - offsetY) / scale;
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    // On mobile touch at Fit zoom (<=100%), let vertical page scroll work naturally
    if (e.pointerType === 'touch' && zoomPct <= 100) return;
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
        const realY = sheet.bounds.maxY - pt.y;
        setCursorMeters({ x: pt.x, y: realY });
      }
    }

    if (!panRef.current || !svg) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const scale = Math.min(rect.width / panRef.current.origVb.w, rect.height / panRef.current.origVb.h);
    const dx = (e.clientX - panRef.current.startClientX) / scale;
    const dy = (e.clientY - panRef.current.startClientY) / scale;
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

  // Group polylines into infrastructure, cables, AGL vector shapes, and callout leaders
  const { infraPolys, cablePolys, aglPolys, calloutPolys } = useMemo(() => {
    const infra: DxfPolyline[] = [];
    const cables: DxfPolyline[] = [];
    const agl: DxfPolyline[] = [];
    const callouts: DxfPolyline[] = [];
    for (const pl of sheet.polylines) {
      if (CABLE_META_MAP.has(pl.layer)) {
        cables.push(pl);
      } else if (pl.layer === '13_AGL_TWY_APRON' || pl.layer === '14_AGL_PAPI_FLOOD') {
        agl.push(pl);
      } else if (pl.layer === '00_CALLOUT_NOMOR') {
        callouts.push(pl);
      } else {
        infra.push(pl);
      }
    }
    return { infraPolys: infra, cablePolys: cables, aglPolys: agl, calloutPolys: callouts };
  }, [sheet]);

  const { aglCircles, calloutCircles } = useMemo(() => {
    const agl = [];
    const callouts = [];
    for (const c of sheet.circles) {
      if (c.layer === '00_CALLOUT_NOMOR') callouts.push(c);
      else agl.push(c);
    }
    return { aglCircles: agl, calloutCircles: callouts };
  }, [sheet]);

  // Deduplicate PAPI boxes & Floodlight fixtures from 14_AGL_PAPI_FLOOD polylines into crisp Melonguane icons
  const { papiPoints, floodlightPoints } = useMemo(() => {
    const papis: { x: number; y: number }[] = [];
    const floods: { x: number; y: number }[] = [];
    for (const pl of aglPolys) {
      if (pl.layer !== '14_AGL_PAPI_FLOOD' || pl.pts.length === 0) continue;
      const cx = pl.pts.reduce((s, p) => s + p[0], 0) / pl.pts.length;
      const cy = pl.pts.reduce((s, p) => s + p[1], 0) / pl.pts.length;
      if (pl.color === '1') {
        if (!papis.some((p) => Math.hypot(p.x - cx, p.y - cy) < 1.2)) {
          papis.push({ x: cx, y: cy });
        }
      } else if (pl.closed) {
        if (!floods.some((p) => Math.hypot(p.x - cx, p.y - cy) < 3)) {
          floods.push({ x: cx, y: cy });
        }
      }
    }
    return { papiPoints: papis, floodlightPoints: floods };
  }, [aglPolys]);

  const aglTotalCount = aglCircles.length + papiPoints.length + floodlightPoints.length;

  // Dynamic scale bar length (meters)
  const scaleBarMeters = useMemo(() => {
    const approx = vb.w * 0.14;
    const steps = [5, 10, 20, 50, 100, 200, 400];
    return steps.find((s) => s >= approx) ?? 400;
  }, [vb.w]);

  const handleSelectCable = (pl: DxfPolyline, idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const meta = CABLE_META_MAP.get(pl.layer);
    if (!meta) return;
    setSelectedCableIdx(idx);
    const totalM = sheet.cableLengthsM[pl.layer] ?? pl.lengthM;
    setSelectedInfo({
      title: meta.label,
      badge: meta.code,
      detail: meta.description,
      extra: `Segmen ini: ${pl.lengthM.toLocaleString('id-ID')} m • Total (${sheetId === 'airside' ? 'Sisi Udara' : 'Sisi Darat'}): ${totalM.toLocaleString('id-ID')} m`,
      color: meta.stroke,
    });
  };

  const handleSelectCallout = (text: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedCableIdx(null);
    const info =
      sheetId === 'airside'
        ? AIRSIDE_CALLOUT_INFO[text]
        : LANDSIDE_CALLOUT_INFO[text];
    if (!info) return;
    setSelectedInfo({
      title: `${text} — ${info.name}`,
      badge: info.dim,
      detail: info.note,
      color: 'var(--c-primary)',
    });
  };

  return (
    <div className="flex flex-col">
      {/* DXF Top Toolbar: Sisi Udara / Sisi Darat Tabs, Zoom Controls & Visibility Toggles */}
      <div
        className="px-4 py-2.5 border-b flex flex-wrap items-center justify-between gap-2.5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        {/* 2 Sheet Tabs: Sisi Udara (Left DXF) & Sisi Darat (Right DXF) */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className="text-[10.5px] font-bold uppercase tracking-wider mr-1 inline-flex items-center gap-1"
            style={{ color: 'var(--text-muted)' }}
          >
            <Compass className="h-3.5 w-3.5" />
            Lembar DXF:
          </span>
          <button
            type="button"
            onClick={() => switchSheet('airside')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors"
            style={{
              backgroundColor: sheetId === 'airside' ? 'var(--c-primary)' : 'var(--bg-surface)',
              borderColor: sheetId === 'airside' ? 'var(--c-primary)' : 'var(--border-hairline)',
              color: sheetId === 'airside' ? '#ffffff' : 'var(--text-secondary)',
            }}
          >
            <Plane className="h-3 w-3" />
            Sisi Udara (1:6500)
          </button>
          <button
            type="button"
            onClick={() => switchSheet('landside')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors"
            style={{
              backgroundColor: sheetId === 'landside' ? 'var(--c-primary)' : 'var(--bg-surface)',
              borderColor: sheetId === 'landside' ? 'var(--c-primary)' : 'var(--border-hairline)',
              color: sheetId === 'landside' ? '#ffffff' : 'var(--text-secondary)',
            }}
          >
            <Building2 className="h-3 w-3" />
            Sisi Darat (1:4.10)
          </button>
        </div>

        {/* Layer Visibility, Zoom & Downloads */}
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
            AGL ({aglTotalCount})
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
            Pagar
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
          <span
            className="text-[11px] font-data font-semibold w-10 text-center"
            style={{ color: 'var(--text-muted)' }}
          >
            {zoomPct}%
          </span>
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
          <button
            type="button"
            onClick={resetView}
            className="px-2 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ui-hover-surface inline-flex items-center gap-1"
            style={{
              backgroundColor: zoomPct === 100 ? 'var(--c-primary-bg)' : 'var(--bg-surface)',
              borderColor: zoomPct === 100 ? 'var(--c-primary)' : 'var(--border-hairline)',
              color: zoomPct === 100 ? 'var(--c-primary)' : 'var(--text-secondary)',
            }}
            aria-label="Fit canvas"
            title="Pas di tengah layar"
          >
            <Maximize2 className="h-3 w-3" />
            Fit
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
          const meters = sheet.cableLengthsM[layer.id] ?? 0;
          return (
            <button
              key={layer.id}
              type="button"
              onClick={() => toggleLayer(layer.id)}
              title={`${layer.code} — ${layer.description} (${meters.toLocaleString('id-ID')} m)`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-semibold cursor-pointer transition-colors ui-hover-surface"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: isOn ? layer.stroke : 'var(--border-hairline)',
                boxShadow: isOn ? `0 0 0 1px ${layer.stroke}` : undefined,
                color: isOn ? 'var(--text-primary)' : 'var(--text-secondary)',
              }}
            >
              <span
                className="inline-block w-3.5 h-0"
                style={{
                  borderTopWidth: '2px',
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

      {/* Interactive 1:1 Vector DXF Viewport — Centered Fit Without Scrollbars */}
      <div
        ref={viewportRef}
        className={`scada-canvas relative w-full overflow-hidden overscroll-contain ${
          inView ? '' : 'flows-paused'
        }`}
        style={{
          height: 'min(70vh, 640px)',
          minHeight: '420px',
          contain: 'layout paint',
        }}
      >
        <svg
          ref={svgRef}
          viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
          preserveAspectRatio="xMidYMid meet"
          className={`w-full h-full block select-none ${
            zoomPct > 100 ? 'touch-none' : 'touch-pan-y'
          } ${isPanning ? 'cursor-grabbing' : 'cursor-grab'}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          onClick={() => {
            setSelectedInfo(null);
            setSelectedCableIdx(null);
          }}
        >
          {/* Layer 1: Clean Theme-Aware CAD Base Drawing (Melonguane Grid Map Style) */}
          {infraPolys.map((pl, idx) => {
            if ((pl.layer === '08_GARIS_PANTAI' || pl.layer === '07_PAGAR_PERIMETER') && !showPerimeter) {
              return null;
            }
            const d = ptsToPath(pl.pts, pl.closed);
            if (!d) return null;

            if (pl.layer === '08_GARIS_PANTAI') {
              return (
                <path
                  key={`inf-${idx}`}
                  d={d}
                  fill="none"
                  stroke="#06b6d4"
                  strokeOpacity={0.55}
                  strokeWidth={1.25 * infraPx}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={`${8 * infraPx} ${6 * infraPx}`}
                />
              );
            }

            if (pl.layer === '07_PAGAR_PERIMETER') {
              return (
                <path
                  key={`inf-${idx}`}
                  d={d}
                  fill="none"
                  stroke="#ff00bf"
                  strokeOpacity={0.9}
                  strokeWidth={1.25 * infraPx}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              );
            }

            if (pl.layer === '01_RUNWAY') {
              const isMainSurface = pl.closed && pl.lengthM > 500;
              return (
                <path
                  key={`inf-${idx}`}
                  d={d}
                  fill="none"
                  stroke="var(--text-primary)"
                  strokeOpacity={isMainSurface ? 0.9 : 0.7}
                  strokeWidth={1.25 * infraPx}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              );
            }

            if (pl.layer === '02_TAXIWAY') {
              const isCenterline = pl.color === '2';
              return (
                <path
                  key={`inf-${idx}`}
                  d={d}
                  fill="none"
                  stroke={isCenterline ? '#eab308' : 'var(--text-primary)'}
                  strokeOpacity={0.9}
                  strokeWidth={1.25 * infraPx}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              );
            }

            if (pl.layer === '03_APRON') {
              const strokeColor =
                pl.color === '1'
                  ? '#ef4444'
                  : pl.color === '8'
                    ? '#7f7f7f'
                    : 'var(--text-primary)';
              return (
                <path
                  key={`inf-${idx}`}
                  d={d}
                  fill="none"
                  stroke={strokeColor}
                  strokeOpacity={0.9}
                  strokeWidth={1.25 * infraPx}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              );
            }

            if (pl.layer === '04_ACCESS_AIRSIDE' || pl.layer === '05_ACCESS_LANDSIDE') {
              return (
                <path
                  key={`inf-${idx}`}
                  d={d}
                  fill="none"
                  stroke="var(--text-muted)"
                  strokeOpacity={0.65}
                  strokeWidth={1.0 * infraPx}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              );
            }

            if (pl.layer === '06_BUILDINGS_LANDSIDE') {
              const isPvRow = pl.closed && pl.lengthM >= 38 && pl.lengthM <= 40.2;
              const isPvFrame = pl.closed && pl.lengthM >= 129 && pl.lengthM <= 133;
              const isPowerhouse = pl.closed && ((pl.lengthM >= 70 && pl.lengthM <= 74) || (pl.lengthM >= 40.2 && pl.lengthM <= 42));
              return (
                <path
                  key={`inf-${idx}`}
                  d={d}
                  fill={
                    isPvRow || isPvFrame
                      ? 'color-mix(in srgb, var(--c-primary) 14%, transparent)'
                      : isPowerhouse
                        ? 'color-mix(in srgb, var(--c-success) 14%, transparent)'
                        : 'color-mix(in srgb, var(--text-primary) 4%, transparent)'
                  }
                  stroke={
                    isPvRow || isPvFrame
                      ? 'var(--c-primary)'
                      : isPowerhouse
                        ? 'var(--c-success)'
                        : 'var(--text-primary)'
                  }
                  strokeOpacity={isPvRow || isPvFrame || isPowerhouse ? 0.9 : 0.85}
                  strokeWidth={1.25 * infraPx}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              );
            }

            return (
              <path
                key={`inf-${idx}`}
                d={d}
                fill="none"
                stroke="var(--text-secondary)"
                strokeOpacity={0.75}
                strokeWidth={1.1 * infraPx}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })}

          {/* Layer 2: 6 DXF Electrical Cable Layers (Exact Melonguane Stroke & Flow Style: 2.6px base / 2.9px flow / 4.2px selected) */}
          {cablePolys.map((pl, idx) => {
            const meta = CABLE_META_MAP.get(pl.layer);
            if (!meta) return null;
            const d = ptsToPath(pl.pts, pl.closed);
            const on = isCableActive(pl.layer);
            const isSelected = selectedCableIdx === idx;
            const strokeColor =
              pl.layer === '20_KABEL_PAPI_TWY_RTIL' && pl.color === '2'
                ? '#eab308'
                : meta.stroke;
            const baseSw = (isSelected ? 4.2 : on ? 2.6 : 2.0) * px;
            const flowSw = (isSelected ? 4.0 : 2.9) * px;

            return (
              <g
                key={`cab-${idx}`}
                opacity={on || isSelected ? 1 : 0.14}
                className="cursor-pointer"
                onClick={(e) => handleSelectCable(pl, idx, e)}
              >
                {/* Wide transparent hit target for easy clicking */}
                <path d={d} fill="none" stroke="transparent" strokeWidth={16 * px} />
                {/* Subtle base wire */}
                <path
                  d={d}
                  fill="none"
                  stroke={isSelected ? 'var(--c-primary)' : strokeColor}
                  strokeWidth={baseSw}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={meta.dashed ? `${9 * px} ${7 * px}` : undefined}
                  strokeOpacity={animateCables && on ? 0.36 : 0.78}
                />
                {/* Animated flow overlay */}
                {animateCables && on && (
                  <path
                    d={d}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={flowSw}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={`${9 * px} ${7 * px}`}
                    className="flow-forward"
                  />
                )}
              </g>
            );
          })}

          {/* Layer 3a: Melonguane-Style PAPI Boxes (8×7 rounded rect, --c-error) & Floodlight Concentric Icons */}
          {showAgl &&
            papiPoints.map((pt, idx) => {
              const on = isCableActive('20_KABEL_PAPI_TWY_RTIL');
              return (
                <rect
                  key={`papi-${idx}`}
                  x={pt.x - 4 * px}
                  y={pt.y - 3.5 * px}
                  width={8 * px}
                  height={7 * px}
                  rx={1.5 * px}
                  fill="var(--c-error)"
                  stroke="var(--bg-surface-solid)"
                  strokeWidth={1 * px}
                  opacity={on ? 0.95 : 0.14}
                />
              );
            })}

          {showAgl &&
            floodlightPoints.map((pt, idx) => {
              const on = isCableActive('17_KABEL_FLOODLIGHT');
              return (
                <g key={`fl-${idx}`} opacity={on ? 0.95 : 0.14}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={5.5 * px}
                    fill="var(--c-primary-bg)"
                    stroke="var(--c-primary)"
                    strokeWidth={1.8 * px}
                  />
                  <circle cx={pt.x} cy={pt.y} r={2 * px} fill="var(--c-primary)" />
                </g>
              );
            })}

          {/* Layer 3b: Exact Melonguane AGL Lamp & PJU Icons (REL C1/C2, THR, END, RTIL, TWY, Apron, PJU) */}
          {showAgl &&
            aglCircles.map((c, idx) => {
              // Skip inner yellow RTIL duplicate dot so RTIL renders as Melonguane's single crisp hollow ring
              if (c.layer === '12_AGL_THR_END_RTIL' && c.color === '2') {
                return null;
              }

              if (c.layer === '16_KABEL_HOUSING_PJU') {
                const on = isCableActive('16_KABEL_HOUSING_PJU');
                return (
                  <g key={`pju-${idx}`} opacity={on ? 0.95 : 0.14}>
                    <circle
                      cx={c.x}
                      cy={c.y}
                      r={4.8 * px}
                      fill="var(--c-warning-bg)"
                      stroke="#f97316"
                      strokeWidth={1.5 * px}
                    />
                    <circle cx={c.x} cy={c.y} r={1.8 * px} fill="#f97316" />
                  </g>
                );
              }

              let fill = 'var(--c-primary)';
              let cableLayer = '20_KABEL_PAPI_TWY_RTIL';
              let isRtil = false;

              if (c.layer === '10_AGL_RWY_C1') {
                fill = 'var(--c-warning)';
                cableLayer = '18_KABEL_RUNWAY_C1';
              } else if (c.layer === '11_AGL_RWY_C2') {
                fill = 'var(--c-secondary)';
                cableLayer = '19_KABEL_RUNWAY_C2';
              } else if (c.layer === '12_AGL_THR_END_RTIL') {
                cableLayer = '18_KABEL_RUNWAY_C1';
                if (c.color === '3') fill = 'var(--c-success)';
                else if (c.color === '1') fill = 'var(--c-error)';
                else {
                  isRtil = true;
                  fill = 'var(--text-primary)';
                }
              } else if (c.layer === '13_AGL_TWY_APRON') {
                fill = 'var(--c-primary)';
                cableLayer = '20_KABEL_PAPI_TWY_RTIL';
              }

              const on = isCableActive(cableLayer);
              const r = (isRtil ? 3.8 : 3.2) * px;

              return (
                <circle
                  key={`agl-c-${idx}`}
                  cx={c.x}
                  cy={c.y}
                  r={r}
                  fill={isRtil ? 'var(--bg-surface-solid)' : fill}
                  stroke={isRtil ? fill : 'var(--bg-surface-solid)'}
                  strokeWidth={(isRtil ? 1.5 : 0.9) * px}
                  opacity={on ? 0.95 : 0.14}
                />
              );
            })}

          {/* Layer 4a: Callout Leader Lines & Badge Circles (Airside 00_CALLOUT_NOMOR) */}
          {showLabels &&
            calloutPolys.map((pl, idx) => {
              const d = ptsToPath(pl.pts, pl.closed);
              if (!d) return null;
              return (
                <path
                  key={`call-l-${idx}`}
                  d={d}
                  fill="none"
                  stroke="var(--text-muted)"
                  strokeOpacity={0.65}
                  strokeWidth={1.25 * px}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              );
            })}
          {showLabels &&
            calloutCircles.map((c, idx) => {
              const isBadge = c.r > 10;
              return (
                <circle
                  key={`call-c-${idx}`}
                  cx={c.x}
                  cy={c.y}
                  r={c.r}
                  fill={isBadge ? 'var(--bg-surface-solid)' : 'var(--c-primary)'}
                  stroke={isBadge ? 'var(--text-primary)' : 'none'}
                  strokeWidth={isBadge ? 1.4 * px : 0}
                  opacity={0.95}
                />
              );
            })}

          {/* Layer 4b: DXF Text Labels & Interactive Callouts (Melonguane Runway 03/21 & Callout Styling) */}
          {showLabels &&
            sheet.texts.map((tx, idx) => {
              const isRunwayNum = tx.layer === '01_RUNWAY';
              const isAirsideBadge = sheetId === 'airside' && tx.layer === '00_CALLOUT_NOMOR';
              const isMh = tx.text.includes('MH-');
              const isPju = tx.text.includes('PJU-');
              const isKnown =
                sheetId === 'airside'
                  ? Boolean(AIRSIDE_CALLOUT_INFO[tx.text])
                  : Boolean(LANDSIDE_CALLOUT_INFO[tx.text]);

              const fontSize = isRunwayNum
                ? 16 * px
                : isAirsideBadge
                  ? tx.text.length > 3
                    ? 16 * px
                    : 22 * px
                  : Math.max(9.5 * px, Math.min(tx.h * 1.1, 13 * px));

              const textY = isRunwayNum
                ? tx.y - tx.h * 0.42
                : isAirsideBadge
                  ? tx.y - tx.h * 0.38
                  : tx.y;

              return (
                <g
                  key={`txt-${idx}`}
                  className={isKnown ? 'cursor-pointer' : 'pointer-events-none'}
                  onClick={(e) => isKnown && handleSelectCallout(tx.text, e)}
                >
                  <text
                    x={tx.x}
                    y={textY}
                    fontSize={fontSize}
                    fontFamily={isRunwayNum ? 'var(--font-mono)' : undefined}
                    fontWeight={isRunwayNum ? 800 : 700}
                    letterSpacing={isRunwayNum ? '0.1em' : undefined}
                    opacity={isRunwayNum ? 0.85 : 1}
                    fill={
                      isAirsideBadge
                        ? 'var(--c-primary)'
                        : isRunwayNum
                          ? 'var(--text-primary)'
                          : isMh
                            ? '#2563eb'
                            : isPju
                              ? '#ea580c'
                              : 'var(--text-primary)'
                    }
                    stroke={isAirsideBadge || isRunwayNum ? 'none' : 'var(--bg-topology)'}
                    strokeWidth={isAirsideBadge || isRunwayNum ? 0 : fontSize * 0.28}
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

        {/* Rotated Compass / Arah Mata Angin (Runway Lurus Horizontal, Utara Geser Sesuai Heading 030°/210°) */}
        {!selectedInfo && (
          <div
            className="absolute top-3 right-3 rounded-xl border px-2.5 py-2 shadow-sm backdrop-blur-xs pointer-events-none flex flex-col items-center gap-0.5"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--bg-surface) 90%, transparent)',
              borderColor: 'var(--border-hairline)',
            }}
            title={`Arah Utara (geser ${sheet.northAngleDeg}° terhadap RWY 03/21 horizontal)`}
          >
            <svg width="52" height="52" viewBox="0 0 56 56" className="block">
              {/* Outer compass ring */}
              <circle
                cx="28"
                cy="28"
                r="24"
                fill="none"
                stroke="var(--border-strong)"
                strokeWidth="1"
                strokeDasharray="2 2"
              />
              {/* Rotated North/South/East/West needles */}
              <g transform={`rotate(${sheet.northAngleDeg} 28 28)`}>
                {/* Subtle cross axis (W-E) */}
                <line x1="12" y1="28" x2="44" y2="28" stroke="var(--text-muted)" strokeWidth="0.9" strokeOpacity="0.55" />
                {/* South tail */}
                <polygon points="28,46 24.5,28 31.5,28" fill="var(--text-muted)" fillOpacity="0.35" />
                {/* North pointer */}
                <polygon points="28,8 24.5,28 31.5,28" fill="var(--c-error)" />
                <circle cx="28" cy="28" r="2.2" fill="var(--bg-surface-solid)" stroke="var(--text-primary)" strokeWidth="1" />
                {/* 'U' label rotated upright at tip */}
                <text
                  x="28"
                  y="4.5"
                  fontSize="8.5"
                  fontWeight="800"
                  fill="var(--c-error)"
                  textAnchor="middle"
                  dominantBaseline="central"
                  transform={`rotate(${-sheet.northAngleDeg} 28 4.5)`}
                >
                  U
                </text>
              </g>
            </svg>
            <span className="text-[9px] font-data font-semibold tracking-tight" style={{ color: 'var(--text-muted)' }}>
              RWY 03/21
            </span>
          </div>
        )}

        {/* Selected Cable / Callout Info Popover */}
        {selectedInfo && (
          <div
            className="glass-frosted absolute top-3 right-3 max-w-xs rounded-xl p-3 fade-enter"
            style={{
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
                onClick={() => {
                  setSelectedInfo(null);
                  setSelectedCableIdx(null);
                }}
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
            <span>Geser untuk pan • Ctrl+Scroll / +/- untuk zoom • Klik kabel atau nomor fasilitas</span>
          </div>
        </div>
      </div>
    </div>
  );
};
