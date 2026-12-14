import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import path from 'path';
import { DeyeCloudClient } from './deyeClient.js';
import { CrmStore } from './crmStore.js';
import { UserStore, isSupabaseEnabled } from './userStore.js';
import {
  verifyPassword,
  signSessionToken,
  verifySessionToken,
  type AuthUser,
} from './auth.js';

interface AuthedRequest extends Request {
  user?: AuthUser;
}

const app = express();
const PORT = Number(process.env.PORT ?? 5001);

app.use(cors());
app.use(express.json());

const deye = new DeyeCloudClient({
  baseUrl: process.env.DEYE_BASE_URL ?? 'https://eu1-developer.deyecloud.com/v1.0',
  appId: process.env.DEYE_APP_ID ?? '',
  appSecret: process.env.DEYE_APP_SECRET ?? '',
  email: process.env.DEYE_EMAIL ?? '',
  password: process.env.DEYE_PASSWORD ?? '',
  cacheTtlMs: Number(process.env.CACHE_TTL_SECONDS ?? 60) * 1000,
});

const crm = new CrmStore();
const users = new UserStore();

function extractToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  if (typeof req.query.token === 'string' && req.query.token.trim()) {
    return req.query.token.trim();
  }
  return null;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ ok: false, error: 'Silakan login terlebih dahulu.' });
    return;
  }
  const user = verifySessionToken(token);
  if (!user) {
    res.status(401).json({ ok: false, error: 'Sesi login berakhir atau tidak valid.' });
    return;
  }
  req.user = user;
  next();
}

// === PUBLIC AUTH ROUTES ===
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body as { username?: string; password?: string };
    if (!username || !password) {
      res.status(400).json({ ok: false, error: 'Username dan password wajib diisi.' });
      return;
    }
    const stored = await users.findByUsername(username);
    if (!stored || !verifyPassword(password, stored.passwordHash)) {
      res.status(401).json({ ok: false, error: 'Username atau password salah.' });
      return;
    }
    const authUser: AuthUser = {
      id: stored.id,
      username: stored.username,
      displayName: stored.displayName,
      role: stored.role,
    };
    const token = signSessionToken(authUser);
    res.json({ ok: true, token, user: authUser });
  } catch (err) {
    res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal memproses login.',
    });
  }
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  res.json({ ok: true, user: req.user, supabaseConnected: isSupabaseEnabled });
});

app.get('/api/auth/users', requireAuth, async (req: AuthedRequest, res) => {
  if (req.user?.role !== 'admin') {
    res.status(403).json({ ok: false, error: 'Khusus admin.' });
    return;
  }
  try {
    const list = await users.listUsers();
    res.json({ ok: true, users: list, storage: isSupabaseEnabled ? 'supabase' : 'local' });
  } catch (err) {
    res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Gagal memuat user' });
  }
});

app.post('/api/auth/users', requireAuth, async (req: AuthedRequest, res) => {
  if (req.user?.role !== 'admin') {
    res.status(403).json({ ok: false, error: 'Khusus admin.' });
    return;
  }
  try {
    const { username, displayName, role, password } = req.body as {
      username?: string;
      displayName?: string;
      role?: 'admin' | 'operator' | 'viewer';
      password?: string;
    };
    if (!username || !password || password.length < 6) {
      res.status(400).json({ ok: false, error: 'Username wajib dan password minimal 6 karakter.' });
      return;
    }
    const created = await users.createUser({
      username,
      displayName: displayName || username,
      role: role || 'operator',
      password,
    });
    res.status(201).json({
      ok: true,
      user: {
        id: created.id,
        username: created.username,
        displayName: created.displayName,
        role: created.role,
        createdAt: created.createdAt,
      },
    });
  } catch (err) {
    res.status(400).json({ ok: false, error: err instanceof Error ? err.message : 'Gagal membuat user' });
  }
});

