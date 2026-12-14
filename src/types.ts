export type NavPage =
  | 'overview'
  | 'gridmap'
  | 'reports'
  | 'diagnostics'
  | 'control'
  | 'crm'
  | 'system'
  | 'users'
  | 'settings';

export type UserRole = 'admin' | 'operator' | 'viewer';

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  role: UserRole;
  email: string;
  phone: string;
  jobTitle: string;
  department: string;
  bio: string;
  avatarUrl: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type ThemeMode = 'light' | 'dark';

export interface EnergyReportRow {
  label: string;
  year: number;
  month: number;
  day: number;
  productionKwh: number;
  consumptionKwh: number;
  peakLoadW: number | null;
  peakLoadTime?: string | null;
  peakPvW: number | null;
  peakSource: 'actual_intraday' | 'unavailable';
  chargeKwh: number;
  dischargeKwh: number;
  gridExportKwh: number;
  gridImportKwh: number;
  fullPowerHours: number;
}

export interface EnergyReportResponse {
  stationId: number;
  period: 'daily' | 'monthly';
  year: number;
  month: number | null;
  generatedAt: string;
  totals: {
    productionKwh: number;
    consumptionKwh: number;
    chargeKwh: number;
    dischargeKwh: number;
    maxPeakLoadW: number | null;
    maxPeakLoadDate?: string | null;
    maxPeakLoadTime?: string | null;
    avgDailyKwh: number;
  };
  rows: EnergyReportRow[];
}

export interface IntradayResponse {
  date: string;
  peakLoadW: number;
  peakLoadTime?: string | null;
  peakPvW: number;
  avgLoadW: number;
  points: Array<{
    time: string;
    timestamp: number;
    pvW: number;
    loadW: number;
    batteryW: number;
    soc: number;
  }>;
}

export interface TelemetryPoint {
  timestamp: number;
  label: string;
  pvW: number;
  loadW: number;
  batteryW: number;
  soc: number;
  l1W: number;
  l2W: number;
  l3W: number;
}

export interface OverviewResponse {
  fetchedAt: number;
  cached: boolean;
  cacheTtlSeconds: number;
  station: {
    id: number;
    name: string;
    locationAddress: string;
    locationLat: number;
    locationLng: number;
    type: string;
    gridInterconnectionType: string;
    installedCapacityKwp: number;
    timezone: string;
    lastUpdateTime: number;
  } | null;
  devices: Array<{
    deviceSn: string;
    deviceId: number;
    deviceType: string;
    connectStatus: number;
    collectionTime: number;
    productId: string;
  }>;
  inverterSn: string | null;
  summary: {
    generationPowerW: number;
    consumptionPowerW: number;
    batteryPowerW: number;
    batterySoc: number;
    gridPowerW: number;
    generatorPowerW: number;
    ratedPowerW: number;
    dailyProductionKwh: number;
    totalProductionKwh: number;
    dailyConsumptionKwh: number;
    totalConsumptionKwh: number;
    dailyChargeKwh: number;
    dailyDischargeKwh: number;
    totalChargeKwh: number;
    totalDischargeKwh: number;
  };
  pvStrings: Array<{
    index: number;
    voltageV: number;
    currentA: number;
    powerW: number;
  }>;
  phases: Array<{
    phase: 'L1 (R)' | 'L2 (S)' | 'L3 (T)';
    gridVoltageV: number;
    gridCurrentA: number;
    loadVoltageV: number;
    loadPowerW: number;
    genVoltageV: number;
    genPowerW: number;
  }>;
  battery: {
    soc: number;
    bmsSoc: number;
    voltageV: number;
    bmsVoltageV: number;
    currentA: number;
    bmsCurrentA: number;
    powerW: number;
    temperatureC: number;
    ratedCapacityAh: number;
    chargeVoltageV: number;
  };
  system: {
    frequencyHz: number;
    acTemperatureC: number;
    gridRelayStatus: string;
    firmwareMain: string;
    firmwareHmi: string;
    protocolVersion: string;
    upsLoadPowerW: number;
  };
  rawCount: number;
  history: TelemetryPoint[];
}

export interface InverterConfigResponse {
  deviceSn: string;
  permissionGranted: boolean;
  permissionCode: string;
  permissionMessage: string;
  system: Record<string, unknown>;
  battery: Record<string, unknown>;
  tou: Record<string, unknown>;
}

export interface MaintenanceTicket {
  id: string;
  title: string;
  category: 'Preventive' | 'Inverter' | 'Battery' | 'Grid/Gen' | 'Inspection';
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  status: 'Open' | 'In Progress' | 'Resolved';
  assignee: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface SiteContact {
  id: string;
  name: string;
  role: string;
  phone: string;
  email: string;
  organization: string;
}

export interface ControlAuditLog {
  id: string;
  timestamp: string;
  deviceSn: string;
  action: string;
  endpoint: string;
  payload: Record<string, unknown>;
  operator: string;
  success: boolean;
  responseCode?: string;
  responseMessage?: string;
}

export interface ApiStatusResponse {
  ok: boolean;
  serverTime: string;
  deye: {
    configured: boolean;
    baseUrl: string;
    hasActiveToken: boolean;
    tokenExpiresAt: number | null;
    cacheActive: boolean;
    lastFetchedAt: number | null;
    cacheTtlSeconds: number;
    lastApiError: string | null;
  };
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
