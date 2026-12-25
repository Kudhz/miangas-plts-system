import crypto from 'crypto';

export interface DeyeConfig {
  baseUrl: string;
  appId: string;
  appSecret: string;
  email: string;
  password: string;
  cacheTtlMs: number;
}

export interface TelemetryMap {
  [key: string]: { value: string; unit: string | null };
}

export interface ParsedOverview {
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
  grid: {
    phases: Array<{
      phase: 'L1 (R)' | 'L2 (S)' | 'L3 (T)';
      voltageV: number;
      currentA: number;
      powerW: number;
    }>;
    totalPowerW: number;
    frequencyHz: number;
    powerFactor: number;
    reactivePowerVar: number;
    relayStatus: string;
    status: string;
    dailyImportKwh: number;
    totalImportKwh: number;
    dailyExportKwh: number;
    totalExportKwh: number;
  };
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
}

const num = (map: TelemetryMap, key: string, fallback = 0): number => {
  const raw = map[key]?.value;
  if (raw === undefined || raw === null || raw === '') return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const str = (map: TelemetryMap, key: string, fallback = '-'): string => {
  return map[key]?.value ?? fallback;
};

export class DeyeCloudClient {
  private config: DeyeConfig;
  private accessToken: string | null = null;
  private tokenExpiresAt = 0;
  private overviewCache: { data: ParsedOverview; expiresAt: number } | null = null;
  private reportCache = new Map<string, { data: unknown; expiresAt: number }>();
  private lastApiError: string | null = null;

  constructor(config: DeyeConfig) {
    this.config = config;
  }

  public getStatus() {
    return {
      configured: Boolean(
        this.config.appId &&
          this.config.appSecret &&
          this.config.email &&
          this.config.password
      ),
      baseUrl: this.config.baseUrl,
      hasActiveToken: Boolean(this.accessToken && Date.now() < this.tokenExpiresAt),
      tokenExpiresAt: this.tokenExpiresAt || null,
      cacheActive: Boolean(this.overviewCache && Date.now() < this.overviewCache.expiresAt),
      lastFetchedAt: this.overviewCache?.data.fetchedAt ?? null,
      cacheTtlSeconds: Math.round(this.config.cacheTtlMs / 1000),
      lastApiError: this.lastApiError,
    };
  }

  private async getAccessToken(forceRefresh = false): Promise<string> {
    if (!forceRefresh && this.accessToken && Date.now() < this.tokenExpiresAt - 60_000) {
      return this.accessToken;
    }

    const passwordHash = crypto
      .createHash('sha256')
      .update(this.config.password)
      .digest('hex');

    const res = await fetch(
      `${this.config.baseUrl}/account/token?appId=${encodeURIComponent(this.config.appId)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appSecret: this.config.appSecret,
          email: this.config.email,
          password: passwordHash,
        }),
      }
    );

    const data = (await res.json()) as {
      success?: boolean;
      code?: string;
      msg?: string;
      accessToken?: string;
      expiresIn?: string | number;
    };

    if (!data.success || !data.accessToken) {
      this.lastApiError = `Auth failed (${data.code ?? res.status}): ${data.msg ?? 'Unknown error'}`;
      throw new Error(this.lastApiError);
    }

    const expiresInSec = Number(data.expiresIn ?? 3600);
    this.accessToken = data.accessToken;
    this.tokenExpiresAt = Date.now() + expiresInSec * 1000;
    this.lastApiError = null;
    return this.accessToken;
  }

  private async post<T = Record<string, unknown>>(
    endpoint: string,
    body: Record<string, unknown>
  ): Promise<T> {
    const token = await this.getAccessToken();
    const res = await fetch(`${this.config.baseUrl}/${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });
    return (await res.json()) as T;
  }

  public async getOverview(forceRefresh = false): Promise<ParsedOverview> {
    if (!forceRefresh && this.overviewCache && Date.now() < this.overviewCache.expiresAt) {
      return { ...this.overviewCache.data, cached: true };
    }

    const stData = await this.post<{
      success?: boolean;
      code?: string;
      msg?: string;
      stationList?: Array<{
        id: number;
        name: string;
        locationAddress: string;
        locationLat: number;
        locationLng: number;
        type: string;
        gridInterconnectionType: string;
        installedCapacity: number;
        regionTimezone: string;
        deviceListItems?: Array<{
          deviceSn: string;
          deviceId: number;
          deviceType: string;
          connectStatus: number;
          collectionTime: number;
          productId: string;
        }>;
      }>;
    }>('station/listWithDevice', { page: 1, size: 20 });

    if (!stData.success) {
      this.lastApiError = `station/listWithDevice failed (${stData.code}): ${stData.msg}`;
      throw new Error(this.lastApiError);
    }

    const stationRaw = stData.stationList?.[0] ?? null;
    const devices = stationRaw?.deviceListItems ?? [];
    const inverter = devices.find((d) => d.deviceType === 'INVERTER') ?? devices[0] ?? null;

    const [stationLatest, deviceLatest] = await Promise.all([
      stationRaw
        ? this.post<{
            success?: boolean;
            generationPower?: number | null;
            consumptionPower?: number | null;
            gridPower?: number | null;
            batteryPower?: number | null;
            batterySOC?: number | null;
            lastUpdateTime?: number;
          }>('station/latest', { stationId: stationRaw.id })
        : Promise.resolve(null),
      inverter
        ? this.post<{
            success?: boolean;
            deviceDataList?: Array<{
              deviceSn: string;
              collectionTime: number;
              dataList?: Array<{ key: string; value: string; unit: string | null }>;
            }>;
          }>('device/latest', { deviceList: [inverter.deviceSn] })
        : Promise.resolve(null),
    ]);

    const tMap: TelemetryMap = {};
    const firstDeviceData = deviceLatest?.deviceDataList?.[0];
    for (const item of firstDeviceData?.dataList ?? []) {
      tMap[item.key] = { value: item.value, unit: item.unit };
    }

    const pvStrings = [1, 2, 3, 4].map((idx) => ({
      index: idx,
      voltageV: num(tMap, `DCVoltagePV${idx}`),
      currentA: num(tMap, `DCCurrentPV${idx}`),
      powerW: num(tMap, `DCPowerPV${idx}`),
    }));

    const pvTotalW = pvStrings.reduce((acc, s) => acc + s.powerW, 0);

    const parsed: ParsedOverview = {
      fetchedAt: Date.now(),
      cached: false,
      cacheTtlSeconds: Math.round(this.config.cacheTtlMs / 1000),
      station: stationRaw
        ? {
            id: stationRaw.id,
            name: stationRaw.name,
            locationAddress: stationRaw.locationAddress?.trim() || '-',
            locationLat: stationRaw.locationLat,
            locationLng: stationRaw.locationLng,
            type: stationRaw.type,
            gridInterconnectionType: stationRaw.gridInterconnectionType,
            installedCapacityKwp: stationRaw.installedCapacity,
            timezone: stationRaw.regionTimezone,
            lastUpdateTime:
              stationLatest?.lastUpdateTime ??
              firstDeviceData?.collectionTime ??
              Math.floor(Date.now() / 1000),
          }
        : null,
      devices,
      inverterSn: inverter?.deviceSn ?? null,
      summary: {
        generationPowerW: stationLatest?.generationPower ?? pvTotalW,
        consumptionPowerW:
          stationLatest?.consumptionPower ?? num(tMap, 'TotalConsumptionPower'),
        // Konvensi Deye: BatteryPower negatif = charging, positif = discharging.
        // Dashboard dinormalisasi ke konvensi umum: positif = charging.
        batteryPowerW: -((stationLatest?.batteryPower ?? num(tMap, 'BatteryPower')) || 0),
        batterySoc: stationLatest?.batterySOC ?? num(tMap, 'SOC'),
        gridPowerW: stationLatest?.gridPower ?? num(tMap, 'TotalGridPower'),
        generatorPowerW: num(tMap, 'TotalGeneratorPower'),
        ratedPowerW: num(tMap, 'RatedPower', 20000),
        dailyProductionKwh: num(tMap, 'DailyActiveProduction'),
        totalProductionKwh: num(tMap, 'TotalActiveProduction'),
        dailyConsumptionKwh: num(tMap, 'DailyConsumption'),
        totalConsumptionKwh: num(tMap, 'TotalConsumption'),
        dailyChargeKwh: num(tMap, 'DailyChargingEnergy'),
        dailyDischargeKwh: num(tMap, 'DailyDischargingEnergy'),
        totalChargeKwh: num(tMap, 'TotalChargeEnergy'),
        totalDischargeKwh: num(tMap, 'TotalDischargeEnergy'),
      },
      pvStrings,
      phases: [
        {
          phase: 'L1 (R)',
          gridVoltageV: num(tMap, 'ACVoltageRUA'),
          gridCurrentA: num(tMap, 'ACCurrentRUA'),
          loadVoltageV: num(tMap, 'LoadVoltageL1'),
          loadPowerW: num(tMap, 'LoadPowerL1'),
          genVoltageV: num(tMap, 'GenVoltageL1'),
          genPowerW: num(tMap, 'GenPowerL1'),
        },
        {
          phase: 'L2 (S)',
          gridVoltageV: num(tMap, 'ACVoltageSVB'),
          gridCurrentA: num(tMap, 'ACCurrentSVB'),
          loadVoltageV: num(tMap, 'LoadVoltageL2'),
          loadPowerW: num(tMap, 'LoadPowerL2'),
          genVoltageV: num(tMap, 'GenVoltageL2'),
          genPowerW: num(tMap, 'GenPowerL2'),
        },
        {
          phase: 'L3 (T)',
          gridVoltageV: num(tMap, 'ACVoltageTWC'),
          gridCurrentA: num(tMap, 'ACCurrentTWC'),
          loadVoltageV: num(tMap, 'LoadVoltageL3'),
          loadPowerW: num(tMap, 'LoadPowerL3'),
          genVoltageV: num(tMap, 'GenVoltageL3'),
          genPowerW: num(tMap, 'GenPowerL3'),
        },
      ],
      grid: {
        phases: [
          {
            phase: 'L1 (R)',
            voltageV: num(tMap, 'GridVoltageL1'),
            currentA: num(tMap, 'GridCurrentL1'),
            powerW: num(tMap, 'GridPowerL1'),
          },
          {
            phase: 'L2 (S)',
            voltageV: num(tMap, 'GridVoltageL2'),
            currentA: num(tMap, 'GridCurrentL2'),
            powerW: num(tMap, 'GridPowerL2'),
          },
          {
            phase: 'L3 (T)',
            voltageV: num(tMap, 'GridVoltageL3'),
            currentA: num(tMap, 'GridCurrentL3'),
            powerW: num(tMap, 'GridPowerL3'),
          },
        ],
        totalPowerW: num(tMap, 'TotalGridPower', stationLatest?.gridPower ?? 0),
        frequencyHz: num(tMap, 'GridFrequency', num(tMap, 'ACOutputFrequencyR', 50)),
        powerFactor: num(tMap, 'PowerFactor'),
        reactivePowerVar: num(tMap, 'TotalGridReactivePower'),
        relayStatus: str(tMap, 'GridRelayStatus'),
        status: str(tMap, 'GridStatus'),
        dailyImportKwh: num(tMap, 'DailyEnergyPurchased'),
        totalImportKwh: num(tMap, 'TotalEnergyBuy'),
        dailyExportKwh: num(tMap, 'DailyGridFeedIn'),
        totalExportKwh: num(tMap, 'TotalEnergySell'),
      },
      battery: {
        soc: num(tMap, 'SOC'),
        bmsSoc: num(tMap, 'BMSSOC'),
        voltageV: num(tMap, 'BatteryVoltage'),
        bmsVoltageV: num(tMap, 'BMSVoltage'),
        currentA: -num(tMap, 'BatteryTotalCurrent'),
        bmsCurrentA: num(tMap, 'BMSCurrent'),
        powerW: -num(tMap, 'BatteryPower'),
        temperatureC: num(tMap, 'Temperature- Battery'),
        ratedCapacityAh: num(tMap, 'BatteryRatedCapacity'),
        chargeVoltageV: num(tMap, 'BMSChargeVoltage'),
      },
      system: {
        frequencyHz: num(tMap, 'LoadFrequency', num(tMap, 'ACOutputFrequencyR', 50)),
        acTemperatureC: num(tMap, 'AC Temperature'),
        gridRelayStatus: str(tMap, 'GridRelayStatus'),
        firmwareMain: str(tMap, 'MAIN'),
        firmwareHmi: str(tMap, 'HMI'),
        protocolVersion: str(tMap, 'ProtocolVersion'),
        upsLoadPowerW: num(tMap, 'UPSLoadPower'),
      },
      rawCount: Object.keys(tMap).length,
    };

    this.overviewCache = {
      data: parsed,
      expiresAt: Date.now() + this.config.cacheTtlMs,
    };
    this.lastApiError = null;
    return parsed;
  }

  public async getInverterConfigs(deviceSn: string) {
    const [system, battery, tou] = await Promise.all([
      this.post<{ success?: boolean; code?: string; msg?: string; [k: string]: unknown }>(
        'config/system',
        { deviceSn }
      ),
      this.post<{ success?: boolean; code?: string; msg?: string; [k: string]: unknown }>(
        'config/battery',
        { deviceSn }
      ),
      this.post<{ success?: boolean; code?: string; msg?: string; [k: string]: unknown }>(
        'config/tou',
        { deviceSn }
      ),
    ]);

    const permissionDenied =
      system.code === '2101042' ||
      battery.code === '2101042' ||
      tou.code === '2101042';

    return {
      deviceSn,
      permissionGranted: !permissionDenied && Boolean(system.success || battery.success || tou.success),
      permissionCode: permissionDenied ? '2101042' : system.code ?? '1000000',
      permissionMessage: permissionDenied
        ? 'Akun/App belum memiliki izin Commission Control aktif di DeyeCloud (code 2101042: auth no operation permission).'
        : 'Commission Control aktif.',
      system,
      battery,
      tou,
    };
  }

  public async sendControlCommand(
    endpoint: string,
    payload: Record<string, unknown>
  ): Promise<{ success: boolean; code?: string; msg?: string; requestId?: string; raw: unknown }> {
    const res = await this.post<{
      success?: boolean;
      code?: string;
      msg?: string;
      requestId?: string;
    }>(endpoint, payload);

    return {
      success: Boolean(res.success),
      code: res.code,
      msg: res.msg,
      requestId: res.requestId,
      raw: res,
    };
  }

  public async getIntradayPoints(stationId: number, dateStr: string) {
    const cacheKey = `intraday:${stationId}:${dateStr}`;
    const hit = this.reportCache.get(cacheKey);
    if (hit && Date.now() < hit.expiresAt) {
      return hit.data as {
        date: string;
        peakLoadW: number;
        peakLoadTime: string | null;
        peakPvW: number;
        avgLoadW: number;
        gridPeakW: number;
        gridPeakTime: string | null;
        gridImportKwh: number;
        gridExportKwh: number;
        points: Array<{
          time: string;
          timestamp: number;
          pvW: number;
          loadW: number;
          batteryW: number;
          gridW: number;
          soc: number;
        }>;
      };
    }

    const startDate = new Date(`${dateStr}T00:00:00Z`);
    const nextDate = new Date(startDate.getTime() + 86_400_000).toISOString().slice(0, 10);

    const res = await this.post<{
      success?: boolean;
      stationDataItems?: Array<{
        generationPower?: number | null;
        consumptionPower?: number | null;
        gridPower?: number | null;
        purchasePower?: number | null;
        wirePower?: number | null;
        batteryPower?: number | null;
        batterySOC?: number | null;
        timeStamp?: number | null;
      }>;
    }>('station/history', {
      stationId,
      granularity: 1,
      startAt: dateStr,
      endAt: nextDate,
    });

    const items = (res.stationDataItems ?? []).slice().sort(
      (a, b) => (a.timeStamp ?? 0) - (b.timeStamp ?? 0)
    );
    const points = items.map((it) => {
      const ts = (it.timeStamp ?? 0) * 1000;
      const label = ts
        ? new Date(ts)
            .toLocaleTimeString('id-ID', {
              timeZone: 'Asia/Makassar',
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
            })
            .replace('.', ':')
        : '-';
      return {
        time: label,
        timestamp: ts,
        pvW: Number(it.generationPower ?? 0),
        loadW: Number(it.consumptionPower ?? 0),
        batteryW: -Number(it.batteryPower ?? 0),
        gridW: Number(it.purchasePower ?? it.gridPower ?? it.wirePower ?? 0) || 0,
        soc: Number(it.batterySOC ?? 0),
      };
    });

    let peakLoadW = 0;
    let peakLoadTime: string | null = null;
    let peakPvW = 0;
    let gridPeakW = 0;
    let gridPeakTime: string | null = null;
    let gridImportKwh = 0;
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      if (p.loadW > peakLoadW || (peakLoadTime === null && points.length > 0)) {
        peakLoadW = p.loadW;
        peakLoadTime = p.time;
      }
      if (p.pvW > peakPvW) {
        peakPvW = p.pvW;
      }
      if (p.gridW > gridPeakW) {
        gridPeakW = p.gridW;
        gridPeakTime = p.time;
      }
      const next = points[i + 1];
      const dtH = next
        ? Math.min((next.timestamp - p.timestamp) / 3_600_000, 0.5)
        : 5 / 60;
      gridImportKwh += (Math.max(0, p.gridW) * dtH) / 1000;
    }
    const avgLoadW = points.length
      ? Math.round(points.reduce((a, b) => a + b.loadW, 0) / points.length)
      : 0;

    const result = {
      date: dateStr,
      peakLoadW,
      peakLoadTime,
      peakPvW,
      avgLoadW,
      gridPeakW,
      gridPeakTime,
      gridImportKwh: Number(gridImportKwh.toFixed(2)),
      gridExportKwh: 0,
      points,
    };
    this.reportCache.set(cacheKey, { data: result, expiresAt: Date.now() + 600_000 });
    return result;
  }

  public async getPlnUsage(stationId: number, year: number, month: number) {
    const cacheKey = `pln:${stationId}:${year}:${month}`;
    const hit = this.reportCache.get(cacheKey);
    if (hit && Date.now() < hit.expiresAt) {
      return hit.data;
    }

    type HistoryItem = {
      year: number;
      month: number;
      day: number;
      generationValue?: number | null;
      consumptionValue?: number | null;
      gridValue?: number | null;
      purchaseValue?: number | null;
    };

    const mm = String(month).padStart(2, '0');
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();

    const [dailyRes, monthlyRes] = await Promise.all([
      this.post<{ stationDataItems?: HistoryItem[] }>('station/history', {
        stationId,
        granularity: 2,
        startAt: `${year}-${mm}-01`,
        endAt: `${year}-${mm}-${String(lastDay).padStart(2, '0')}`,
      }),
      this.post<{ stationDataItems?: HistoryItem[] }>('station/history', {
        stationId,
        granularity: 3,
        startAt: `${year}-01`,
        endAt: `${year}-12`,
      }),
    ]);

    const r2 = (n: number) => Number(n.toFixed(2));
    const mapItem = (it: HistoryItem) => ({
      year: Number(it.year),
      month: Number(it.month),
      day: Number(it.day),
      productionKwh: r2(Number(it.generationValue ?? 0)),
      consumptionKwh: r2(Number(it.consumptionValue ?? 0)),
      importKwh: r2(Number(it.purchaseValue ?? 0)),
      exportKwh: r2(Number(it.gridValue ?? 0)),
    });

    const dailyItems = (dailyRes.stationDataItems ?? [])
      .map(mapItem)
      .sort((a, b) => a.day - b.day);
    const monthlyItems = (monthlyRes.stationDataItems ?? [])
      .map(mapItem)
      .sort((a, b) => a.month - b.month);

    const sum = (rows: Array<ReturnType<typeof mapItem>>) => ({
      productionKwh: r2(rows.reduce((a, r) => a + r.productionKwh, 0)),
      consumptionKwh: r2(rows.reduce((a, r) => a + r.consumptionKwh, 0)),
      importKwh: r2(rows.reduce((a, r) => a + r.importKwh, 0)),
      exportKwh: r2(rows.reduce((a, r) => a + r.exportKwh, 0)),
    });

    const dailyRows = dailyItems.map((it) => ({
      date: `${it.year}-${String(it.month).padStart(2, '0')}-${String(it.day).padStart(2, '0')}`,
      label: String(it.day).padStart(2, '0'),
      day: it.day,
      importKwh: it.importKwh,
      exportKwh: it.exportKwh,
      consumptionKwh: it.consumptionKwh,
      productionKwh: it.productionKwh,
    }));

    const monthlyRows = monthlyItems.map((it) => ({
      month: it.month,
      label: String(it.month).padStart(2, '0'),
      importKwh: it.importKwh,
      exportKwh: it.exportKwh,
      consumptionKwh: it.consumptionKwh,
      productionKwh: it.productionKwh,
    }));

    const result = {
      year,
      month,
      generatedAt: new Date().toISOString(),
      daily: {
        rows: dailyRows,
        totals: sum(dailyItems),
      },
      monthly: {
        rows: monthlyRows,
        totals: sum(monthlyItems),
      },
    };

    this.reportCache.set(cacheKey, { data: result, expiresAt: Date.now() + 600_000 });
    return result;
  }

  public async getEnergyReport(
    stationId: number,
    period: 'daily' | 'monthly',
    year: number,
    month?: number
  ) {
    const m = month ?? new Date().getUTCMonth() + 1;
    const cacheKey =
      period === 'daily'
        ? `report:${stationId}:daily:${year}:${m}`
        : `report:${stationId}:monthly:${year}`;
    const hit = this.reportCache.get(cacheKey);
    if (hit && Date.now() < hit.expiresAt) {
      return hit.data;
    }

    let body: Record<string, unknown>;
    if (period === 'daily') {
      const mm = String(m).padStart(2, '0');
      const lastDay = new Date(Date.UTC(year, m, 0)).getUTCDate();
      body = {
        stationId,
        granularity: 2,
        startAt: `${year}-${mm}-01`,
        endAt: `${year}-${mm}-${String(lastDay).padStart(2, '0')}`,
      };
    } else {
      body = {
        stationId,
        granularity: 3,
        startAt: `${year}-01`,
        endAt: `${year}-12`,
      };
    }

    const res = await this.post<{
      success?: boolean;
      code?: string;
      msg?: string;
      stationDataItems?: Array<{
        year: number;
        month: number;
        day: number;
        generationValue?: number | null;
        consumptionValue?: number | null;
        chargeValue?: number | null;
        dischargeValue?: number | null;
        gridValue?: number | null;
        purchaseValue?: number | null;
        fullPowerHours?: number | null;
        generationRatio?: number | null;
      }>;
    }>('station/history', body);

    // DeyeCloud station/history (terutama granularity=3/bulanan) tidak menjamin urutan kronologis.
    // Filter item valid, hilangkan duplikat periode, lalu urutkan naik (year -> month -> day).
    const dedupMap = new Map<string, NonNullable<typeof res.stationDataItems>[number]>();
    for (const it of res.stationDataItems ?? []) {
      const iy = Number(it.year);
      const im = Number(it.month);
      const id = Number(it.day);
      if (!Number.isFinite(iy) || iy !== year) continue;
      if (!Number.isFinite(im) || im < 1 || im > 12) continue;
      if (period === 'daily' && (!Number.isFinite(id) || im !== m || id < 1 || id > 31)) continue;
      const key = period === 'daily' ? `${iy}-${im}-${id}` : `${iy}-${im}`;
      dedupMap.set(key, { ...it, year: iy, month: im, day: id });
    }
    const rawItems = Array.from(dedupMap.values()).sort(
      (a, b) => a.year - b.year || a.month - b.month || a.day - b.day
    );

    // Fetch actual peak load (MAX W) from 5-min intraday data in controlled batches (never average!)
    const rows: Array<{
      label: string;
      year: number;
      month: number;
      day: number;
      productionKwh: number;
      consumptionKwh: number;
      peakLoadW: number | null;
      peakLoadTime: string | null;
      peakPvW: number | null;
      peakSource: 'actual_intraday' | 'unavailable';
      chargeKwh: number;
      dischargeKwh: number;
      gridExportKwh: number;
      gridImportKwh: number;
      gridPeakW: number | null;
      gridPeakTime: string | null;
      fullPowerHours: number;
    }> = [];

    const BATCH_SIZE = 8;
    for (let start = 0; start < rawItems.length; start += BATCH_SIZE) {
      const slice = rawItems.slice(start, start + BATCH_SIZE);
      const batchRows = await Promise.all(
        slice.map(async (it, localIdx) => {
          const idx = start + localIdx;
          const mm = String(it.month).padStart(2, '0');
          const dd = String(it.day).padStart(2, '0');
          const label = period === 'daily' ? `${it.year}-${mm}-${dd}` : `${it.year}-${mm}`;
          const productionKwh = Number(it.generationValue ?? 0);
          const consumptionKwh = Number(it.consumptionValue ?? 0);
          const chargeKwh = Number(it.chargeValue ?? 0);
          const dischargeKwh = Number(it.dischargeValue ?? 0);
          const gridExportKwh = Number(it.gridValue ?? 0);
          const gridImportKwh = Number(it.purchaseValue ?? 0);
          const fullPowerHours = Number(it.fullPowerHours ?? 0);

          let peakLoadW: number | null = null;
          let peakLoadTime: string | null = null;
          let peakPvW: number | null = null;
          let gridPeakW: number | null = null;
          let gridPeakTime: string | null = null;
          let peakSource: 'actual_intraday' | 'unavailable' = 'unavailable';

          if (period === 'daily') {
            try {
              const intra = await this.getIntradayPoints(stationId, label);
              if (intra.points.length > 0) {
                peakLoadW = intra.peakLoadW;
                peakLoadTime = intra.peakLoadTime;
                peakPvW = intra.peakPvW;
                peakSource = 'actual_intraday';
                gridPeakW = intra.gridPeakW > 0 ? intra.gridPeakW : null;
                gridPeakTime = intra.gridPeakTime;
              }
            } catch {
              // Keep unavailable instead of fabricating an average
            }
          } else if (idx >= rawItems.length - 2) {
            // For the latest 2 months in monthly view, compute actual monthly MAX from daily report
            try {
              const dailyRep = (await this.getEnergyReport(
                stationId,
                'daily',
                it.year,
                it.month
              )) as {
                totals: {
                  maxPeakLoadW: number | null;
                  maxPeakLoadDate?: string | null;
                  maxPeakLoadTime?: string | null;
                };
              };
              if (dailyRep.totals.maxPeakLoadW !== null) {
                peakLoadW = dailyRep.totals.maxPeakLoadW;
                peakLoadTime = dailyRep.totals.maxPeakLoadDate
                  ? `Tgl ${dailyRep.totals.maxPeakLoadDate.slice(8)}${dailyRep.totals.maxPeakLoadTime ? ` · ${dailyRep.totals.maxPeakLoadTime}` : ''}`
                  : dailyRep.totals.maxPeakLoadTime ?? null;
                peakSource = 'actual_intraday';
              }
            } catch {
              // Keep unavailable
            }
          }

          return {
            label,
            year: it.year,
            month: it.month,
            day: it.day,
            productionKwh: Number(productionKwh.toFixed(2)),
            consumptionKwh: Number(consumptionKwh.toFixed(2)),
            peakLoadW,
            peakLoadTime,
            peakPvW,
            peakSource,
            chargeKwh: Number(chargeKwh.toFixed(2)),
            dischargeKwh: Number(dischargeKwh.toFixed(2)),
            gridExportKwh: Number(gridExportKwh.toFixed(2)),
            gridImportKwh: Number(gridImportKwh.toFixed(2)),
            gridPeakW,
            gridPeakTime,
            fullPowerHours: Number(fullPowerHours.toFixed(2)),
          };
        })
      );
      rows.push(...batchRows);
    }

    let maxPeakLoadW: number | null = null;
    let maxPeakLoadDate: string | null = null;
    let maxPeakLoadTime: string | null = null;
    for (const r of rows) {
      if (r.peakLoadW !== null && (maxPeakLoadW === null || r.peakLoadW > maxPeakLoadW)) {
        maxPeakLoadW = r.peakLoadW;
        maxPeakLoadDate = r.label;
        maxPeakLoadTime = r.peakLoadTime;
      }
    }

    const totals = {
      productionKwh: Number(rows.reduce((a, r) => a + r.productionKwh, 0).toFixed(2)),
      consumptionKwh: Number(rows.reduce((a, r) => a + r.consumptionKwh, 0).toFixed(2)),
      chargeKwh: Number(rows.reduce((a, r) => a + r.chargeKwh, 0).toFixed(2)),
      dischargeKwh: Number(rows.reduce((a, r) => a + r.dischargeKwh, 0).toFixed(2)),
      gridImportKwh: Number(rows.reduce((a, r) => a + r.gridImportKwh, 0).toFixed(2)),
      gridExportKwh: Number(rows.reduce((a, r) => a + r.gridExportKwh, 0).toFixed(2)),
      maxPeakLoadW,
      maxPeakLoadDate,
      maxPeakLoadTime,
      avgDailyKwh: rows.length
        ? Number((rows.reduce((a, r) => a + r.productionKwh, 0) / rows.length).toFixed(2))
        : 0,
    };

    const result = {
      stationId,
      period,
      year,
      month: period === 'daily' ? m : null,
      generatedAt: new Date().toISOString(),
      totals,
      rows,
    };

    this.reportCache.set(cacheKey, { data: result, expiresAt: Date.now() + 600_000 });
    return result;
  }

  // --- Alert & Fault log (DeyeCloud device/station alertList) ---

  private async fetchAlertChunks<T>(
    endpoint: string,
    buildBody: (startTs: number, endTs: number) => Record<string, unknown>,
    maxWindowDays: number,
    days: number,
    pickItems: (res: T) => Array<Record<string, unknown>>
  ): Promise<Array<Record<string, unknown>>> {
    const nowSec = Math.floor(Date.now() / 1000);
    const totalSec = days * 86_400;
    const chunkSec = maxWindowDays * 86_400;
    const items: Array<Record<string, unknown>> = [];
    // Deye membatasi durasi per request (device: 30 hari, station: 180 hari),
    // jadi jendela panjang dipecah menjadi beberapa request berurutan.
    for (let offset = 0; offset < totalSec; offset += chunkSec) {
      const endTs = nowSec - offset;
      const startTs = Math.max(nowSec - totalSec, endTs - chunkSec);
      const res = await this.post<T>(endpoint, buildBody(startTs, endTs));
      items.push(...pickItems(res));
      if (endTs - startTs < chunkSec) break;
    }
    return items;
  }

  public async getStationAlerts(stationId: number, days: number) {
    return this.fetchAlertChunks(
      'station/alertList',
      (startTimestamp, endTimestamp) => ({ stationId, startTimestamp, endTimestamp, page: 1, size: 200 }),
      180,
      days,
      (res: { stationAlertItems?: Array<Record<string, unknown>> }) => res.stationAlertItems ?? []
    );
  }

  public async getDeviceAlerts(deviceSn: string, days: number) {
    return this.fetchAlertChunks(
      'device/alertList',
      (startTimestamp, endTimestamp) => ({
        deviceSn,
        deviceType: 'INVERTER',
        startTimestamp,
        endTimestamp,
        page: 1,
        size: 100,
        language: 'id',
      }),
      30,
      days,
      (res: { alertList?: Array<Record<string, unknown>> }) => res.alertList ?? []
    );
  }
}