app.delete('/api/auth/users/:id', requireAuth, async (req: AuthedRequest, res) => {
  if (req.user?.role !== 'admin') {
    res.status(403).json({ ok: false, error: 'Khusus admin.' });
    return;
  }
  const targetId = String(req.params.id);
  if (targetId === req.user.id) {
    res.status(400).json({ ok: false, error: 'Tidak dapat menghapus akun sendiri.' });
    return;
  }
  await users.deleteUser(targetId);
  res.json({ ok: true });
});

// Health & API status
app.get('/api/status', (_req, res) => {
  res.json({
    ok: true,
    serverTime: new Date().toISOString(),
    supabaseConnected: isSupabaseEnabled,
    deye: deye.getStatus(),
  });
});

// Protect all operational endpoints below
app.use('/api/overview', requireAuth);
app.use('/api/config', requireAuth);
app.use('/api/control', requireAuth);
app.use('/api/crm', requireAuth);
app.use('/api/reports', requireAuth);

// Live Overview & Telemetry
app.get('/api/overview', async (req, res) => {
  try {
    const force = req.query.refresh === '1' || req.query.refresh === 'true';
    const data = await deye.getOverview(force);

    // Record snapshot for local trend chart
    const nowDate = new Date();
    const label = nowDate.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    crm.recordTelemetry({
      timestamp: Date.now(),
      label,
      pvW: data.summary.generationPowerW,
      loadW: data.summary.consumptionPowerW,
      batteryW: data.summary.batteryPowerW,
      soc: data.summary.batterySoc,
      l1W: data.phases[0]?.loadPowerW ?? 0,
      l2W: data.phases[1]?.loadPowerW ?? 0,
      l3W: data.phases[2]?.loadPowerW ?? 0,
    });

    res.json({
      ...data,
      history: crm.getTelemetryHistory(),
    });
  } catch (err) {
    res.status(502).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal mengambil data DeyeCloud',
    });
  }
});

// Inverter Configurations (System, Battery, TOU)
app.get('/api/config', async (req, res) => {
  try {
    let deviceSn = typeof req.query.deviceSn === 'string' ? req.query.deviceSn : '';
    if (!deviceSn) {
      const overview = await deye.getOverview(false);
      deviceSn = overview.inverterSn ?? '';
    }
    if (!deviceSn) {
      res.status(404).json({ ok: false, error: 'Inverter SN tidak ditemukan' });
      return;
    }
    const configs = await deye.getInverterConfigs(deviceSn);
    res.json(configs);
  } catch (err) {
    res.status(502).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal membaca konfigurasi inverter',
    });
  }
});

// Control Commands with safety validation & audit trail
app.post('/api/control/execute', async (req, res) => {
  try {
    const { action, deviceSn, payload, operator = 'Operator Dashboard' } = req.body as {
      action?: string;
      deviceSn?: string;
      payload?: Record<string, unknown>;
      operator?: string;
    };

    if (!action || !deviceSn || !payload) {
      res.status(400).json({ ok: false, error: 'Parameter action, deviceSn, dan payload wajib diisi.' });
      return;
    }

    const endpointMap: Record<string, string> = {
      workMode: 'order/sys/workMode/update',
      energyPattern: 'order/sys/energyPattern/update',
      batteryMode: 'order/battery/modeControl',
      touSchedule: 'order/sys/tou/update',
    };

    const endpoint = endpointMap[action];
    if (!endpoint) {
      res.status(400).json({ ok: false, error: `Action kontrol tidak dikenali: ${action}` });
      return;
    }

    const fullPayload = { deviceSn, ...payload };
    const result = await deye.sendControlCommand(endpoint, fullPayload);

    const log = await crm.addAuditLog({
      deviceSn,
      action,
      endpoint,
      payload: fullPayload,
      operator,
      success: result.success,
      responseCode: result.code,
      responseMessage: result.msg,
    });

    res.json({
      ok: result.success,
      code: result.code,
      msg: result.msg,
      auditLog: log,
    });
  } catch (err) {
    res.status(502).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal mengirim perintah kontrol',
    });
  }
});

