import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Network,
  Plus,
  Pencil,
  Save,
  Trash2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Maximize2,
  AlertTriangle,
  CheckCircle2,
  X,
  Activity,
  Box,
  GitCommitHorizontal,
  Layers,
  FileText,
  Move,
} from 'lucide-react';
import { api } from '../api';
import type {
  GridAnchor,
  GridEdge,
  GridMapDocument,
  GridMapPayload,
  GridNode,
  GridNodeIcon,
  GridNodeKind,
  GridTone,
  GridZone,
  OverviewResponse,
} from '../types';
import { CustomSelect } from './CustomSelect';
import { AirportDxfViewer } from './AirportDxfViewer';
import { useAnimatedOpen } from '../hooks/useAnimatedOpen';
import {
  GRID_CATEGORY_OPTIONS,
  GRID_ICON_MAP,
  GRID_ICON_OPTIONS,
  GRID_TONE_OPTIONS,
  GRID_TONE_STYLES,
  NODE_KIND_PRESETS,
  buildBlankTemplate,
  buildEdgePathPoints,
  buildSolarDcTemplate,
  computeDynamicEdgeFlow,
  getActiveSupplyStatus,
  getMidpoint,
  getSwitchActiveKey,
  isSwitchPositionOff,
  pointsToSvgPath,
} from './gridMapHelpers';

interface GridMapPageProps {
  overview: OverviewResponse | null;
  isAdmin: boolean;
}

type SelectionTarget =
  | { type: 'node'; id: string }
  | { type: 'zone'; id: string }
  | { type: 'edge'; id: string }
  | { type: 'meta' }
  | { type: 'notes' }
  | null;

const ANCHOR_OPTIONS: Array<{ value: GridAnchor; label: string }> = [
  { value: 'top', label: 'Atas (Top)' },
  { value: 'right', label: 'Kanan (Right)' },
  { value: 'bottom', label: 'Bawah (Bottom)' },
  { value: 'left', label: 'Kiri (Left)' },
];

const KIND_OPTIONS: Array<{ value: GridNodeKind; label: string }> = (
  Object.keys(NODE_KIND_PRESETS) as GridNodeKind[]
).map((key) => ({
  value: key,
  label: NODE_KIND_PRESETS[key].label,
}));

const TELEMETRY_BIND_OPTIONS = [
  { value: 'none', label: 'Tidak terhubung' },
  { value: 'pv', label: 'Panel Surya / PV (W & kWh)' },
  { value: 'battery', label: 'Baterai / BMS (SOC, V, °C)' },
  { value: 'inverter', label: 'Inverter (PV, Load, SOC)' },
  { value: 'grid', label: 'PLN / Grid (W & Relay)' },
  { value: 'load', label: 'MDP / Load Total (W)' },
  { value: 'genset', label: 'Genset (W)' },
];