export interface DeviceAlertItem {
  alertId: string | null;
  alertName: string;
  alertCode: string | null;
  protocolName: string | null;
  level: number; // 0 Notice, 1 Warning, 2 Failure
  status: number; // 1 Open, 0 Closed
  impact: number | null;
  alertStartTime: number; // unix seconds
  alertEndTime: number | null; // unix seconds
  deviceSn: string | null;
  deviceType: string | null;
  description: string | null;
  reason: string | null;
  solution: string | null;
  source: 'station' | 'device';
}

export const normalizeAlert = (
  raw: Record<string, unknown>,
  source: 'station' | 'device'
): DeviceAlertItem => ({
  alertId: typeof raw.alertId === 'string' ? raw.alertId : null,
  alertName: String(raw.alertName ?? 'Alert'),
  alertCode: typeof raw.alertCode === 'string' ? raw.alertCode : null,
  protocolName: typeof raw.protocolName === 'string' ? raw.protocolName : null,
  level: Number(raw.level ?? 0),
  status: Number(raw.status ?? 0),
  impact: raw.impact === null || raw.impact === undefined ? null : Number(raw.impact),
  alertStartTime: Number(raw.alertStartTime ?? 0),
  alertEndTime: raw.alertEndTime ? Number(raw.alertEndTime) : null,
  deviceSn: typeof raw.deviceSn === 'string' ? raw.deviceSn : null,
  deviceType: typeof raw.deviceType === 'string' ? raw.deviceType : null,
  description: typeof raw.description === 'string' ? raw.description : null,
  reason: typeof raw.reason === 'string' ? raw.reason : null,
  solution: typeof raw.solution === 'string' ? raw.solution : null,
  source,
});