// CRM Tickets
app.get('/api/crm/tickets', async (_req, res) => {
  try {
    res.json({ tickets: await crm.getTickets() });
  } catch (err) {
    res.status(502).json({ ok: false, error: err instanceof Error ? err.message : 'Gagal memuat tiket' });
  }
});

app.post('/api/crm/tickets', async (req, res) => {
  try {
    const { title, category, priority, status, assignee, notes } = req.body;
    if (!title || typeof title !== 'string') {
      res.status(400).json({ ok: false, error: 'Judul tiket wajib diisi.' });
      return;
    }
    const ticket = await crm.createTicket({
      title: title.trim(),
      category: category ?? 'Preventive',
      priority: priority ?? 'Medium',
      status: status ?? 'Open',
      assignee: assignee?.trim() || 'Tim Teknisi PLTS',
      notes: notes?.trim() || '',
    });
    res.status(201).json({ ok: true, ticket });
  } catch (err) {
    res.status(502).json({ ok: false, error: err instanceof Error ? err.message : 'Gagal membuat tiket' });
  }
});

app.patch('/api/crm/tickets/:id', async (req, res) => {
  try {
    const updated = await crm.updateTicket(String(req.params.id), req.body);
    if (!updated) {
      res.status(404).json({ ok: false, error: 'Tiket tidak ditemukan.' });
      return;
    }
    res.json({ ok: true, ticket: updated });
  } catch (err) {
    res.status(502).json({ ok: false, error: err instanceof Error ? err.message : 'Gagal memperbarui tiket' });
  }
});

