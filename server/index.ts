import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import path from 'path';
import { DeyeCloudClient, normalizeAlert } from './deyeClient.js';
import { CrmStore } from './crmStore.js';
import { GridMapStore } from './gridMapStore.js';
import { UserStore, isSupabaseEnabled } from './userStore.js';
import {
  verifyPassword,
  signSessionToken,
  verifySessionToken,
  toPublicUser,
  type AuthUser,
  type UserRole,
} from './auth.js';

interface AuthedRequest extends Request {
  user?: AuthUser;
}

const app = express();
const PORT = Number(process.env.PORT ?? 5001);

app.use(cors());
app.use(express.json({ limit: '2mb' }));

const deye = new DeyeCloudClient({
  baseUrl: process.env.DEYE_BASE_URL ?? 'https://eu1-developer.deyecloud.com/v1.0',
  appId: process.env.DEYE_APP_ID ?? '',
  appSecret: process.env.DEYE_APP_SECRET ?? '',
  email: process.env.DEYE_EMAIL ?? '',
  password: process.env.DEYE_PASSWORD ?? '',
  cacheTtlMs: Number(process.env.CACHE_TTL_SECONDS ?? 60) * 1000,
});

const crm = new CrmStore();
const gridMaps = new GridMapStore();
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

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  if (req.user?.role !== 'admin') {
    res.status(403).json({
      ok: false,
      error: 'Akses ditolak. Fitur ini khusus Administrator.',
    });
    return;
  }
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
    if (!stored.isActive) {
      res.status(403).json({ ok: false, error: 'Akun Anda sedang dinonaktifkan oleh admin.' });
      return;
    }
    const authUser: AuthUser = {
      id: stored.id,
      username: stored.username,
      displayName: stored.displayName,
      role: stored.role,
    };
    const token = signSessionToken(authUser);
    res.json({ ok: true, token, user: toPublicUser(stored) });
  } catch (err) {
    res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal memproses login.',
    });
  }
});

app.get('/api/auth/me', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const fresh = await users.findById(req.user!.id);
    if (!fresh || !fresh.isActive) {
      res.status(401).json({ ok: false, error: 'Akun tidak ditemukan atau telah dinonaktifkan.' });
      return;
    }
    res.json({ ok: true, user: toPublicUser(fresh), supabaseConnected: isSupabaseEnabled });
  } catch (err) {
    res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal memuat profil user.',
    });
  }
});

app.patch('/api/auth/profile', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const current = await users.findById(req.user!.id);
    if (!current) {
      res.status(404).json({ ok: false, error: 'User tidak ditemukan.' });
      return;
    }
    const {
      displayName,
      email,
      phone,
      jobTitle,
      department,
      bio,
      avatarUrl,
      currentPassword,
      newPassword,
    } = req.body as {
      displayName?: string;
      email?: string;
      phone?: string;
      jobTitle?: string;
      department?: string;
      bio?: string;
      avatarUrl?: string;
      currentPassword?: string;
      newPassword?: string;
    };

    if (avatarUrl && avatarUrl.length > 500_000) {
      res.status(400).json({ ok: false, error: 'Ukuran foto terlalu besar (maks 350 KB setelah kompresi).' });
      return;
    }

    let passwordToUpdate: string | undefined;
    if (newPassword !== undefined && newPassword !== '') {
      if (newPassword.length < 6) {
        res.status(400).json({ ok: false, error: 'Password baru minimal 6 karakter.' });
        return;
      }
      if (!currentPassword || !verifyPassword(currentPassword, current.passwordHash)) {
        res.status(400).json({ ok: false, error: 'Password saat ini tidak cocok.' });
        return;
      }
      passwordToUpdate = newPassword;
    }

    const updated = await users.updateUser(current.id, {
      displayName: displayName !== undefined ? displayName || current.username : undefined,
      email,
      phone,
      jobTitle,
      department,
      bio,
      avatarUrl,
      password: passwordToUpdate,
    });

    if (!updated) {
      res.status(404).json({ ok: false, error: 'Gagal memperbarui profil.' });
      return;
    }

    res.json({ ok: true, user: toPublicUser(updated) });
  } catch (err) {
    res.status(400).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal memperbarui profil.',
    });
  }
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
    const {
      username,
      displayName,
      role,
      password,
      email,
      phone,
      jobTitle,
      department,
      bio,
      avatarUrl,
      isActive,
    } = req.body as {
      username?: string;
      displayName?: string;
      role?: UserRole;
      password?: string;
      email?: string;
      phone?: string;
      jobTitle?: string;
      department?: string;
      bio?: string;
      avatarUrl?: string;
      isActive?: boolean;
    };

    const cleanUsername = (username ?? '').trim().toLowerCase();
    if (!cleanUsername || !/^[a-z0-9._-]{3,32}$/.test(cleanUsername)) {
      res.status(400).json({
        ok: false,
        error: 'Username wajib 3-32 karakter (huruf kecil, angka, titik, garis bawah, atau tanda hubung).',
      });
      return;
    }
    if (!password || password.length < 6) {
      res.status(400).json({ ok: false, error: 'Password minimal 6 karakter.' });
      return;
    }
    const created = await users.createUser({
      username: cleanUsername,
      displayName: displayName || cleanUsername,
      role: role || 'operator',
      password,
      email,
      phone,
      jobTitle,
      department,
      bio,
      avatarUrl,
      isActive: isActive !== false,
    });
    res.status(201).json({
      ok: true,
      user: toPublicUser(created),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Gagal membuat user';
    res.status(400).json({
      ok: false,
      error: msg.includes('23505') ? 'Username sudah digunakan.' : msg,
    });
  }
});