export const GridMapPage: React.FC<GridMapPageProps> = ({ overview, isAdmin }) => {
  const [maps, setMaps] = useState<GridMapDocument[]>([]);
  const [storage, setStorage] = useState<'supabase' | 'local'>('supabase');
  const [activeId, setActiveId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [liveOverlay, setLiveOverlay] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [draft, setDraft] = useState<GridMapDocument | null>(null);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<SelectionTarget>(null);
  const [zoom, setZoom] = useState(1);

  // Create new map modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newCategory, setNewCategory] = useState('Electrical');
  const [newTemplate, setNewTemplate] = useState<'duplicate' | 'solar_dc' | 'blank'>('duplicate');
  const [creating, setCreating] = useState(false);
  const [nodePickerOpen, setNodePickerOpen] = useState(false);
  const { mounted: createMounted, visible: createVisible } = useAnimatedOpen(createOpen, 190);
  const { mounted: nodePickerMounted, visible: nodePickerVisible } = useAnimatedOpen(nodePickerOpen, 150);
  const [activeLayers, setActiveLayers] = useState<string[]>([]);
  const [dxfMode, setDxfMode] = useState(true);

  const toggleLayer = (layerId: string) => {
    setActiveLayers((prev) =>
      prev.includes(layerId) ? prev.filter((id) => id !== layerId) : [...prev, layerId]
    );
  };

  // Unified dragging state for Edit Mode (node, zone, edge waypoint, edge label)
  const dragRef = useRef<
    | {
        kind: 'node';
        nodeId: string;
        startClientX: number;
        startClientY: number;
        origX: number;
        origY: number;
      }
    | {
        kind: 'zone';
        zoneId: string;
        startClientX: number;
        startClientY: number;
        origX: number;
        origY: number;
        childNodes: Array<{ id: string; origX: number; origY: number }>;
        childWaypoints: Array<{ edgeId: string; wpIndex: number; origX: number; origY: number }>;
        childLabels: Array<{ edgeId: string; origX: number; origY: number }>;
      }
    | {
        kind: 'zoneResize';
        zoneId: string;
        startClientX: number;
        startClientY: number;
        origW: number;
        origH: number;
      }
    | {
        kind: 'nodeResize';
        nodeId: string;
        startClientX: number;
        startClientY: number;
        origW: number;
        origH: number;
      }
    | {
        kind: 'waypoint';
        edgeId: string;
        wpIndex: number;
        startClientX: number;
        startClientY: number;
        origX: number;
        origY: number;
      }
    | {
        kind: 'edgeLabel';
        edgeId: string;
        startClientX: number;
        startClientY: number;
        origX: number;
        origY: number;
      }
    | null
  >(null);
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const lastContainerWRef = useRef<number>(0);
  const [containerW, setContainerW] = useState<number>(1200);

  const loadMaps = async (preferId?: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getGridMaps();
      setMaps(res.maps);
      setStorage(res.storage);
      if (res.maps.length > 0) {
        const nextId =
          preferId && res.maps.some((m) => m.id === preferId)
            ? preferId
            : activeId && res.maps.some((m) => m.id === activeId)
              ? activeId
              : res.maps[0].id;
        setActiveId(nextId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat Grid Map');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMaps();
  }, []);

  const savedActiveMap = useMemo(
    () => maps.find((m) => m.id === activeId) ?? maps[0] ?? null,
    [maps, activeId]
  );

  const currentMap = editMode && draft ? draft : savedActiveMap;

  // Auto-fit zoom on smaller screens (scales smoothly down to mobile width without clipping)
  const fitCanvasToContainer = () => {
    const el = canvasWrapRef.current;
    if (!el || !currentMap) return;
    const w = el.clientWidth;
    setContainerW(w);
    const pad = window.innerWidth < 640 ? 16 : 32;
    const avail = w - pad;
    const targetW = currentMap.data.canvas.width || 1200;
    if (avail > 0 && avail < targetW) {
      setZoom(Math.max(0.24, Math.min(1, Number((avail / targetW).toFixed(3)))));
    } else {
      setZoom(1);
    }
  };

  useEffect(() => {
    setActiveLayers([]);
    if (!loading && currentMap) {
      fitCanvasToContainer();
      if (canvasWrapRef.current) {
        lastContainerWRef.current = canvasWrapRef.current.clientWidth;
      }
    }
  }, [loading, activeId]);

  useEffect(() => {
    const el = canvasWrapRef.current;
    if (!el || !currentMap) return;
    const ro = new ResizeObserver(() => {
      const nextW = el.clientWidth;
      setContainerW(nextW);
      // Only auto-fit when viewport width genuinely changes (orientation / window resize),
      // never override user's manual zoom clicks!
      if (Math.abs(nextW - lastContainerWRef.current) > 12) {
        lastContainerWRef.current = nextW;
        fitCanvasToContainer();
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [activeId, loading]);

  const enterEditMode = () => {
    if (!savedActiveMap || !isAdmin) return;
    setDraft(JSON.parse(JSON.stringify(savedActiveMap)) as GridMapDocument);
    setEditMode(true);
    setSelected({ type: 'meta' });
    setNotice(null);
  };

  const cancelEditMode = () => {
    setEditMode(false);
    setDraft(null);
    setSelected(null);
  };

  const updateDraftPayload = (updater: (payload: GridMapPayload) => GridMapPayload) => {
    setDraft((prev) => (prev ? { ...prev, data: updater(prev.data) } : prev));
  };

  const handleSave = async () => {
    if (!draft) return;
    setSaving(true);
    setError(null);
    try {
      const res = await api.updateGridMap(draft.id, {
        name: draft.name,
        subtitle: draft.subtitle,
        category: draft.category,
        data: draft.data,
      });
      setMaps((prev) => prev.map((m) => (m.id === res.map.id ? res.map : m)));
      setEditMode(false);
      setDraft(null);
      setNotice('Perubahan Grid Map berhasil disimpan.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan Grid Map');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateMap = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    setError(null);
    try {
      let data: GridMapPayload;
      if (newTemplate === 'duplicate' && savedActiveMap) {
        data = JSON.parse(JSON.stringify(savedActiveMap.data)) as GridMapPayload;
      } else if (newTemplate === 'solar_dc') {
        data = buildSolarDcTemplate();
      } else {
        data = buildBlankTemplate();
      }
      const res = await api.createGridMap({
        name: newName.trim(),
        subtitle: newSubtitle.trim() || 'Topologi Sistem Kelistrikan',
        category: newCategory,
        data,
      });
      setMaps((prev) => [...prev, res.map]);
      setActiveId(res.map.id);
      setCreateOpen(false);
      setNewName('');
      setNewSubtitle('');
      setDraft(JSON.parse(JSON.stringify(res.map)) as GridMapDocument);
      setEditMode(true);
      setSelected({ type: 'meta' });
      setNotice(`Grid Map "${res.map.name}" berhasil dibuat. Silakan sesuaikan di Mode Edit.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat Grid Map');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteMap = async () => {
    if (!currentMap || currentMap.isDefault) return;
    if (!window.confirm(`Hapus Grid Map "${currentMap.name}" secara permanen?`)) return;
    setSaving(true);
    setError(null);
    try {
      await api.deleteGridMap(currentMap.id);
      const remaining = maps.filter((m) => m.id !== currentMap.id);
      setMaps(remaining);
      setActiveId(remaining[0]?.id ?? '');
      setEditMode(false);
      setDraft(null);
      setSelected(null);
      setNotice(`Grid Map "${currentMap.name}" telah dihapus.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus Grid Map');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = async () => {
    if (!currentMap || !currentMap.isDefault) return;
    if (!window.confirm(`Reset "${currentMap.name}" ke tata letak bawaan pabrik?`)) return;
    setSaving(true);
    setError(null);
    try {
      const res = await api.resetGridMap(currentMap.id);
      setMaps((prev) => prev.map((m) => (m.id === res.map.id ? res.map : m)));
      setDraft(JSON.parse(JSON.stringify(res.map)) as GridMapDocument);
      setNotice('Grid Map utama dikembalikan ke tata letak bawaan.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mereset Grid Map');
    } finally {
      setSaving(false);
    }
  };

  // Global window pointer listeners so drag & resize stay smooth even if pointer leaves element
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  useEffect(() => {
    if (!editMode) return;
    const onMove = (e: PointerEvent) => {
      if (!dragRef.current) return;
      const drag = dragRef.current;
      const zScale = zoomRef.current || 1;
      const dx = (e.clientX - drag.startClientX) / zScale;
      const dy = (e.clientY - drag.startClientY) / zScale;

      if (drag.kind === 'zoneResize') {
        const nextW = Math.max(160, Math.round((drag.origW + dx) / 4) * 4);
        const nextH = Math.max(110, Math.round((drag.origH + dy) / 4) * 4);
        updateDraftPayload((p) => ({
          ...p,
          zones: p.zones.map((z) =>
            z.id === drag.zoneId ? { ...z, width: nextW, height: nextH } : z
          ),
        }));
        return;
      }

      if (drag.kind === 'nodeResize') {
        const nextW = Math.max(64, Math.round((drag.origW + dx) / 4) * 4);
        const nextH = Math.max(52, Math.round((drag.origH + dy) / 4) * 4);
        updateDraftPayload((p) => ({
          ...p,
          nodes: p.nodes.map((n) =>
            n.id === drag.nodeId ? { ...n, width: nextW, height: nextH } : n
          ),
        }));
        return;
      }

      const nextX = Math.max(8, Math.round((drag.origX + dx) / 4) * 4);
      const nextY = Math.max(8, Math.round((drag.origY + dy) / 4) * 4);

      if (drag.kind === 'node') {
        updateDraftPayload((p) => ({
          ...p,
          nodes: p.nodes.map((n) => (n.id === drag.nodeId ? { ...n, x: nextX, y: nextY } : n)),
        }));
      } else if (drag.kind === 'zone') {
        const actualDx = nextX - drag.origX;
        const actualDy = nextY - drag.origY;
        const childNodeMap = new Map(drag.childNodes.map((c) => [c.id, c]));
        const childLabelMap = new Map(drag.childLabels.map((c) => [c.edgeId, c]));
        updateDraftPayload((p) => ({
          ...p,
          zones: p.zones.map((z) => (z.id === drag.zoneId ? { ...z, x: nextX, y: nextY } : z)),
          nodes: p.nodes.map((n) => {
            const orig = childNodeMap.get(n.id);
            if (!orig) return n;
            return {
              ...n,
              x: Math.max(8, orig.origX + actualDx),
              y: Math.max(8, orig.origY + actualDy),
            };
          }),
          edges: p.edges.map((ed) => {
            let changed = false;
            let nextWps = ed.waypoints;
            const matchingWps = drag.childWaypoints.filter((w) => w.edgeId === ed.id);
            if (matchingWps.length > 0 && ed.waypoints) {
              nextWps = [...ed.waypoints];
              for (const w of matchingWps) {
                nextWps[w.wpIndex] = {
                  x: Math.max(8, w.origX + actualDx),
                  y: Math.max(8, w.origY + actualDy),
                };
              }
              changed = true;
            }
            let nextLabelPos = ed.labelPos;
            const lblOrig = childLabelMap.get(ed.id);
            if (lblOrig) {
              nextLabelPos = {
                x: Math.max(8, lblOrig.origX + actualDx),
                y: Math.max(8, lblOrig.origY + actualDy),
              };
              changed = true;
            }
            return changed ? { ...ed, waypoints: nextWps, labelPos: nextLabelPos } : ed;
          }),
        }));
      } else if (drag.kind === 'waypoint') {
        updateDraftPayload((p) => ({
          ...p,
          edges: p.edges.map((ed) => {
            if (ed.id !== drag.edgeId) return ed;
            const wps = [...(ed.waypoints || [])];
            wps[drag.wpIndex] = { x: nextX, y: nextY };
            return { ...ed, waypoints: wps };
          }),
        }));
      } else if (drag.kind === 'edgeLabel') {
        updateDraftPayload((p) => ({
          ...p,
          edges: p.edges.map((ed) =>
            ed.id === drag.edgeId ? { ...ed, labelPos: { x: nextX, y: nextY } } : ed
          ),
        }));
      }
    };
    const onUp = () => {
      dragRef.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [editMode]);

  const handleNodePointerDown = (e: React.PointerEvent, node: GridNode) => {
    if (!editMode) return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.stopPropagation();
    setSelected({ type: 'node', id: node.id });
    dragRef.current = {
      kind: 'node',
      nodeId: node.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: node.x,
      origY: node.y,
    };
  };

  const handleZonePointerDown = (e: React.PointerEvent, zone: GridZone) => {
    if (!editMode || !draft) return;
    e.stopPropagation();
    setSelected({ type: 'zone', id: zone.id });

    // Capture all nodes, edge waypoints, and edge labels currently inside this zone so they move together
    const inZone = (px: number, py: number) =>
      px >= zone.x && px <= zone.x + zone.width && py >= zone.y && py <= zone.y + zone.height;

    const childNodes = draft.data.nodes
      .filter((n) => inZone(n.x + n.width / 2, n.y + n.height / 2))
      .map((n) => ({ id: n.id, origX: n.x, origY: n.y }));

    const childWaypoints: Array<{ edgeId: string; wpIndex: number; origX: number; origY: number }> = [];
    const childLabels: Array<{ edgeId: string; origX: number; origY: number }> = [];
    for (const ed of draft.data.edges) {
      if (ed.waypoints) {
        ed.waypoints.forEach((wp, idx) => {
          if (inZone(wp.x, wp.y)) {
            childWaypoints.push({ edgeId: ed.id, wpIndex: idx, origX: wp.x, origY: wp.y });
          }
        });
      }
      if (ed.labelPos && inZone(ed.labelPos.x, ed.labelPos.y)) {
        childLabels.push({ edgeId: ed.id, origX: ed.labelPos.x, origY: ed.labelPos.y });
      }
    }

    dragRef.current = {
      kind: 'zone',
      zoneId: zone.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: zone.x,
      origY: zone.y,
      childNodes,
      childWaypoints,
      childLabels,
    };
  };

  const handleZoneResizePointerDown = (e: React.PointerEvent, zone: GridZone) => {
    if (!editMode) return;
    e.stopPropagation();
    setSelected({ type: 'zone', id: zone.id });
    dragRef.current = {
      kind: 'zoneResize',
      zoneId: zone.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origW: zone.width,
      origH: zone.height,
    };
  };

  const handleNodeResizePointerDown = (e: React.PointerEvent, node: GridNode) => {
    if (!editMode) return;
    e.stopPropagation();
    setSelected({ type: 'node', id: node.id });
    dragRef.current = {
      kind: 'nodeResize',
      nodeId: node.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origW: node.width,
      origH: node.height,
    };
  };

  const handleWaypointPointerDown = (
    e: React.PointerEvent,
    edgeId: string,
    wpIndex: number,
    origX: number,
    origY: number
  ) => {
    if (!editMode) return;
    e.stopPropagation();
    setSelected({ type: 'edge', id: edgeId });
    dragRef.current = {
      kind: 'waypoint',
      edgeId,
      wpIndex,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX,
      origY,
    };
  };

  const handleEdgeLabelPointerDown = (
    e: React.PointerEvent,
    edgeId: string,
    origX: number,
    origY: number
  ) => {
    if (!editMode) return;
    e.stopPropagation();
    setSelected({ type: 'edge', id: edgeId });
    dragRef.current = {
      kind: 'edgeLabel',
      edgeId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX,
      origY,
    };
  };

  const handleSelectSwitchPosition = (nodeId: string, posKey: string) => {
    if (editMode) {
      updateDraftPayload((p) => ({
        ...p,
        nodes: p.nodes.map((n) =>
          n.id === nodeId && n.switchPositions
            ? {
                ...n,
                switchPositions: n.switchPositions.map((sp) => ({
                  ...sp,
                  active: sp.key === posKey,
                })),
              }
            : n
        ),
      }));
    } else {
      setSwitchPreview((prev) => ({
        ...prev,
        [nodeId]: posKey,
      }));
    }
  };

  const handleSaveSwitchPreview = async () => {
    if (!savedActiveMap || !isAdmin || Object.keys(switchPreview).length === 0) return;
    setSaving(true);
    setError(null);
    try {
      const nextPayload: GridMapPayload = {
        ...savedActiveMap.data,
        nodes: savedActiveMap.data.nodes.map((n) => {
          const override = switchPreview[n.id];
          if (!override || !n.switchPositions) return n;
          return {
            ...n,
            switchPositions: n.switchPositions.map((sp) => ({
              ...sp,
              active: sp.key === override,
            })),
          };
        }),
      };
      const res = await api.updateGridMap(savedActiveMap.id, { data: nextPayload });
      setMaps((prev) => prev.map((m) => (m.id === res.map.id ? res.map : m)));
      setSwitchPreview({});
      setNotice('Posisi saklar pemilih berhasil disimpan sebagai status aktif.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan posisi saklar');
    } finally {
      setSaving(false);
    }
  };

  // Quick Add helpers in Edit Mode
  const addZone = () => {
    if (!editMode) return;
    const id = `zone-${Date.now()}`;
    const zone: GridZone = {
      id,
      label: 'GEDUNG BARU',
      tag: '',
      x: 40,
      y: 40,
      width: 320,
      height: 200,
      tone: 'slate',
    };
    updateDraftPayload((p) => ({ ...p, zones: [...p.zones, zone] }));
    setSelected({ type: 'zone', id });
  };

  const addNode = (kind: GridNodeKind = 'device') => {
    if (!editMode || !draft) return;
    const preset = NODE_KIND_PRESETS[kind];
    const id = `node-${Date.now()}`;
    const num = String(draft.data.nodes.length + 1);
    const node: GridNode = {
      id,
      badge: kind === 'breaker' || kind === 'loads' ? undefined : num,
      title: preset.title,
      subtitle: preset.subtitle,
      kind,
      icon: preset.icon,
      tone: preset.tone,
      x: 100 + ((draft.data.nodes.length * 24) % 240),
      y: 100 + ((draft.data.nodes.length * 20) % 160),
      width: preset.width,
      height: preset.height,
      statusLabel: preset.statusLabel,
      specs: preset.specs ? [...preset.specs] : undefined,
      switchPositions: preset.switchPositions
        ? preset.switchPositions.map((p) => ({ ...p }))
        : undefined,
      loadItems: preset.loadItems ? [...preset.loadItems] : undefined,
      telemetryBind: preset.telemetryBind ?? 'none',
    };
    updateDraftPayload((p) => ({ ...p, nodes: [...p.nodes, node] }));
    setSelected({ type: 'node', id });
    setNodePickerOpen(false);
  };

  const addEdge = () => {
    if (!editMode || !draft || draft.data.nodes.length < 2) return;
    const id = `edge-${Date.now()}`;
    const edge: GridEdge = {
      id,
      from: draft.data.nodes[0].id,
      to: draft.data.nodes[1].id,
      fromAnchor: 'right',
      toAnchor: 'left',
      label: 'Jalur Baru',
      tone: 'blue',
      style: 'solid',
      animated: true,
    };
    updateDraftPayload((p) => ({ ...p, edges: [...p.edges, edge] }));
    setSelected({ type: 'edge', id });
  };

  // Toggle switch preview in View Mode (non-destructive visual simulation)
  const [switchPreview, setSwitchPreview] = useState<Record<string, string>>({});
  useEffect(() => {
    setSwitchPreview({});
  }, [activeId]);

  const getTelemetryBadge = (node: GridNode): React.ReactNode => {
    if (!liveOverlay || !overview || !node.telemetryBind || node.telemetryBind === 'none') {
      return null;
    }
    const { summary, system } = overview;
    if (node.telemetryBind === 'pv') {
      return (
        <div
          className="mt-1.5 pt-1.5 border-t flex items-center justify-between gap-1.5 text-[10px] font-data"
          style={{ borderColor: 'var(--border-hairline)', color: 'var(--c-warning-text)' }}
        >
          <span>PV: {summary.generationPowerW} W</span>
          <span>{summary.dailyProductionKwh.toFixed(1)} kWh/hari</span>
        </div>
      );
    }
    if (node.telemetryBind === 'battery') {
      return (
        <div
          className="mt-1.5 pt-1.5 border-t flex items-center justify-between gap-1.5 text-[10px] font-data"
          style={{ borderColor: 'var(--border-hairline)', color: 'var(--c-success)' }}
        >
          <span>SOC {summary.batterySoc}%</span>
          <span>{overview.battery.voltageV.toFixed(1)}V</span>
          <span>{overview.battery.temperatureC.toFixed(0)}°C</span>
        </div>
      );
    }
    if (node.telemetryBind === 'inverter') {
      return (
        <div
          className="mt-1.5 pt-1.5 border-t flex items-center justify-between gap-1.5 text-[10px] font-data"
          style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
        >
          <span>PV {summary.generationPowerW}W</span>
          <span style={{ color: 'var(--c-success)' }}>SOC {summary.batterySoc}%</span>
          <span style={{ color: 'var(--c-primary)' }}>Load {summary.consumptionPowerW}W</span>
        </div>
      );
    }
    if (node.telemetryBind === 'grid') {
      return (
        <div className="mt-1 text-[10px] font-data" style={{ color: 'var(--text-muted)' }}>
          Live: {summary.gridPowerW} W · {system.gridRelayStatus}
        </div>
      );
    }
    if (node.telemetryBind === 'load') {
      return (
        <div className="mt-1 text-[10px] font-data" style={{ color: 'var(--c-success)' }}>
          Beban aktif: {summary.consumptionPowerW} W
        </div>
      );
    }
    if (node.telemetryBind === 'genset') {
      return (
        <div className="mt-1 text-[10px] font-data" style={{ color: 'var(--text-muted)' }}>
          Live: {summary.generatorPowerW} W
        </div>
      );
    }
    return null;
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="ui-skeleton h-16 w-full rounded-2xl" />
        <div className="ui-skeleton h-[520px] w-full rounded-2xl" />
      </div>
    );
  }

  if (!currentMap) {
    return (
      <div className="scada-panel p-8 text-center">
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Belum ada Grid Map tersedia.
        </p>
      </div>
    );
  }

  const {
    canvas,
    zones,
    nodes,
    edges,
    layers,
    aglMarkers,
    stuklis,
    aglSummary,
    notesTitle,
    notes,
    warningTitle,
    warningText,
  } = currentMap.data;
  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  const isDxfMap = currentMap.id === 'airport-cable-agl';
  const showDxfCanvas = isDxfMap && dxfMode && !editMode;
  const isLayerActive = (layerId?: string) =>
    activeLayers.length === 0 || !layerId || activeLayers.includes(layerId);

  const selectedNode =
    selected?.type === 'node' ? nodes.find((n) => n.id === selected.id) ?? null : null;
  const selectedZone =
    selected?.type === 'zone' ? zones.find((z) => z.id === selected.id) ?? null : null;
  const selectedEdge =
    selected?.type === 'edge' ? edges.find((e) => e.id === selected.id) ?? null : null;

  return (
    <div className="space-y-5 fade-enter">
      {/* Top Control Header */}
      <div className="scada-panel p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--c-primary-bg)', color: 'var(--c-primary)' }}
            >
              <Network className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                  Grid Map & Electrical Topology
                </h2>
                <span
                  className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                  style={{ backgroundColor: 'var(--c-primary-bg)', color: 'var(--c-primary)' }}
                >
                  {currentMap.category}
                </span>
                <span
                  className="text-[11px] font-data px-2 py-0.5 rounded-full"
                  style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-muted)' }}
                >
                  {storage === 'supabase' ? 'Supabase' : 'Local'}
                </span>
              </div>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Pilih, kelola, dan edit diagram topologi sistem kelistrikan secara interaktif.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="w-full sm:w-64">
              <CustomSelect
                value={currentMap.id}
                onChange={(val) => {
                  if (editMode) {
                    if (!window.confirm('Keluar dari Mode Edit tanpa menyimpan?')) return;
                    cancelEditMode();
                  }
                  setActiveId(val);
                  setSelected(null);
                }}
                options={maps.map((m) => ({
                  value: m.id,
                  label: m.isDefault ? `${m.name} (Utama)` : m.name,
                }))}
                ariaLabel="Pilih Grid Map"
              />
            </div>

            <button
              type="button"
              onClick={() => setLiveOverlay((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ui-hover-surface"
              style={{
                backgroundColor: liveOverlay ? 'var(--c-success-bg)' : 'var(--bg-surface)',
                borderColor: liveOverlay ? 'var(--c-success)' : 'var(--border-hairline)',
                color: liveOverlay ? 'var(--c-success)' : 'var(--text-secondary)',
              }}
              title="Tampilkan data telemetri DeyeCloud langsung pada node topologi"
            >
              <Activity className="h-3.5 w-3.5" />
              Live Data {liveOverlay ? 'ON' : 'OFF'}
            </button>

            {isAdmin && !editMode && (
              <>
                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--c-primary)' }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Buat Map
                </button>
                <button
                  type="button"
                  onClick={enterEditMode}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer ui-hover-surface"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit Map
                </button>
              </>
            )}

            {isAdmin && editMode && (
              <>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: 'var(--c-success)' }}
                >
                  <Save className="h-3.5 w-3.5" />
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
                {currentMap.isDefault ? (
                  <button
                    type="button"
                    onClick={handleResetDefault}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ui-hover-surface"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleDeleteMap}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--c-error-bg)',
                      borderColor: 'var(--c-error)',
                      color: 'var(--c-error)',
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus
                  </button>
                )}
                <button
                  type="button"
                  onClick={cancelEditMode}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ui-hover-surface"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-muted)',
                  }}
                >
                  <X className="h-3.5 w-3.5" />
                  Batal
                </button>
              </>
            )}
          </div>
        </div>

        {/* Notices / Errors */}
        {error && (
          <div
            className="px-3.5 py-2.5 rounded-xl border text-xs flex items-center justify-between gap-2"
            style={{
              backgroundColor: 'var(--c-error-bg)',
              borderColor: 'var(--c-error)',
              color: 'var(--c-error)',
            }}
          >
            <span>{error}</span>
            <button type="button" onClick={() => setError(null)} className="cursor-pointer">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        {notice && (
          <div
            className="px-3.5 py-2.5 rounded-xl border text-xs flex items-center justify-between gap-2"
            style={{
              backgroundColor: 'var(--c-success-bg)',
              borderColor: 'var(--c-success)',
              color: 'var(--c-success)',
            }}
          >
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {notice}
            </span>
            <button type="button" onClick={() => setNotice(null)} className="cursor-pointer">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Edit Mode Quick Toolbar */}
        {editMode && (
          <div
            className="pt-3 border-t flex flex-wrap items-center justify-between gap-2"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg"
                style={{ backgroundColor: 'var(--c-warning-bg)', color: 'var(--c-warning-text)' }}
              >
                <Move className="h-3.5 w-3.5" />
                Mode Edit: Geser card, zona, label jalur, atau titik belok langsung di kanvas
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={addZone}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ui-hover-surface"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                <Layers className="h-3.5 w-3.5" />+ Zona
              </button>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNodePickerOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ui-hover-surface"
                  style={{
                    backgroundColor: nodePickerOpen ? 'var(--c-primary-bg)' : 'var(--bg-surface)',
                    borderColor: nodePickerOpen ? 'var(--c-primary)' : 'var(--border-hairline)',
                    color: nodePickerOpen ? 'var(--c-primary)' : 'var(--text-primary)',
                  }}
                >
                  <Box className="h-3.5 w-3.5" />+ Node
                </button>
                {nodePickerMounted && (
                  <div
                    className={`absolute right-0 mt-1.5 w-64 rounded-2xl border p-2 shadow-xl z-40 grid grid-cols-1 gap-1 transition-all duration-150 ease-out ${
                      nodePickerVisible ? 'pointer-events-auto' : 'pointer-events-none'
                    }`}
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-strong)',
                      opacity: nodePickerVisible ? 1 : 0,
                      transform: nodePickerVisible ? 'translateY(0) scale(1)' : 'translateY(-4px) scale(0.98)',
                    }}
                  >
                    <div
                      className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Pilih Tipe Node
                    </div>
                    {(Object.keys(NODE_KIND_PRESETS) as GridNodeKind[]).map((kindKey) => {
                      const preset = NODE_KIND_PRESETS[kindKey];
                      const PresetIcon = GRID_ICON_MAP[preset.icon] ?? GRID_ICON_MAP.zap;
                      const presetTone = GRID_TONE_STYLES[preset.tone];
                      return (
                        <button
                          key={kindKey}
                          type="button"
                          onClick={() => addNode(kindKey)}
                          className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-xl text-left text-xs font-medium cursor-pointer ui-hover-option"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          <span
                            className="h-6 w-6 rounded-lg flex items-center justify-center shrink-0"
                            style={{ backgroundColor: presetTone.bg, color: presetTone.text }}
                          >
                            <PresetIcon className="h-3.5 w-3.5" />
                          </span>
                          <span className="truncate">{preset.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={addEdge}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ui-hover-surface"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                <GitCommitHorizontal className="h-3.5 w-3.5" />+ Jalur
              </button>
              <button
                type="button"
                onClick={() => setSelected({ type: 'meta' })}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ui-hover-surface"
                style={{
                  backgroundColor: selected?.type === 'meta' ? 'var(--c-primary-bg)' : 'var(--bg-surface)',
                  borderColor: selected?.type === 'meta' ? 'var(--c-primary)' : 'var(--border-hairline)',
                  color: selected?.type === 'meta' ? 'var(--c-primary)' : 'var(--text-primary)',
                }}
              >
                Info Map
              </button>
              <button
                type="button"
                onClick={() => setSelected({ type: 'notes' })}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ui-hover-surface"
                style={{
                  backgroundColor: selected?.type === 'notes' ? 'var(--c-primary-bg)' : 'var(--bg-surface)',
                  borderColor: selected?.type === 'notes' ? 'var(--c-primary)' : 'var(--border-hairline)',
                  color: selected?.type === 'notes' ? 'var(--c-primary)' : 'var(--text-primary)',
                }}
              >
                <FileText className="h-3.5 w-3.5" />
                Catatan & Peringatan
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Main Workspace: Interactive Canvas + Contextual Editor Panel */}
      <div className={`grid gap-5 ${editMode ? 'xl:grid-cols-[1fr_340px]' : 'grid-cols-1'}`}>
        {/* Interactive Topology Canvas */}
        <div
          className="scada-canvas rounded-2xl border overflow-hidden flex flex-col"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          {/* Canvas Header Strip */}
          <div
            className="px-4 py-3 border-b flex flex-wrap items-center justify-between gap-3"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <div className="text-sm sm:text-[15px] font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                  {currentMap.name}
                </div>
                {(() => {
                  const supply = getActiveSupplyStatus(nodes, editMode ? {} : switchPreview);
                  if (!supply) return null;
                  const t = GRID_TONE_STYLES[supply.tone];
                  return (
                    <span
                      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10.5px] font-semibold"
                      style={{
                        backgroundColor: t.bg,
                        borderColor: t.border,
                        color: t.text,
                      }}
                    >
                      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: t.accent }} />
                      {supply.label}
                    </span>
                  );
                })()}
              </div>
              {currentMap.subtitle && (
                <div className="text-[11.5px] font-data mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                  {currentMap.subtitle}
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {isDxfMap && !editMode && (
                <div
                  className="inline-flex rounded-lg border p-0.5 mr-1"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setDxfMode(true)}
                    className="px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors"
                    style={{
                      backgroundColor: dxfMode ? 'var(--c-primary)' : 'transparent',
                      color: dxfMode ? '#ffffff' : 'var(--text-secondary)',
                    }}
                  >
                    DXF 1:1
                  </button>
                  <button
                    type="button"
                    onClick={() => setDxfMode(false)}
                    className="px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors"
                    style={{
                      backgroundColor: !dxfMode ? 'var(--c-primary)' : 'transparent',
                      color: !dxfMode ? '#ffffff' : 'var(--text-secondary)',
                    }}
                  >
                    Skematik
                  </button>
                </div>
              )}

              {!showDxfCanvas && (
                <>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.25, Number((z - 0.1).toFixed(2))))}
                    className="p-1.5 rounded-lg border cursor-pointer ui-hover-surface"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-secondary)',
                    }}
                    aria-label="Perkecil"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <span
                    className="text-[11px] font-data font-semibold w-11 text-center"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))))}
                    className="p-1.5 rounded-lg border cursor-pointer ui-hover-surface"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-secondary)',
                    }}
                    aria-label="Perbesar"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={fitCanvasToContainer}
                    className="px-2 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ui-hover-surface inline-flex items-center gap-1"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-secondary)',
                    }}
                    title="Sesuaikan lebar layar"
                    aria-label="Fit canvas"
                  >
                    <Maximize2 className="h-3 w-3" />
                    Fit
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom(1)}
                    className="px-2 py-1 rounded-lg border text-[11px] font-data font-semibold cursor-pointer ui-hover-surface"
                    style={{
                      backgroundColor: zoom === 1 ? 'var(--c-primary-bg)' : 'var(--bg-surface)',
                      borderColor: zoom === 1 ? 'var(--c-primary)' : 'var(--border-hairline)',
                      color: zoom === 1 ? 'var(--c-primary)' : 'var(--text-secondary)',
                    }}
                    title="Tampilkan ukuran asli 100% (geser untuk pan)"
                  >
                    100%
                  </button>
                </>
              )}
            </div>
          </div>

          {showDxfCanvas ? (
            <AirportDxfViewer overview={overview} liveOverlay={liveOverlay} />
          ) : (
            <>
              {/* Optional Layer Filter Strip (e.g., 6 DXF Cable Layers for Airport Site Map) */}
          {layers && layers.length > 0 && (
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
                Layer Kabel:
              </span>
              <button
                type="button"
                onClick={() => setActiveLayers([])}
                className="px-2.5 py-1 rounded-full border text-[11px] font-semibold cursor-pointer transition-colors"
                style={{
                  backgroundColor:
                    activeLayers.length === 0 ? 'var(--c-primary)' : 'var(--bg-surface)',
                  borderColor:
                    activeLayers.length === 0 ? 'var(--c-primary)' : 'var(--border-hairline)',
                  color: activeLayers.length === 0 ? '#ffffff' : 'var(--text-secondary)',
                }}
              >
                Semua ({layers.length})
              </button>
              {layers.map((layer) => {
                const t = GRID_TONE_STYLES[layer.tone] ?? GRID_TONE_STYLES.blue;
                const isOn = activeLayers.includes(layer.id);
                const edgeCount = edges.filter((e) => e.layerId === layer.id).length;
                return (
                  <button
                    key={layer.id}
                    type="button"
                    onClick={() => toggleLayer(layer.id)}
                    title={layer.description || layer.name}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-semibold cursor-pointer transition-colors ui-hover-surface"
                    style={{
                      backgroundColor: isOn ? t.bg : 'var(--bg-surface)',
                      borderColor: isOn ? t.border : 'var(--border-hairline)',
                      color: isOn ? t.text : 'var(--text-secondary)',
                    }}
                  >
                    <span
                      className="inline-block w-3.5 h-0"
                      style={{
                        borderTopWidth: '2px',
                        borderTopStyle: layer.style === 'dashed' ? 'dashed' : 'solid',
                        borderTopColor: t.stroke,
                      }}
                    />
                    <span>{layer.name}</span>
                    <span className="text-[10px] font-data opacity-75">({edgeCount})</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Scrollable Scaled Stage */}
          <div
            ref={canvasWrapRef}
            className="overflow-auto p-2 sm:p-4"
            style={{
              maxHeight: '76vh',
              WebkitOverflowScrolling: 'touch',
            }}
            onClick={() => {
              if (!editMode) setSelected(null);
            }}
          >
            <div
              style={{
                width: `${Math.ceil(canvas.width * zoom)}px`,
                height: `${Math.ceil(canvas.height * zoom)}px`,
                position: 'relative',
                margin: canvas.width * zoom <= containerW - 20 ? '0 auto' : '0',
              }}
            >
              <div
                style={{
                  width: `${canvas.width}px`,
                  height: `${canvas.height}px`,
                  transform: `scale(${zoom})`,
                  transformOrigin: 'top left',
                  position: 'relative',
                }}
              >
                {/* Layer 1: Building / Airside Zones */}
                {zones.map((zone) => {
                  const toneStyle = GRID_TONE_STYLES[zone.tone] ?? GRID_TONE_STYLES.slate;
                  const isSelected = selected?.type === 'zone' && selected.id === zone.id;
                  const variant = zone.variant ?? 'default';
                  const isRunway = variant === 'runway';
                  const isTaxiway = variant === 'taxiway';
                  const isApron = variant === 'apron';
                  return (
                    <div
                      key={zone.id}
                      onPointerDown={(e) => handleZonePointerDown(e, zone)}
                      onClick={(e) => {
                        if (!editMode) return;
                        e.stopPropagation();
                        setSelected({ type: 'zone', id: zone.id });
                      }}
                      className={`absolute transition-colors ${
                        isRunway || isTaxiway
                          ? 'rounded-lg border-2 border-solid'
                          : isApron
                            ? 'rounded-xl border-2 border-solid'
                            : 'rounded-2xl border-2 border-dashed'
                      } ${editMode ? 'cursor-grab active:cursor-grabbing touch-none select-none' : ''}`}
                      style={{
                        left: zone.x,
                        top: zone.y,
                        width: zone.width,
                        height: zone.height,
                        zIndex: isRunway ? 6 : 5,
                        borderColor: isSelected ? 'var(--c-primary)' : toneStyle.border,
                        backgroundColor: isRunway
                          ? 'color-mix(in srgb, var(--text-primary) 16%, var(--bg-surface))'
                          : isTaxiway
                            ? 'color-mix(in srgb, var(--text-primary) 10%, var(--bg-surface))'
                            : isApron
                              ? 'color-mix(in srgb, var(--c-primary-bg) 42%, var(--bg-surface))'
                              : 'color-mix(in srgb, var(--bg-surface) 38%, transparent)',
                      }}
                    >
                      {/* Runway Centerline & 03 / 21 Designators */}
                      {isRunway && (
                        <div className="absolute inset-0 pointer-events-none flex items-center justify-between px-10 overflow-hidden rounded-lg">
                          <span
                            className="font-data text-base font-extrabold tracking-widest opacity-80"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            03
                          </span>
                          <div
                            className="flex-1 mx-6 h-0"
                            style={{
                              borderTopWidth: '2px',
                              borderTopStyle: 'dashed',
                              borderTopColor: 'var(--text-muted)',
                              opacity: 0.55,
                            }}
                          />
                          <span
                            className="font-data text-base font-extrabold tracking-widest opacity-80"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            21
                          </span>
                        </div>
                      )}
                      {isTaxiway && (
                        <div className="absolute inset-0 pointer-events-none flex justify-center py-2">
                          <div
                            className="w-0 h-full"
                            style={{
                              borderLeftWidth: '1.5px',
                              borderLeftStyle: 'dashed',
                              borderLeftColor: 'var(--c-warning)',
                              opacity: 0.65,
                            }}
                          />
                        </div>
                      )}
                      <div
                        onPointerDown={(e) => handleZonePointerDown(e, zone)}
                        className={`absolute -top-3.5 left-4 px-3 py-0.5 rounded-full border text-[11px] font-bold tracking-wide uppercase select-none whitespace-nowrap ${
                          editMode ? 'cursor-grab active:cursor-grabbing' : ''
                        }`}
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: isSelected ? 'var(--c-primary)' : 'var(--border-strong)',
                          color: 'var(--text-primary)',
                        }}
                        title={editMode ? 'Geser untuk memindah zona' : undefined}
                      >
                        {zone.label}
                      </div>
                      {zone.tag && (
                        <div
                          className="absolute -top-3.5 right-4 px-2.5 py-0.5 rounded-full border text-[10.5px] font-medium"
                          style={{
                            backgroundColor: 'var(--bg-surface)',
                            borderColor: 'var(--border-hairline)',
                            color: 'var(--text-muted)',
                          }}
                        >
                          {zone.tag}
                        </div>
                      )}
                      {editMode && (
                        <div
                          onPointerDown={(e) => handleZoneResizePointerDown(e, zone)}
                          className="absolute -bottom-1.5 -right-1.5 h-5 w-5 rounded-md border flex items-center justify-center cursor-nwse-resize select-none touch-none shadow-xs"
                          style={{
                            backgroundColor: isSelected ? 'var(--c-primary)' : 'var(--bg-surface)',
                            borderColor: isSelected ? 'var(--c-primary)' : 'var(--border-strong)',
                            color: isSelected ? '#ffffff' : 'var(--text-muted)',
                            zIndex: 12,
                          }}
                          title="Tarik pojok ini untuk memperbesar / memperkecil zona"
                        >
                          <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                            <path
                              d="M2 8L8 2M5.5 8L8 5.5"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                            />
                          </svg>
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Layer 2: SVG Animated Connections */}
                <svg
                  width={canvas.width}
                  height={canvas.height}
                  className="absolute inset-0 pointer-events-none"
                  style={{ overflow: 'visible', zIndex: 10 }}
                >
                  <defs>
                    {(Object.keys(GRID_TONE_STYLES) as GridTone[]).map((tone) => (
                      <marker
                        key={tone}
                        id={`arrow-${tone}`}
                        viewBox="0 0 10 10"
                        refX="8"
                        refY="5"
                        markerWidth="6.5"
                        markerHeight="6.5"
                        orient="auto-start-reverse"
                      >
                        <path d="M 0 1.2 L 9 5 L 0 8.8 z" fill={GRID_TONE_STYLES[tone].stroke} />
                      </marker>
                    ))}
                  </defs>

                  {/* Optional AGL Lamp & PAPI Markers */}
                  {(aglMarkers || []).map((m) => {
                    const visible = isLayerActive(m.layerId);
                    const colorMap: Record<typeof m.kind, string> = {
                      rel_c1: 'var(--c-warning)',
                      rel_c2: 'var(--c-secondary)',
                      threshold: 'var(--c-success)',
                      end_light: 'var(--c-error)',
                      rtil: 'var(--text-primary)',
                      papi: 'var(--c-error)',
                      twy: 'var(--c-primary)',
                      apron: 'var(--c-primary)',
                      floodlight: 'var(--c-primary)',
                    };
                    const fill = colorMap[m.kind] || 'var(--c-primary)';
                    return (
                      <g key={m.id} opacity={visible ? 0.95 : 0.14}>
                        {m.kind === 'papi' ? (
                          <rect
                            x={m.x - 4}
                            y={m.y - 3.5}
                            width={8}
                            height={7}
                            rx={1.5}
                            fill={fill}
                            stroke="var(--bg-surface)"
                            strokeWidth={1}
                          />
                        ) : m.kind === 'floodlight' ? (
                          <>
                            <circle
                              cx={m.x}
                              cy={m.y}
                              r={5.5}
                              fill="var(--c-primary-bg)"
                              stroke={fill}
                              strokeWidth={1.8}
                            />
                            <circle cx={m.x} cy={m.y} r={2} fill={fill} />
                          </>
                        ) : (
                          <circle
                            cx={m.x}
                            cy={m.y}
                            r={m.kind === 'rtil' ? 3.8 : 3.2}
                            fill={m.kind === 'rtil' ? 'var(--bg-surface)' : fill}
                            stroke={m.kind === 'rtil' ? fill : 'var(--bg-surface)'}
                            strokeWidth={m.kind === 'rtil' ? 1.5 : 0.9}
                          />
                        )}
                        {m.label && (
                          <text
                            x={m.x}
                            y={m.kind === 'papi' ? m.y + 13 : m.y - 9}
                            textAnchor="middle"
                            fontSize="9"
                            fontWeight="700"
                            fill="var(--text-secondary)"
                          >
                            {m.label}
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {edges.map((edge) => {
                    const fromNode = nodeById.get(edge.from);
                    const toNode = nodeById.get(edge.to);
                    if (!fromNode || !toNode) return null;

                    const pts = buildEdgePathPoints(
                      fromNode,
                      toNode,
                      edge.fromAnchor,
                      edge.toAnchor,
                      edge.waypoints
                    );
                    const d = pointsToSvgPath(pts);
                    const toneStyle = GRID_TONE_STYLES[edge.tone] ?? GRID_TONE_STYLES.blue;
                    const isSelected = selected?.type === 'edge' && selected.id === edge.id;
                    const dyn = computeDynamicEdgeFlow(edge, nodes, editMode ? {} : switchPreview);
                    const layerOn = isLayerActive(edge.layerId);

                    return (
                      <g
                        key={edge.id}
                        opacity={layerOn || isSelected ? 1 : 0.14}
                        className={editMode ? 'pointer-events-auto cursor-pointer' : ''}
                        onClick={(e) => {
                          if (!editMode) return;
                          e.stopPropagation();
                          setSelected({ type: 'edge', id: edge.id });
                        }}
                      >
                        {/* Invisible wide hit-area for easier clicking in Edit Mode */}
                        {editMode && (
                          <path d={d} fill="none" stroke="transparent" strokeWidth={16} />
                        )}
                        {/* Subtle base wire */}
                        <path
                          d={d}
                          fill="none"
                          stroke={
                            isSelected
                              ? 'var(--c-primary)'
                              : dyn.energized
                                ? toneStyle.stroke
                                : 'var(--wire-idle)'
                          }
                          strokeOpacity={dyn.animated ? 0.28 : dyn.energized ? 0.72 : 0.45}
                          strokeWidth={isSelected ? 4 : dyn.energized ? 2.6 : 2}
                          strokeDasharray={dyn.style === 'dashed' ? '6 5' : undefined}
                          markerEnd={`url(#arrow-${dyn.energized ? edge.tone : 'slate'})`}
                        />
                        {/* Animated energy flow overlay */}
                        {dyn.animated && layerOn && (
                          <path
                            d={d}
                            fill="none"
                            stroke={toneStyle.stroke}
                            strokeWidth={isSelected ? 3.5 : 2.6}
                            className="flow-forward"
                            markerEnd={`url(#arrow-${edge.tone})`}
                          />
                        )}
                        {/* Draggable Waypoint Handles in Edit Mode when Edge is selected */}
                        {editMode &&
                          isSelected &&
                          (edge.waypoints || []).map((wp, idx) => (
                            <g
                              key={`wp-${edge.id}-${idx}`}
                              className="pointer-events-auto cursor-grab active:cursor-grabbing"
                              onPointerDown={(e) =>
                                handleWaypointPointerDown(e, edge.id, idx, wp.x, wp.y)
                              }
                            >
                              <circle
                                cx={wp.x}
                                cy={wp.y}
                                r={9}
                                fill="var(--c-primary)"
                                fillOpacity={0.22}
                              />
                              <circle
                                cx={wp.x}
                                cy={wp.y}
                                r={5}
                                fill="var(--bg-surface)"
                                stroke="var(--c-primary)"
                                strokeWidth={2.5}
                              />
                            </g>
                          ))}
                      </g>
                    );
                  })}
                </svg>

                {/* Layer 2b: Floating Edge Pill Labels (HTML for crisp typography & theme sync) */}
                {edges.map((edge) => {
                  if (!edge.label) return null;
                  const fromNode = nodeById.get(edge.from);
                  const toNode = nodeById.get(edge.to);
                  if (!fromNode || !toNode) return null;
                  const pts = buildEdgePathPoints(
                    fromNode,
                    toNode,
                    edge.fromAnchor,
                    edge.toAnchor,
                    edge.waypoints
                  );
                  const pos = edge.labelPos ?? getMidpoint(pts);
                  const toneStyle = GRID_TONE_STYLES[edge.tone] ?? GRID_TONE_STYLES.blue;
                  const isSelected = selected?.type === 'edge' && selected.id === edge.id;
                  const layerOn = isLayerActive(edge.layerId);

                  return (
                    <div
                      key={`lbl-${edge.id}`}
                      onPointerDown={(e) => handleEdgeLabelPointerDown(e, edge.id, pos.x, pos.y)}
                      onClick={(e) => {
                        if (!editMode) return;
                        e.stopPropagation();
                        setSelected({ type: 'edge', id: edge.id });
                      }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 text-center select-none transition-opacity ${
                        editMode ? 'cursor-grab active:cursor-grabbing touch-none' : 'pointer-events-none'
                      }`}
                      style={{ left: pos.x, top: pos.y, zIndex: 15, opacity: layerOn || isSelected ? 1 : 0.14 }}
                      title={editMode ? 'Geser untuk memindah posisi label jalur' : undefined}
                    >
                      <div
                        className="px-2.5 py-0.5 rounded-full border text-[10.5px] font-semibold whitespace-nowrap shadow-xs"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: isSelected ? 'var(--c-primary)' : toneStyle.border,
                          color: toneStyle.text,
                        }}
                      >
                        {edge.label}
                      </div>
                      {edge.sublabel && (
                        <div
                          className="mt-0.5 px-2 py-0.5 rounded-md text-[9.5px] whitespace-nowrap"
                          style={{
                            backgroundColor: 'var(--bg-canvas)',
                            color: 'var(--text-muted)',
                          }}
                        >
                          {edge.sublabel}
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Layer 3: Interactive Node UI Cards */}
                {nodes.map((node) => {
                  const toneStyle = GRID_TONE_STYLES[node.tone] ?? GRID_TONE_STYLES.blue;
                  const Icon = GRID_ICON_MAP[node.icon] ?? GRID_ICON_MAP.zap;
                  const isSelected = selected?.type === 'node' && selected.id === node.id;

                  // Proportional inner scaling so shrinking a node scales all elements inside cleanly
                  const baseDim: Record<GridNodeKind, { w: number; h: number }> = {
                    device: { w: 186, h: 106 },
                    switch: { w: 162, h: 166 },
                    inverter: { w: 222, h: 142 },
                    loads: { w: 296, h: 142 },
                    breaker: { w: 68, h: 82 },
                    solar: { w: 204, h: 124 },
                    wind: { w: 204, h: 124 },
                    battery: { w: 204, h: 124 },
                    genset: { w: 204, h: 114 },
                    grid: { w: 190, h: 114 },
                    sensor: { w: 190, h: 110 },
                  };
                  const refDim = baseDim[node.kind] ?? { w: 180, h: 100 };
                  const contentScale = Math.max(
                    0.5,
                    Math.min(1, node.width / refDim.w, node.height / refDim.h)
                  );

                  return (
                    <div
                      key={node.id}
                      onPointerDown={(e) => handleNodePointerDown(e, node)}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelected({ type: 'node', id: node.id });
                      }}
                      className={`absolute rounded-xl border select-none transition-shadow ${
                        editMode ? 'cursor-grab active:cursor-grabbing touch-none' : 'cursor-pointer ui-hover-card'
                      }`}
                      style={{
                        left: node.x,
                        top: node.y,
                        width: node.width,
                        height: node.height,
                        zIndex: isSelected ? 25 : 20,
                        backgroundColor:
                          node.kind === 'inverter'
                            ? 'color-mix(in srgb, var(--c-primary-bg) 45%, var(--bg-surface))'
                            : 'var(--bg-surface)',
                        borderColor: isSelected
                          ? 'var(--c-primary)'
                          : node.kind === 'inverter'
                            ? toneStyle.border
                            : 'var(--border-hairline)',
                        borderWidth: node.kind === 'inverter' || isSelected ? '2px' : '1px',
                        borderLeftWidth:
                          node.kind === 'breaker' || node.kind === 'loads' ? undefined : '4px',
                        borderLeftColor:
                          node.kind === 'breaker' || node.kind === 'loads' ? undefined : toneStyle.accent,
                        boxShadow: isSelected
                          ? '0 0 0 3px var(--c-primary-bg), var(--shadow-card)'
                          : 'var(--shadow-card)',
                      }}
                    >
                      <div
                        className="h-full w-full overflow-hidden rounded-[10px]"
                      >
                        <div
                          className="flex flex-col justify-between"
                          style={{
                            width: `${100 / contentScale}%`,
                            height: `${100 / contentScale}%`,
                            transform: contentScale < 0.99 ? `scale(${contentScale})` : undefined,
                            transformOrigin: 'top left',
                            padding: node.kind === 'breaker' ? '8px 6px' : '10px 12px',
                          }}
                        >
                      {/* Breaker Compact Card */}
                      {node.kind === 'breaker' ? (
                        <div className="flex flex-col items-center justify-center text-center h-full gap-1">
                          <div
                            className="h-6 w-6 rounded-lg flex items-center justify-center"
                            style={{ backgroundColor: toneStyle.bg, color: toneStyle.text }}
                          >
                            <Icon className="h-3.5 w-3.5" />
                          </div>
                          <div
                            className="text-[10.5px] font-bold leading-tight tracking-tight"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {node.title}
                          </div>
                          {node.subtitle && (
                            <div
                              className="text-[9.5px] font-data leading-tight"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              {node.subtitle}
                            </div>
                          )}
                        </div>
                      ) : (
                        <>
                          {/* Header Row: Badge + Title + Icon */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2 min-w-0">
                              {node.badge && (
                                <span
                                  className="h-5 w-5 rounded-full text-[10.5px] font-bold flex items-center justify-center shrink-0 text-white mt-0.5"
                                  style={{ backgroundColor: toneStyle.accent }}
                                >
                                  {node.badge}
                                </span>
                              )}
                              <div className="min-w-0">
                                <div
                                  className="text-[12px] font-bold tracking-tight leading-snug truncate"
                                  style={{ color: 'var(--text-primary)' }}
                                >
                                  {node.title}
                                </div>
                                {node.subtitle && (
                                  <div
                                    className="text-[10px] font-data leading-tight mt-0.5 truncate"
                                    style={{
                                      color:
                                        node.kind === 'inverter'
                                          ? toneStyle.text
                                          : 'var(--text-muted)',
                                    }}
                                  >
                                    {node.subtitle}
                                  </div>
                                )}
                              </div>
                            </div>
                            <div
                              className="h-7 w-7 rounded-lg flex items-center justify-center shrink-0"
                              style={{ backgroundColor: toneStyle.bg, color: toneStyle.text }}
                            >
                              <Icon className="h-3.5 w-3.5" />
                            </div>
                          </div>

                          {/* Status Pill */}
                          {node.statusLabel && (
                            <div className="mt-2">
                              <span
                                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-semibold"
                                style={{
                                  backgroundColor: toneStyle.bg,
                                  borderColor: toneStyle.border,
                                  color: toneStyle.text,
                                }}
                              >
                                <span
                                  className="h-1.5 w-1.5 rounded-full"
                                  style={{ backgroundColor: toneStyle.accent }}
                                />
                                {node.statusLabel}
                              </span>
                            </div>
                          )}

                          {/* Switch Positions (Saklar Pemilih) — Interactive ON/OFF selector */}
                          {node.kind === 'switch' && node.switchPositions && (
                            <div
                              className="mt-2 rounded-lg p-1.5 space-y-1 border"
                              style={{
                                backgroundColor: 'var(--bg-subtle)',
                                borderColor: 'var(--border-hairline)',
                              }}
                            >
                              {node.switchPositions.map((pos) => {
                                const activeKey = getSwitchActiveKey(
                                  node,
                                  editMode ? {} : switchPreview
                                );
                                const isActive = activeKey === pos.key;
                                const isOffOption = isSwitchPositionOff(pos.key, pos.label);
                                return (
                                  <button
                                    key={pos.key}
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleSelectSwitchPosition(node.id, pos.key);
                                    }}
                                    className="w-full flex items-center justify-between gap-1 px-1.5 py-1 rounded text-[10.5px] font-data text-left cursor-pointer transition-colors"
                                    style={{
                                      backgroundColor: isActive
                                        ? isOffOption
                                          ? 'var(--c-error-bg)'
                                          : 'var(--c-success-bg)'
                                        : 'transparent',
                                      color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
                                      fontWeight: isActive ? 700 : 500,
                                    }}
                                    title="Klik untuk mengaktifkan posisi saklar ini"
                                  >
                                    <span className="truncate">
                                      {pos.key} — {pos.label}
                                    </span>
                                    <div className="flex items-center gap-1 shrink-0">
                                      {pos.badge && (
                                        <span
                                          className="text-[8.5px] px-1 py-0.2 rounded font-bold"
                                          style={{
                                            backgroundColor: 'var(--c-primary-bg)',
                                            color: 'var(--c-primary)',
                                          }}
                                        >
                                          {pos.badge}
                                        </span>
                                      )}
                                      <span
                                        className="text-[8.5px] px-1.5 py-0.2 rounded font-bold uppercase"
                                        style={{
                                          backgroundColor: isActive
                                            ? isOffOption
                                              ? 'var(--c-error)'
                                              : 'var(--c-success)'
                                            : 'var(--bg-elevated)',
                                          color: isActive ? '#ffffff' : 'var(--text-muted)',
                                        }}
                                      >
                                        {isActive ? (isOffOption ? 'OFF' : 'ON') : 'OFF'}
                                      </span>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {/* Specs list (Inverter, Solar, Wind, Battery, Genset, Grid, Sensor, Device) */}
                          {node.kind !== 'switch' &&
                            node.kind !== 'loads' &&
                            node.specs &&
                            node.specs.length > 0 && (
                            <div className="mt-1.5 space-y-0.5">
                              {node.specs.map((spec, idx) => (
                                <div
                                  key={idx}
                                  className="text-[10px] leading-snug truncate"
                                  style={{
                                    color: idx === 0 ? 'var(--text-primary)' : 'var(--text-secondary)',
                                    fontWeight: idx === 0 ? 600 : 400,
                                  }}
                                >
                                  {spec}
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Load List (MDP Melayani) */}
                          {node.kind === 'loads' && node.loadItems && node.loadItems.length > 0 && (
                            <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
                              {node.loadItems.map((item, idx) => (
                                <div
                                  key={idx}
                                  className="flex items-center gap-1.5 text-[11px] truncate"
                                  style={{ color: 'var(--text-secondary)' }}
                                >
                                  <span
                                    className="h-1.5 w-1.5 rounded-full shrink-0"
                                    style={{ backgroundColor: toneStyle.accent }}
                                  />
                                  <span className="truncate">{item}</span>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Live Telemetry Strip */}
                          {getTelemetryBadge(node)}
                        </>
                      )}
                        </div>
                      </div>
                      {editMode && isSelected && (
                        <div
                          onPointerDown={(e) => handleNodeResizePointerDown(e, node)}
                          className="absolute -bottom-1.5 -right-1.5 h-4 w-4 rounded border flex items-center justify-center cursor-nwse-resize select-none touch-none shadow-xs"
                          style={{
                            backgroundColor: 'var(--c-primary)',
                            borderColor: 'var(--bg-surface)',
                            color: '#ffffff',
                            zIndex: 30,
                          }}
                          title="Tarik pojok ini untuk mengubah ukuran card"
                        >
                          <svg width="8" height="8" viewBox="0 0 10 10" fill="none">
                            <path
                              d="M2 8L8 2M5.5 8L8 5.5"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                            />
                          </svg>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Switch Simulation Bar + Selected Node Quick Footer in View Mode */}
          {!editMode && (Object.keys(switchPreview).length > 0 || selectedNode) && (
            <div
              className="px-4 py-2.5 border-t flex flex-wrap items-center justify-between gap-2 text-xs"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div className="flex flex-wrap items-center gap-2">
                {Object.keys(switchPreview).length > 0 ? (
                  <span className="font-semibold" style={{ color: 'var(--c-warning-text)' }}>
                    Posisi saklar pemilih diubah (simulasi aliran aktif).
                  </span>
                ) : selectedNode ? (
                  <>
                    <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
                      {selectedNode.badge ? `#${selectedNode.badge} ` : ''}
                      {selectedNode.title}
                    </span>
                    {selectedNode.subtitle && (
                      <span style={{ color: 'var(--text-muted)' }}>• {selectedNode.subtitle}</span>
                    )}
                  </>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                {Object.keys(switchPreview).length > 0 && (
                  <>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={handleSaveSwitchPreview}
                        disabled={saving}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-white cursor-pointer disabled:opacity-60"
                        style={{ backgroundColor: 'var(--c-success)' }}
                      >
                        {saving ? 'Menyimpan...' : 'Simpan Posisi Saklar'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSwitchPreview({})}
                      className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ui-hover-surface"
                      style={{
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      Reset Saklar
                    </button>
                  </>
                )}
                {selectedNode && (
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="text-[11px] font-semibold cursor-pointer"
                    style={{ color: 'var(--c-primary)' }}
                  >
                    Tutup sorotan
                  </button>
                )}
              </div>
            </div>
          )}
            </>
          )}
        </div>

        {/* Right Side Inspector Panel (Edit Mode Only) */}
        {editMode && draft && (
          <div className="scada-panel p-4 space-y-4 h-fit xl:sticky xl:top-20 max-h-[78vh] overflow-y-auto">
            <div
              className="pb-2.5 border-b flex items-center justify-between"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                {selected?.type === 'node'
                  ? 'Edit Node'
                  : selected?.type === 'zone'
                    ? 'Edit Zona'
                    : selected?.type === 'edge'
                      ? 'Edit Jalur Koneksi'
                      : selected?.type === 'notes'
                        ? 'Edit Catatan & Peringatan'
                        : 'Info Grid Map'}
              </h3>
              <span className="text-[10.5px] font-data" style={{ color: 'var(--text-muted)' }}>
                {nodes.length} node · {edges.length} jalur
              </span>
            </div>

            {/* Meta Editor */}
            {(!selected || selected.type === 'meta') && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Nama Grid Map
                  </label>
                  <input
                    className="scada-input w-full px-3 py-2 text-xs"
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Subjudul / Ringkasan Kapasitas
                  </label>
                  <input
                    className="scada-input w-full px-3 py-2 text-xs"
                    value={draft.subtitle}
                    onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Kategori
                  </label>
                  <CustomSelect
                    value={draft.category}
                    onChange={(v) => setDraft({ ...draft, category: v })}
                    options={GRID_CATEGORY_OPTIONS}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                      Lebar Kanvas (px)
                    </label>
                    <input
                      type="number"
                      className="scada-input w-full px-2.5 py-1.5 text-xs font-data"
                      value={draft.data.canvas.width}
                      onChange={(e) =>
                        updateDraftPayload((p) => ({
                          ...p,
                          canvas: { ...p.canvas, width: Math.max(700, Number(e.target.value) || 1200) },
                        }))
                      }
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                      Tinggi Kanvas (px)
                    </label>
                    <input
                      type="number"
                      className="scada-input w-full px-2.5 py-1.5 text-xs font-data"
                      value={draft.data.canvas.height}
                      onChange={(e) =>
                        updateDraftPayload((p) => ({
                          ...p,
                          canvas: { ...p.canvas, height: Math.max(400, Number(e.target.value) || 610) },
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Node Editor */}
            {selectedNode && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-[64px_1fr] gap-2">
                  <div>
                    <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                      No.
                    </label>
                    <input
                      className="scada-input w-full px-2.5 py-1.5 text-xs font-data"
                      value={selectedNode.badge || ''}
                      onChange={(e) =>
                        updateDraftPayload((p) => ({
                          ...p,
                          nodes: p.nodes.map((n) =>
                            n.id === selectedNode.id ? { ...n, badge: e.target.value } : n
                          ),
                        }))
                      }
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                      Judul Node
                    </label>
                    <input
                      className="scada-input w-full px-2.5 py-1.5 text-xs"
                      value={selectedNode.title}
                      onChange={(e) =>
                        updateDraftPayload((p) => ({
                          ...p,
                          nodes: p.nodes.map((n) =>
                            n.id === selectedNode.id ? { ...n, title: e.target.value } : n
                          ),
                        }))
                      }
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Subjudul / Spesifikasi Singkat
                  </label>
                  <input
                    className="scada-input w-full px-2.5 py-1.5 text-xs"
                    value={selectedNode.subtitle || ''}
                    onChange={(e) =>
                      updateDraftPayload((p) => ({
                        ...p,
                        nodes: p.nodes.map((n) =>
                          n.id === selectedNode.id ? { ...n, subtitle: e.target.value } : n
                        ),
                      }))
                    }
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                      Jenis Card
                    </label>
                    <CustomSelect
                      value={selectedNode.kind}
                      onChange={(v) =>
                        updateDraftPayload((p) => ({
                          ...p,
                          nodes: p.nodes.map((n) =>
                            n.id === selectedNode.id ? { ...n, kind: v as GridNodeKind } : n
                          ),
                        }))
                      }
                      options={KIND_OPTIONS}
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                      Warna Aksen
                    </label>
                    <CustomSelect
                      value={selectedNode.tone}
                      onChange={(v) =>
                        updateDraftPayload((p) => ({
                          ...p,
                          nodes: p.nodes.map((n) =>
                            n.id === selectedNode.id ? { ...n, tone: v as GridTone } : n
                          ),
                        }))
                      }
                      options={GRID_TONE_OPTIONS}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                      Ikon
                    </label>
                    <CustomSelect
                      value={selectedNode.icon}
                      onChange={(v) =>
                        updateDraftPayload((p) => ({
                          ...p,
                          nodes: p.nodes.map((n) =>
                            n.id === selectedNode.id ? { ...n, icon: v as GridNodeIcon } : n
                          ),
                        }))
                      }
                      options={GRID_ICON_OPTIONS}
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                      Live Telemetry
                    </label>
                    <CustomSelect
                      value={selectedNode.telemetryBind || 'none'}
                      onChange={(v) =>
                        updateDraftPayload((p) => ({
                          ...p,
                          nodes: p.nodes.map((n) =>
                            n.id === selectedNode.id
                              ? { ...n, telemetryBind: v as GridNode['telemetryBind'] }
                              : n
                          ),
                        }))
                      }
                      options={TELEMETRY_BIND_OPTIONS}
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Badge Status (opsional)
                  </label>
                  <input
                    className="scada-input w-full px-2.5 py-1.5 text-xs"
                    placeholder="cth: Utility Grid, STANDBY, Active Bus"
                    value={selectedNode.statusLabel || ''}
                    onChange={(e) =>
                      updateDraftPayload((p) => ({
                        ...p,
                        nodes: p.nodes.map((n) =>
                          n.id === selectedNode.id ? { ...n, statusLabel: e.target.value } : n
                        ),
                      }))
                    }
                  />
                </div>

                {/* Coordinates & Size */}
                <div className="grid grid-cols-4 gap-1.5">
                  {(['x', 'y', 'width', 'height'] as const).map((field) => (
                    <div key={field}>
                      <label
                        className="block text-[10px] font-semibold uppercase mb-0.5"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {field}
                      </label>
                      <input
                        type="number"
                        className="scada-input w-full px-2 py-1 text-xs font-data"
                        value={selectedNode[field]}
                        onChange={(e) =>
                          updateDraftPayload((p) => ({
                            ...p,
                            nodes: p.nodes.map((n) =>
                              n.id === selectedNode.id
                                ? { ...n, [field]: Number(e.target.value) || 0 }
                                : n
                            ),
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>

                {/* Switch / selector positions editor */}
                {selectedNode.kind === 'switch' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="font-semibold" style={{ color: 'var(--text-secondary)' }}>
                        Posisi Saklar Pemilih (pilih mana yang ON)
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          updateDraftPayload((p) => ({
                            ...p,
                            nodes: p.nodes.map((n) =>
                              n.id === selectedNode.id
                                ? {
                                    ...n,
                                    switchPositions: [
                                      ...(n.switchPositions || []),
                                      {
                                        key: String((n.switchPositions?.length || 0) + 1),
                                        label: 'POSISI BARU',
                                      },
                                    ],
                                  }
                                : n
                            ),
                          }))
                        }
                        className="text-[11px] font-semibold cursor-pointer"
                        style={{ color: 'var(--c-primary)' }}
                      >
                        + Tambah Posisi
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {(selectedNode.switchPositions || []).map((sp, idx) => {
                        const isOffOpt = isSwitchPositionOff(sp.key, sp.label);
                        return (
                          <div
                            key={`${sp.key}-${idx}`}
                            className="p-2 rounded-xl border flex items-center gap-1.5"
                            style={{
                              backgroundColor: 'var(--bg-subtle)',
                              borderColor: sp.active ? 'var(--c-primary)' : 'var(--border-hairline)',
                            }}
                          >
                            <button
                              type="button"
                              onClick={() => handleSelectSwitchPosition(selectedNode.id, sp.key)}
                              className="px-2 py-1 rounded-md text-[10px] font-bold uppercase shrink-0 cursor-pointer"
                              style={{
                                backgroundColor: sp.active
                                  ? isOffOpt
                                    ? 'var(--c-error)'
                                    : 'var(--c-success)'
                                  : 'var(--bg-elevated)',
                                color: sp.active ? '#ffffff' : 'var(--text-muted)',
                              }}
                              title="Klik untuk mengaktifkan posisi ini"
                            >
                              {sp.active ? (isOffOpt ? 'OFF' : 'ON') : 'OFF'}
                            </button>
                            <input
                              className="scada-input w-10 px-1.5 py-1 text-[11px] font-data text-center"
                              value={sp.key}
                              onChange={(e) =>
                                updateDraftPayload((p) => ({
                                  ...p,
                                  nodes: p.nodes.map((n) =>
                                    n.id === selectedNode.id && n.switchPositions
                                      ? {
                                          ...n,
                                          switchPositions: n.switchPositions.map((item, i) =>
                                            i === idx ? { ...item, key: e.target.value } : item
                                          ),
                                        }
                                      : n
                                  ),
                                }))
                              }
                            />
                            <input
                              className="scada-input flex-1 min-w-0 px-2 py-1 text-[11px]"
                              value={sp.label}
                              onChange={(e) =>
                                updateDraftPayload((p) => ({
                                  ...p,
                                  nodes: p.nodes.map((n) =>
                                    n.id === selectedNode.id && n.switchPositions
                                      ? {
                                          ...n,
                                          switchPositions: n.switchPositions.map((item, i) =>
                                            i === idx ? { ...item, label: e.target.value } : item
                                          ),
                                        }
                                      : n
                                  ),
                                }))
                              }
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateDraftPayload((p) => ({
                                  ...p,
                                  nodes: p.nodes.map((n) =>
                                    n.id === selectedNode.id && n.switchPositions
                                      ? {
                                          ...n,
                                          switchPositions: n.switchPositions.filter((_, i) => i !== idx),
                                        }
                                      : n
                                  ),
                                }))
                              }
                              className="p-1 rounded cursor-pointer shrink-0"
                              style={{ color: 'var(--c-error)' }}
                              title="Hapus posisi"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Load items editor */}
                {selectedNode.kind === 'loads' && (
                  <div>
                    <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                      Daftar Beban (1 baris = 1 item)
                    </label>
                    <textarea
                      rows={5}
                      className="scada-input w-full px-2.5 py-1.5 text-xs"
                      value={(selectedNode.loadItems || []).join('\n')}
                      onChange={(e) =>
                        updateDraftPayload((p) => ({
                          ...p,
                          nodes: p.nodes.map((n) =>
                            n.id === selectedNode.id
                              ? {
                                  ...n,
                                  loadItems: e.target.value
                                    .split('\n')
                                    .map((s) => s.trim())
                                    .filter(Boolean),
                                }
                              : n
                          ),
                        }))
                      }
                    />
                  </div>
                )}

                {/* Specs editor for Inverter / Solar / Wind / Battery / Genset / Grid / Sensor / Device */}
                {selectedNode.kind !== 'switch' &&
                  selectedNode.kind !== 'loads' &&
                  selectedNode.kind !== 'breaker' && (
                  <div>
                    <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                      Baris Spesifikasi (1 baris = 1 poin)
                    </label>
                    <textarea
                      rows={4}
                      className="scada-input w-full px-2.5 py-1.5 text-xs"
                      value={(selectedNode.specs || []).join('\n')}
                      onChange={(e) =>
                        updateDraftPayload((p) => ({
                          ...p,
                          nodes: p.nodes.map((n) =>
                            n.id === selectedNode.id
                              ? {
                                  ...n,
                                  specs: e.target.value
                                    .split('\n')
                                    .map((s) => s.trim())
                                    .filter(Boolean),
                                }
                              : n
                          ),
                        }))
                      }
                    />
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    updateDraftPayload((p) => ({
                      ...p,
                      nodes: p.nodes.filter((n) => n.id !== selectedNode.id),
                      edges: p.edges.filter(
                        (ed) => ed.from !== selectedNode.id && ed.to !== selectedNode.id
                      ),
                    }));
                    setSelected({ type: 'meta' });
                  }}
                  className="w-full py-2 rounded-xl border text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--c-error-bg)',
                    borderColor: 'var(--c-error)',
                    color: 'var(--c-error)',
                  }}
                >
                  Hapus Node Ini
                </button>
              </div>
            )}

            {/* Zone Editor */}
            {selectedZone && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Label Zona / Gedung
                  </label>
                  <input
                    className="scada-input w-full px-2.5 py-1.5 text-xs"
                    value={selectedZone.label}
                    onChange={(e) =>
                      updateDraftPayload((p) => ({
                        ...p,
                        zones: p.zones.map((z) =>
                          z.id === selectedZone.id ? { ...z, label: e.target.value } : z
                        ),
                      }))
                    }
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Tag Kanan (opsional, cth: ±2 m dari Gedung A)
                  </label>
                  <input
                    className="scada-input w-full px-2.5 py-1.5 text-xs"
                    value={selectedZone.tag || ''}
                    onChange={(e) =>
                      updateDraftPayload((p) => ({
                        ...p,
                        zones: p.zones.map((z) =>
                          z.id === selectedZone.id ? { ...z, tag: e.target.value } : z
                        ),
                      }))
                    }
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Warna Border Zona
                  </label>
                  <CustomSelect
                    value={selectedZone.tone}
                    onChange={(v) =>
                      updateDraftPayload((p) => ({
                        ...p,
                        zones: p.zones.map((z) =>
                          z.id === selectedZone.id ? { ...z, tone: v as GridTone } : z
                        ),
                      }))
                    }
                    options={GRID_TONE_OPTIONS}
                  />
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['x', 'y', 'width', 'height'] as const).map((field) => (
                    <div key={field}>
                      <label
                        className="block text-[10px] font-semibold uppercase mb-0.5"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {field}
                      </label>
                      <input
                        type="number"
                        className="scada-input w-full px-2 py-1 text-xs font-data"
                        value={selectedZone[field]}
                        onChange={(e) =>
                          updateDraftPayload((p) => ({
                            ...p,
                            zones: p.zones.map((z) =>
                              z.id === selectedZone.id
                                ? { ...z, [field]: Number(e.target.value) || 0 }
                                : z
                            ),
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    updateDraftPayload((p) => ({
                      ...p,
                      zones: p.zones.filter((z) => z.id !== selectedZone.id),
                    }));
                    setSelected({ type: 'meta' });
                  }}
                  className="w-full py-2 rounded-xl border text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--c-error-bg)',
                    borderColor: 'var(--c-error)',
                    color: 'var(--c-error)',
                  }}
                >
                  Hapus Zona Ini
                </button>
              </div>
            )}

            {/* Edge Editor */}
            {selectedEdge && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                      Dari Node
                    </label>
                    <CustomSelect
                      value={selectedEdge.from}
                      onChange={(v) =>
                        updateDraftPayload((p) => ({
                          ...p,
                          edges: p.edges.map((ed) =>
                            ed.id === selectedEdge.id ? { ...ed, from: v } : ed
                          ),
                        }))
                      }
                      options={nodes.map((n) => ({ value: n.id, label: n.title }))}
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                      Ke Node
                    </label>
                    <CustomSelect
                      value={selectedEdge.to}
                      onChange={(v) =>
                        updateDraftPayload((p) => ({
                          ...p,
                          edges: p.edges.map((ed) =>
                            ed.id === selectedEdge.id ? { ...ed, to: v } : ed
                          ),
                        }))
                      }
                      options={nodes.map((n) => ({ value: n.id, label: n.title }))}
                    />
                  </div>
                </div>

                {layers && layers.length > 0 && (
                  <div>
                    <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                      Layer Kabel
                    </label>
                    <CustomSelect
                      value={selectedEdge.layerId || ''}
                      onChange={(v) =>
                        updateDraftPayload((p) => ({
                          ...p,
                          edges: p.edges.map((ed) =>
                            ed.id === selectedEdge.id ? { ...ed, layerId: v || undefined } : ed
                          ),
                        }))
                      }
                      options={[
                        { value: '', label: 'Tanpa Layer (Selalu Tampil)' },
                        ...layers.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })),
                      ]}
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                      Titik Keluar
                    </label>
                    <CustomSelect
                      value={selectedEdge.fromAnchor}
                      onChange={(v) =>
                        updateDraftPayload((p) => ({
                          ...p,
                          edges: p.edges.map((ed) =>
                            ed.id === selectedEdge.id
                              ? { ...ed, fromAnchor: v as GridAnchor }
                              : ed
                          ),
                        }))
                      }
                      options={ANCHOR_OPTIONS}
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                      Titik Masuk
                    </label>
                    <CustomSelect
                      value={selectedEdge.toAnchor}
                      onChange={(v) =>
                        updateDraftPayload((p) => ({
                          ...p,
                          edges: p.edges.map((ed) =>
                            ed.id === selectedEdge.id
                              ? { ...ed, toAnchor: v as GridAnchor }
                              : ed
                          ),
                        }))
                      }
                      options={ANCHOR_OPTIONS}
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Label Jalur
                  </label>
                  <input
                    className="scada-input w-full px-2.5 py-1.5 text-xs"
                    value={selectedEdge.label || ''}
                    onChange={(e) =>
                      updateDraftPayload((p) => ({
                        ...p,
                        edges: p.edges.map((ed) =>
                          ed.id === selectedEdge.id ? { ...ed, label: e.target.value } : ed
                        ),
                      }))
                    }
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                      Warna Jalur
                    </label>
                    <CustomSelect
                      value={selectedEdge.tone}
                      onChange={(v) =>
                        updateDraftPayload((p) => ({
                          ...p,
                          edges: p.edges.map((ed) =>
                            ed.id === selectedEdge.id ? { ...ed, tone: v as GridTone } : ed
                          ),
                        }))
                      }
                      options={GRID_TONE_OPTIONS}
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                      Gaya Garis
                    </label>
                    <CustomSelect
                      value={selectedEdge.style}
                      onChange={(v) =>
                        updateDraftPayload((p) => ({
                          ...p,
                          edges: p.edges.map((ed) =>
                            ed.id === selectedEdge.id
                              ? { ...ed, style: v as 'solid' | 'dashed' }
                              : ed
                          ),
                        }))
                      }
                      options={[
                        { value: 'solid', label: 'Solid (Utama)' },
                        { value: 'dashed', label: 'Putus-putus (Standby/Aux)' },
                      ]}
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={selectedEdge.animated}
                    onChange={(e) =>
                      updateDraftPayload((p) => ({
                        ...p,
                        edges: p.edges.map((ed) =>
                          ed.id === selectedEdge.id ? { ...ed, animated: e.target.checked } : ed
                        ),
                      }))
                    }
                  />
                  <span style={{ color: 'var(--text-secondary)' }}>Aktifkan animasi aliran daya</span>
                </label>

                {/* Waypoints (Titik Belok Jalur) Editor */}
                <div
                  className="pt-2 border-t space-y-2"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      Titik Belok Jalur ({selectedEdge.waypoints?.length || 0})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const fromN = nodeById.get(selectedEdge.from);
                        const toN = nodeById.get(selectedEdge.to);
                        if (!fromN || !toN) return;
                        const pts = buildEdgePathPoints(
                          fromN,
                          toN,
                          selectedEdge.fromAnchor,
                          selectedEdge.toAnchor,
                          selectedEdge.waypoints
                        );
                        const mid = getMidpoint(pts);
                        updateDraftPayload((p) => ({
                          ...p,
                          edges: p.edges.map((ed) =>
                            ed.id === selectedEdge.id
                              ? { ...ed, waypoints: [...(ed.waypoints || []), mid] }
                              : ed
                          ),
                        }));
                      }}
                      className="text-[11px] font-semibold cursor-pointer"
                      style={{ color: 'var(--c-primary)' }}
                    >
                      + Tambah Titik Belok
                    </button>
                  </div>
                  <p className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                    Geser bulatan biru titik belok atau label jalur langsung di kanvas.
                  </p>
                  {(selectedEdge.waypoints || []).map((wp, idx) => (
                    <div key={idx} className="grid grid-cols-[24px_1fr_1fr_28px] gap-1.5 items-center">
                      <span className="text-[10px] font-data" style={{ color: 'var(--text-muted)' }}>
                        #{idx + 1}
                      </span>
                      <input
                        type="number"
                        className="scada-input px-2 py-1 text-xs font-data"
                        value={wp.x}
                        onChange={(e) =>
                          updateDraftPayload((p) => ({
                            ...p,
                            edges: p.edges.map((ed) => {
                              if (ed.id !== selectedEdge.id) return ed;
                              const next = [...(ed.waypoints || [])];
                              next[idx] = { ...next[idx], x: Number(e.target.value) || 0 };
                              return { ...ed, waypoints: next };
                            }),
                          }))
                        }
                      />
                      <input
                        type="number"
                        className="scada-input px-2 py-1 text-xs font-data"
                        value={wp.y}
                        onChange={(e) =>
                          updateDraftPayload((p) => ({
                            ...p,
                            edges: p.edges.map((ed) => {
                              if (ed.id !== selectedEdge.id) return ed;
                              const next = [...(ed.waypoints || [])];
                              next[idx] = { ...next[idx], y: Number(e.target.value) || 0 };
                              return { ...ed, waypoints: next };
                            }),
                          }))
                        }
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateDraftPayload((p) => ({
                            ...p,
                            edges: p.edges.map((ed) =>
                              ed.id === selectedEdge.id
                                ? {
                                    ...ed,
                                    waypoints: (ed.waypoints || []).filter((_, i) => i !== idx),
                                  }
                                : ed
                            ),
                          }))
                        }
                        className="p-1 rounded cursor-pointer"
                        style={{ color: 'var(--c-error)' }}
                        title="Hapus titik belok"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                  {selectedEdge.labelPos && (
                    <button
                      type="button"
                      onClick={() =>
                        updateDraftPayload((p) => ({
                          ...p,
                          edges: p.edges.map((ed) =>
                            ed.id === selectedEdge.id ? { ...ed, labelPos: undefined } : ed
                          ),
                        }))
                      }
                      className="text-[11px] font-semibold cursor-pointer"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Reset posisi label ke tengah jalur
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    updateDraftPayload((p) => ({
                      ...p,
                      edges: p.edges.filter((ed) => ed.id !== selectedEdge.id),
                    }));
                    setSelected({ type: 'meta' });
                  }}
                  className="w-full py-2 rounded-xl border text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--c-error-bg)',
                    borderColor: 'var(--c-error)',
                    color: 'var(--c-error)',
                  }}
                >
                  Hapus Jalur Ini
                </button>
              </div>
            )}

            {/* Notes & Safety Warning Editor */}
            {selected?.type === 'notes' && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Judul Panel Keterangan
                  </label>
                  <input
                    className="scada-input w-full px-2.5 py-1.5 text-xs"
                    value={draft.data.notesTitle}
                    onChange={(e) =>
                      updateDraftPayload((p) => ({ ...p, notesTitle: e.target.value }))
                    }
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      Poin Cara Kerja
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateDraftPayload((p) => ({
                          ...p,
                          notes: [
                            ...p.notes,
                            { id: `note-${Date.now()}`, title: 'Kondisi Baru:', body: 'Penjelasan...' },
                          ],
                        }))
                      }
                      className="text-[11px] font-semibold cursor-pointer"
                      style={{ color: 'var(--c-primary)' }}
                    >
                      + Tambah Poin
                    </button>
                  </div>
                  {draft.data.notes.map((n) => (
                    <div
                      key={n.id}
                      className="p-2.5 rounded-xl border space-y-1.5"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    >
                      <div className="flex items-center gap-1.5">
                        <input
                          className="scada-input flex-1 px-2 py-1 text-xs font-semibold"
                          value={n.title}
                          onChange={(e) =>
                            updateDraftPayload((p) => ({
                              ...p,
                              notes: p.notes.map((item) =>
                                item.id === n.id ? { ...item, title: e.target.value } : item
                              ),
                            }))
                          }
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateDraftPayload((p) => ({
                              ...p,
                              notes: p.notes.filter((item) => item.id !== n.id),
                            }))
                          }
                          className="p-1 rounded cursor-pointer"
                          style={{ color: 'var(--c-error)' }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        className="scada-input w-full px-2 py-1 text-xs"
                        value={n.body}
                        onChange={(e) =>
                          updateDraftPayload((p) => ({
                            ...p,
                            notes: p.notes.map((item) =>
                              item.id === n.id ? { ...item, body: e.target.value } : item
                            ),
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>

                <div>
                  <label className="block font-semibold mb-1" style={{ color: 'var(--c-error)' }}>
                    Peringatan Keselamatan (Kotak Merah)
                  </label>
                  <textarea
                    rows={3}
                    className="scada-input w-full px-2.5 py-1.5 text-xs"
                    value={draft.data.warningText || ''}
                    onChange={(e) =>
                      updateDraftPayload((p) => ({ ...p, warningText: e.target.value }))
                    }
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Optional Stuklis Bangunan & Rekap AGL Panel (Site Map) */}
      {((stuklis && stuklis.length > 0) || (aglSummary && aglSummary.length > 0)) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {stuklis && stuklis.length > 0 && (
            <div className="scada-panel p-5 lg:col-span-7 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3
                  className="text-xs sm:text-[13px] font-bold tracking-wider uppercase"
                  style={{ color: 'var(--c-primary)' }}
                >
                  STUKLIS BANGUNAN & FASILITAS (KODE LAYOUT)
                </h3>
                <span
                  className="text-[11px] font-data px-2 py-0.5 rounded-full"
                  style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-muted)' }}
                >
                  {stuklis.length} fasilitas
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr
                      className="border-b text-left text-[10.5px] uppercase tracking-wider"
                      style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-muted)' }}
                    >
                      <th className="py-2 pr-3 font-bold">Kode</th>
                      <th className="py-2 pr-3 font-bold">Nama Bangunan / Fasilitas</th>
                      <th className="py-2 font-bold">Dimensi / Catatan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stuklis.map((row) => (
                      <tr
                        key={row.code}
                        className="border-b last:border-b-0"
                        style={{ borderColor: 'var(--border-hairline)' }}
                      >
                        <td className="py-2 pr-3 font-data font-bold" style={{ color: 'var(--c-primary)' }}>
                          {row.code}
                        </td>
                        <td className="py-2 pr-3 font-medium" style={{ color: 'var(--text-primary)' }}>
                          {row.name}
                        </td>
                        <td className="py-2 font-data" style={{ color: 'var(--text-muted)' }}>
                          {row.dimension}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {aglSummary && aglSummary.length > 0 && (
            <div className="scada-panel p-5 lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3
                  className="text-xs sm:text-[13px] font-bold tracking-wider uppercase"
                  style={{ color: 'var(--c-primary)' }}
                >
                  SIMBOL & REKAP AGL (TOTAL 122 UNIT)
                </h3>
                <span
                  className="text-[11px] font-data px-2 py-0.5 rounded-full"
                  style={{ backgroundColor: 'var(--c-primary-bg)', color: 'var(--c-primary)' }}
                >
                  RWY 03/21
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                {aglSummary.map((item) => {
                  const t = GRID_TONE_STYLES[item.tone] ?? GRID_TONE_STYLES.blue;
                  return (
                    <div
                      key={item.label}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className={`h-2.5 w-2.5 shrink-0 ${item.shape === 'square' ? 'rounded-[2px]' : 'rounded-full'}`}
                          style={{ backgroundColor: t.accent }}
                        />
                        <span className="truncate font-medium" style={{ color: 'var(--text-primary)' }}>
                          {item.label}
                        </span>
                      </span>
                      <span
                        className="font-data font-bold text-[11px] shrink-0"
                        style={{ color: t.text }}
                      >
                        {item.count}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Bottom Operating Notes & Safety Warning Card */}
      <div className="scada-panel p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3
            className="text-xs sm:text-[13px] font-bold tracking-wider uppercase"
            style={{ color: 'var(--c-primary)' }}
          >
            {notesTitle || 'KETERANGAN — CARA SISTEM BEKERJA'}
          </h3>
          {editMode && (
            <button
              type="button"
              onClick={() => setSelected({ type: 'notes' })}
              className="text-xs font-semibold cursor-pointer"
              style={{ color: 'var(--c-primary)' }}
            >
              Edit Keterangan
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="space-y-3.5">
            {notes.slice(0, Math.ceil(notes.length / 2)).map((item) => (
              <div key={item.id}>
                <div className="text-[13px] font-bold" style={{ color: 'var(--text-primary)' }}>
                  {item.title}
                </div>
                <p className="text-xs leading-relaxed mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  {item.body}
                </p>
              </div>
            ))}
          </div>

          <div className="space-y-3.5">
            {notes.slice(Math.ceil(notes.length / 2)).map((item) => (
              <div key={item.id}>
                <div className="text-[13px] font-bold" style={{ color: 'var(--text-primary)' }}>
                  {item.title}
                </div>
                <p className="text-xs leading-relaxed mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  {item.body}
                </p>
              </div>
            ))}

            {warningText && (
              <div
                className="rounded-xl border p-3.5"
                style={{
                  backgroundColor: 'var(--c-error-bg)',
                  borderColor: 'var(--c-error)',
                  borderLeftWidth: '4px',
                }}
              >
                <div
                  className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide"
                  style={{ color: 'var(--c-error)' }}
                >
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  {warningTitle || 'DILARANG:'}
                </div>
                <p className="text-xs leading-relaxed mt-1" style={{ color: 'var(--c-error)' }}>
                  {warningText}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Create New Grid Map Modal */}
      {createMounted && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-[2px] transition-opacity duration-200 ease-out ${
            createVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.55)' }}
          onClick={() => setCreateOpen(false)}
        >
          <form
            onSubmit={handleCreateMap}
            onClick={(e) => e.stopPropagation()}
            className="scada-panel glass-frosted w-full max-w-md p-5 space-y-4 transition-all duration-200 ease-out"
            style={{
              opacity: createVisible ? 1 : 0,
              transform: createVisible ? 'scale(1) translateY(0)' : 'scale(0.96) translateY(6px)',
            }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                Buat Grid Map Baru
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1 rounded-lg cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Nama Grid Map *
                </label>
                <input
                  required
                  className="scada-input w-full px-3 py-2 text-xs"
                  placeholder="cth: Sub-Panel Terminal & Rumah Pompa"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
              </div>

              <div>
                <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Subjudul / Deskripsi Singkat
                </label>
                <input
                  className="scada-input w-full px-3 py-2 text-xs"
                  placeholder="cth: Distribusi 3-Fasa Gedung Terminal"
                  value={newSubtitle}
                  onChange={(e) => setNewSubtitle(e.target.value)}
                />
              </div>

              <div>
                <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Kategori
                </label>
                <CustomSelect
                  value={newCategory}
                  onChange={setNewCategory}
                  options={GRID_CATEGORY_OPTIONS}
                />
              </div>

              <div>
                <label className="block font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Template Awal
                </label>
                <CustomSelect
                  value={newTemplate}
                  onChange={(v) => setNewTemplate(v as 'duplicate' | 'solar_dc' | 'blank')}
                  options={[
                    { value: 'duplicate', label: `Duplikat "${currentMap.name}"` },
                    { value: 'solar_dc', label: 'Template DC Solar PV & Battery Bank' },
                    { value: 'blank', label: 'Kanvas Kosong (2 Node Dasar)' },
                  ]}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer ui-hover-surface"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-secondary)',
                }}
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: 'var(--c-primary)' }}
              >
                {creating ? 'Membuat...' : 'Buat & Buka Editor'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