app.delete('/api/crm/tickets/:id', async (req, res) => {
  try {
    const deleted = await crm.deleteTicket(String(req.params.id));
    if (!deleted) {
      res.status(404).json({ ok: false, error: 'Tiket tidak ditemukan.' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(502).json({ ok: false, error: err instanceof Error ? err.message : 'Gagal menghapus tiket' });
  }
});

// CRM Contacts
app.get('/api/crm/contacts', async (_req, res) => {
  try {
    res.json({ contacts: await crm.getContacts() });
  } catch (err) {
    res.status(502).json({ ok: false, error: err instanceof Error ? err.message : 'Gagal memuat kontak' });
  }
});

app.post('/api/crm/contacts', async (req, res) => {
  try {
    const { name, role, phone, email, organization } = req.body;
    if (!name || typeof name !== 'string') {
      res.status(400).json({ ok: false, error: 'Nama kontak wajib diisi.' });
      return;
    }
    const contact = await crm.createContact({
      name: name.trim(),
      role: role?.trim() || 'Teknisi',
      phone: phone?.trim() || '-',
      email: email?.trim() || '-',
      organization: organization?.trim() || 'Miangas PLTS System',
    });
    res.status(201).json({ ok: true, contact });
  } catch (err) {
    res.status(502).json({ ok: false, error: err instanceof Error ? err.message : 'Gagal menambah kontak' });
  }
});

app.delete('/api/crm/contacts/:id', async (req, res) => {
  try {
    const deleted = await crm.deleteContact(String(req.params.id));
    if (!deleted) {
      res.status(404).json({ ok: false, error: 'Kontak tidak ditemukan.' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(502).json({ ok: false, error: err instanceof Error ? err.message : 'Gagal menghapus kontak' });
  }
});

// Audit Logs
app.get('/api/crm/audit', async (_req, res) => {
  try {
    res.json({ auditLogs: await crm.getAuditLogs() });
  } catch (err) {
    res.status(502).json({ ok: false, error: err instanceof Error ? err.message : 'Gagal memuat audit log' });
  }
});

// Energy Reports (Daily & Monthly + Peak Load)
app.get('/api/reports/energy', async (req, res) => {
  try {
    const overview = await deye.getOverview(false);
    const stationId = overview.station?.id;
    if (!stationId) {
      res.status(404).json({ ok: false, error: 'Station tidak ditemukan' });
      return;
    }
    const period = req.query.period === 'monthly' ? 'monthly' : 'daily';
    const now = new Date();
    const year = Number(req.query.year ?? now.getUTCFullYear());
    const month = Number(req.query.month ?? now.getUTCMonth() + 1);
    const report = await deye.getEnergyReport(stationId, period, year, month);
    res.json(report);
  } catch (err) {
    res.status(502).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal memuat laporan energi',
    });
  }
});

// Intraday 5-min curve (for Peak Load chart)
app.get('/api/reports/intraday', async (req, res) => {
  try {
    const overview = await deye.getOverview(false);
    const stationId = overview.station?.id;
    if (!stationId) {
      res.status(404).json({ ok: false, error: 'Station tidak ditemukan' });
      return;
    }
    const dateStr =
      typeof req.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
        ? req.query.date
        : new Date().toISOString().slice(0, 10);
    const data = await deye.getIntradayPoints(stationId, dateStr);
    res.json(data);
  } catch (err) {
    res.status(502).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal memuat kurva harian',
    });
  }
});

// Export CSV / JSON Download
app.get('/api/reports/export', async (req, res) => {
  try {
    const overview = await deye.getOverview(false);
    const stationId = overview.station?.id;
    const stationName = overview.station?.name ?? 'PLTS';
    if (!stationId) {
      res.status(404).json({ ok: false, error: 'Station tidak ditemukan' });
      return;
    }
    const period = req.query.period === 'monthly' ? 'monthly' : 'daily';
    const format = req.query.format === 'json' ? 'json' : 'csv';
    const now = new Date();
    const year = Number(req.query.year ?? now.getUTCFullYear());
    const month = Number(req.query.month ?? now.getUTCMonth() + 1);

    const report = (await deye.getEnergyReport(stationId, period, year, month)) as {
      rows: Array<{
        label: string;
        productionKwh: number;
        consumptionKwh: number;
        peakLoadW: number;
        peakSource: string;
        chargeKwh: number;
        dischargeKwh: number;
        fullPowerHours: number;
      }>;
      totals: Record<string, number>;
    };

    const fileBase = `laporan-energi-${stationName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${period}-${year}${period === 'daily' ? `-${String(month).padStart(2, '0')}` : ''}`;

    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${fileBase}.json"`);
      res.send(JSON.stringify({ station: stationName, ...report }, null, 2));
      return;
    }

    const header = [
      'Periode',
      'Produksi PV (kWh)',
      'Pemakaian / Konsumsi (kWh)',
      'Beban Puncak (W)',
      'Sumber Beban Puncak',
      'Charge Baterai (kWh)',
      'Discharge Baterai (kWh)',
      'Full Power Hours (h)',
    ].join(',');

    const lines = report.rows.map((r) =>
      [
        r.label,
        r.productionKwh,
        r.consumptionKwh,
        r.peakLoadW,
        r.peakSource === 'actual_intraday' ? 'Aktual Intraday' : 'Estimasi Rata-rata',
        r.chargeKwh,
        r.dischargeKwh,
        r.fullPowerHours,
      ].join(',')
    );

    const csv = '\uFEFF' + [header, ...lines].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${fileBase}.csv"`);
    res.send(csv);
  } catch (err) {
    res.status(502).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal mengekspor laporan',
    });
  }
});

// Serve frontend in standalone production (not Vercel serverless)
if (process.env.NODE_ENV === 'production' && !process.env.VERCEL) {
  const distDir = path.resolve(process.cwd(), 'dist');
  app.use(express.static(distDir));
  app.use((_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Miangas PLTS System API server running on http://localhost:${PORT}`);
  });
}

export default app;