app.patch('/api/auth/users/:id', requireAuth, async (req: AuthedRequest, res) => {
  if (req.user?.role !== 'admin') {
    res.status(403).json({ ok: false, error: 'Khusus admin.' });
    return;
  }
  try {
    const targetId = String(req.params.id);
    const {
      displayName,
      role,
      email,
      phone,
      jobTitle,
      department,
      bio,
      avatarUrl,
      isActive,
      password,
    } = req.body as {
      displayName?: string;
      role?: UserRole;
      email?: string;
      phone?: string;
      jobTitle?: string;
      department?: string;
      bio?: string;
      avatarUrl?: string;
      isActive?: boolean;
      password?: string;
    };

    if (targetId === req.user.id) {
      if (role && role !== 'admin') {
        res.status(400).json({ ok: false, error: 'Tidak dapat menurunkan role akun admin sendiri.' });
        return;
      }
      if (isActive === false) {
        res.status(400).json({ ok: false, error: 'Tidak dapat menonaktifkan akun sendiri.' });
        return;
      }
    }

    if (password !== undefined && password !== '' && password.length < 6) {
      res.status(400).json({ ok: false, error: 'Password baru minimal 6 karakter.' });
      return;
    }

    const updated = await users.updateUser(targetId, {
      displayName,
      role,
      email,
      phone,
      jobTitle,
      department,
      bio,
      avatarUrl,
      isActive,
      password: password || undefined,
    });

    if (!updated) {
      res.status(404).json({ ok: false, error: 'User tidak ditemukan.' });
      return;
    }

    res.json({ ok: true, user: toPublicUser(updated) });
  } catch (err) {
    res.status(400).json({ ok: false, error: err instanceof Error ? err.message : 'Gagal mengubah user' });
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
app.use('/api/config', requireAuth, requireAdmin);
app.use('/api/control', requireAuth, requireAdmin);
app.use('/api/crm', requireAuth, requireAdmin);
app.use('/api/reports', requireAuth);
app.use('/api/grid-maps', requireAuth);
app.use('/api/pln', requireAuth);
app.use('/api/alerts', requireAuth);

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

// Grid Maps (Topology) — read for all authenticated users, write for admin
app.get('/api/grid-maps', async (_req, res) => {
  try {
    const maps = await gridMaps.listMaps();
    res.json({ ok: true, maps, storage: gridMaps.getStorageType() });
  } catch (err) {
    res.status(502).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal memuat daftar Grid Map',
    });
  }
});

app.post('/api/grid-maps', requireAdmin, async (req, res) => {
  try {
    const { name, subtitle, category, data } = req.body ?? {};
    if (!name || typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ ok: false, error: 'Nama Grid Map wajib diisi.' });
      return;
    }
    if (!data || typeof data !== 'object') {
      res.status(400).json({ ok: false, error: 'Struktur data Grid Map tidak valid.' });
      return;
    }
    const created = await gridMaps.createMap({
      name: name.trim(),
      subtitle: typeof subtitle === 'string' ? subtitle : '',
      category: typeof category === 'string' ? category : 'Electrical',
      data,
    });
    res.status(201).json({ ok: true, map: created });
  } catch (err) {
    res.status(502).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal membuat Grid Map',
    });
  }
});

app.patch('/api/grid-maps/:id', requireAdmin, async (req, res) => {
  try {
    const { name, subtitle, category, data } = req.body ?? {};
    const updated = await gridMaps.updateMap(String(req.params.id), {
      ...(name !== undefined ? { name: String(name) } : {}),
      ...(subtitle !== undefined ? { subtitle: String(subtitle) } : {}),
      ...(category !== undefined ? { category: String(category) } : {}),
      ...(data !== undefined ? { data } : {}),
    });
    if (!updated) {
      res.status(404).json({ ok: false, error: 'Grid Map tidak ditemukan.' });
      return;
    }
    res.json({ ok: true, map: updated });
  } catch (err) {
    res.status(502).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal menyimpan perubahan Grid Map',
    });
  }
});

app.delete('/api/grid-maps/:id', requireAdmin, async (req, res) => {
  try {
    const id = String(req.params.id);
    if (id === 'electrical-main-grid') {
      res.status(400).json({ ok: false, error: 'Grid Map utama default tidak dapat dihapus.' });
      return;
    }
    const deleted = await gridMaps.deleteMap(id);
    if (!deleted) {
      res.status(404).json({ ok: false, error: 'Grid Map tidak ditemukan.' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(502).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal menghapus Grid Map',
    });
  }
});

app.post('/api/grid-maps/:id/reset', requireAdmin, async (req, res) => {
  try {
    const reset = await gridMaps.resetDefaultMap(String(req.params.id));
    if (!reset) {
      res.status(404).json({ ok: false, error: 'Hanya preset utama yang dapat direset.' });
      return;
    }
    res.json({ ok: true, map: reset });
  } catch (err) {
    res.status(502).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal mereset Grid Map',
    });
  }
});

// PLN Grid Data + Daily/Monthly Grid Usage
app.get('/api/pln', async (req, res) => {
  try {
    const overview = await deye.getOverview(false);
    const stationId = overview.station?.id;
    if (!stationId) {
      res.status(404).json({ ok: false, error: 'Station tidak ditemukan' });
      return;
    }
    const now = new Date();
    const yearRaw = Number(req.query.year ?? now.getUTCFullYear());
    const monthRaw = Number(req.query.month ?? now.getUTCMonth() + 1);
    const year = Number.isFinite(yearRaw) && yearRaw >= 2000 && yearRaw <= 2100
      ? Math.trunc(yearRaw)
      : now.getUTCFullYear();
    const month = Number.isFinite(monthRaw) && monthRaw >= 1 && monthRaw <= 12
      ? Math.trunc(monthRaw)
      : now.getUTCMonth() + 1;
    const usage = await deye.getPlnUsage(stationId, year, month);
    res.json({
      fetchedAt: Date.now(),
      station: overview.station,
      live: {
        updatedAt: overview.station?.lastUpdateTime ?? null,
        grid: overview.grid,
        summary: overview.summary,
        system: {
          gridRelayStatus: overview.system.gridRelayStatus,
          frequencyHz: overview.system.frequencyHz,
        },
      },
      usage,
    });
  } catch (err) {
    res.status(502).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal memuat data PLN',
    });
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

// Alert & Fault log dari DeyeCloud (device/alertList + station/alertList)
app.get('/api/alerts', async (req, res) => {
  try {
    const overview = await deye.getOverview(false);
    const stationId = overview.station?.id;
    const inverterSn = overview.inverterSn;
    if (!stationId) {
      res.status(404).json({ ok: false, error: 'Station tidak ditemukan' });
      return;
    }
    const daysRaw = Number(req.query.days ?? 30);
    const days = Number.isFinite(daysRaw) && daysRaw >= 1 && daysRaw <= 180
      ? Math.trunc(daysRaw)
      : 30;

    const [stationRaw, deviceRaw] = await Promise.all([
      deye.getStationAlerts(stationId, days),
      inverterSn ? deye.getDeviceAlerts(inverterSn, days) : Promise.resolve([]),
    ]);

    const alerts = [
      ...stationRaw.map((a) => normalizeAlert(a, 'station' as const)),
      ...deviceRaw.map((a) => normalizeAlert(a, 'device' as const)),
    ]
      .filter((a) => a.alertStartTime > 0)
      .sort((a, b) => b.alertStartTime - a.alertStartTime);

    res.json({
      ok: true,
      fetchedAt: Date.now(),
      windowDays: days,
      station: { id: stationId, name: overview.station?.name ?? null },
      inverterSn,
      summary: {
        total: alerts.length,
        open: alerts.filter((a) => a.status === 1).length,
        closed: alerts.filter((a) => a.status !== 1).length,
        failure: alerts.filter((a) => a.level === 2).length,
        warning: alerts.filter((a) => a.level === 1).length,
        notice: alerts.filter((a) => a.level === 0).length,
      },
      alerts,
    });
  } catch (err) {
    res.status(502).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal memuat log alert/fault',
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
        peakLoadW: number | null;
        peakLoadTime?: string | null;
        peakSource: string;
        chargeKwh: number;
        dischargeKwh: number;
        gridImportKwh: number;
        gridExportKwh: number;
        fullPowerHours: number;
      }>;
      totals: Record<string, unknown>;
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
      'Beban Puncak Maks (W)',
      'Waktu Puncak',
      'Charge Baterai (kWh)',
      'Discharge Baterai (kWh)',
      'Impor PLN (kWh)',
      'Ekspor ke PLN (kWh)',
      'Full Power Hours (h)',
    ].join(',');

    const lines = report.rows.map((r) =>
      [
        r.label,
        r.productionKwh,
        r.consumptionKwh,
        r.peakLoadW !== null ? r.peakLoadW : '-',
        r.peakLoadTime ?? '-',
        r.chargeKwh,
        r.dischargeKwh,
        r.gridImportKwh,
        r.gridExportKwh,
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
