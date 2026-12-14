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

interface StoreData {
  tickets: MaintenanceTicket[];
  contacts: SiteContact[];
  auditLogs: ControlAuditLog[];
  telemetryHistory: TelemetryPoint[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'crm-store.json');

const defaultData = (): StoreData => {
  const now = new Date().toISOString();
  return {
    tickets: [
      {
        id: 'TKT-001',
        title: 'Inspeksi Rutin Koneksi BMS & Suhu Bank Baterai 200Ah',
        category: 'Battery',
        priority: 'Medium',
        status: 'In Progress',
        assignee: 'Tim Teknisi PLTS Miangas',
        notes: 'Cek kestabilan tegangan sel (53.15V), SOC 95%, dan ventilasi ruang baterai.',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'TKT-002',
        title: 'Verifikasi Izin Commission Control API DeyeCloud',
        category: 'Inverter',
        priority: 'High',
        status: 'Open',
        assignee: 'System Administrator',
        notes: 'Endpoint config/* mengembalikan code 2101042. Ajukan aktivasi Commission Control ke support Deye atau hubungkan akun installer.',
        createdAt: now,
        updatedAt: now,
      },
    ],
    contacts: [
      {
        id: 'PIC-001',
        name: 'Koordinator Operasional Bandara Miangas',
        role: 'Site Manager',
        phone: '+62 812-0000-0001',
        email: 'ops.miangas@example.id',
        organization: 'UPBU Bandara Miangas',
      },
      {
        id: 'PIC-002',
        name: 'Lead Electrical Engineer',
        role: 'PLTS & Inverter Technician',
        phone: '+62 812-0000-0002',
        email: 'engineer.plts@example.id',
        organization: 'Internal Technical Team',
      },
    ],
    auditLogs: [],
    telemetryHistory: [],
  };
};

interface DbTicketRow {
  id: string;
  title: string;
  category: MaintenanceTicket['category'];
  priority: MaintenanceTicket['priority'];
  status: MaintenanceTicket['status'];
  assignee: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

interface DbContactRow {
  id: string;
  name: string;
  role: string;
  phone: string;
  email: string;
  organization: string;
}

interface DbAuditRow {
  id: string;
  timestamp: string;
  device_sn: string;
  action: string;
  endpoint: string;
  payload: Record<string, unknown>;
  operator: string;
  success: boolean;
  response_code?: string | null;
  response_message?: string | null;
}

function mapTicket(r: DbTicketRow): MaintenanceTicket {
  return {
    id: r.id,
    title: r.title,
    category: r.category,
    priority: r.priority,
    status: r.status,
    assignee: r.assignee,
    notes: r.notes,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function mapAudit(r: DbAuditRow): ControlAuditLog {
  return {
    id: r.id,
    timestamp: r.timestamp,
    deviceSn: r.device_sn,
    action: r.action,
    endpoint: r.endpoint,
    payload: r.payload ?? {},
    operator: r.operator,
    success: r.success,
    responseCode: r.response_code ?? undefined,
    responseMessage: r.response_message ?? undefined,
  };
}

export class CrmStore {
  private data: StoreData;

  constructor() {
    this.data = this.load();
  }

  private load(): StoreData {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (!fs.existsSync(DATA_FILE)) {
        const init = defaultData();
        fs.writeFileSync(DATA_FILE, JSON.stringify(init, null, 2), 'utf8');
        return init;
      }
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      return JSON.parse(raw) as StoreData;
    } catch {
      return defaultData();
    }
  }

  private save() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(DATA_FILE, JSON.stringify(this.data, null, 2), 'utf8');
    } catch {
      // Abaikan pada read-only serverless filesystem (Vercel)
    }
  }

  public async getTickets(): Promise<MaintenanceTicket[]> {
    if (isSupabaseEnabled) {
      const rows = await sbFetch<DbTicketRow[]>('plts_tickets', '?order=created_at.desc');
      return rows.map(mapTicket);
    }
    return this.data.tickets;
  }

  public async createTicket(
    input: Omit<MaintenanceTicket, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<MaintenanceTicket> {
    const now = new Date().toISOString();
    const id = `TKT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    if (isSupabaseEnabled) {
      const rows = await sbFetch<DbTicketRow[]>('plts_tickets', '', {
        method: 'POST',
        body: JSON.stringify({
          id,
          title: input.title,
          category: input.category,
          priority: input.priority,
          status: input.status,
          assignee: input.assignee,
          notes: input.notes,
          created_at: now,
          updated_at: now,
        }),
      });
      return mapTicket(rows[0]);
    }

    const ticket: MaintenanceTicket = {
      ...input,
      id,
      createdAt: now,
      updatedAt: now,
    };
    this.data.tickets.unshift(ticket);
    this.save();
    return ticket;
  }

  public async updateTicket(
    id: string,
    patch: Partial<Omit<MaintenanceTicket, 'id' | 'createdAt'>>
  ): Promise<MaintenanceTicket | null> {
    const updatedAt = new Date().toISOString();

    if (isSupabaseEnabled) {
      const body: Record<string, unknown> = { updated_at: updatedAt };
      if (patch.title !== undefined) body.title = patch.title;
      if (patch.category !== undefined) body.category = patch.category;
      if (patch.priority !== undefined) body.priority = patch.priority;
      if (patch.status !== undefined) body.status = patch.status;
      if (patch.assignee !== undefined) body.assignee = patch.assignee;
      if (patch.notes !== undefined) body.notes = patch.notes;

      const rows = await sbFetch<DbTicketRow[]>(
        'plts_tickets',
        `?id=eq.${encodeURIComponent(id)}`,
        {
          method: 'PATCH',
          body: JSON.stringify(body),
        }
      );
      return rows[0] ? mapTicket(rows[0]) : null;
    }

    const idx = this.data.tickets.findIndex((t) => t.id === id);
    if (idx === -1) return null;
    this.data.tickets[idx] = {
      ...this.data.tickets[idx],
      ...patch,
      updatedAt,
    };
    this.save();
    return this.data.tickets[idx];
  }

  public async deleteTicket(id: string): Promise<boolean> {
    if (isSupabaseEnabled) {
      const rows = await sbFetch<DbTicketRow[]>(
        'plts_tickets',
        `?id=eq.${encodeURIComponent(id)}`,
        { method: 'DELETE' }
      );
      return rows.length > 0;
    }

    const prev = this.data.tickets.length;
    this.data.tickets = this.data.tickets.filter((t) => t.id !== id);
    if (this.data.tickets.length !== prev) {
      this.save();
      return true;
    }
    return false;
  }

  public async getContacts(): Promise<SiteContact[]> {
    if (isSupabaseEnabled) {
      const rows = await sbFetch<DbContactRow[]>(
        'plts_contacts',
        '?select=id,name,role,phone,email,organization&order=created_at.desc'
      );
      return rows;
    }
    return this.data.contacts;
  }

  public async createContact(input: Omit<SiteContact, 'id'>): Promise<SiteContact> {
    const id = `PIC-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    if (isSupabaseEnabled) {
      const rows = await sbFetch<DbContactRow[]>('plts_contacts', '', {
        method: 'POST',
        body: JSON.stringify({
          id,
          name: input.name,
          role: input.role,
          phone: input.phone,
          email: input.email,
          organization: input.organization,
        }),
      });
      return rows[0];
    }

    const contact: SiteContact = { ...input, id };
    this.data.contacts.unshift(contact);
    this.save();
    return contact;
  }

  public async deleteContact(id: string): Promise<boolean> {
    if (isSupabaseEnabled) {
      const rows = await sbFetch<DbContactRow[]>(
        'plts_contacts',
        `?id=eq.${encodeURIComponent(id)}`,
        { method: 'DELETE' }
      );
      return rows.length > 0;
    }

    const prev = this.data.contacts.length;
    this.data.contacts = this.data.contacts.filter((c) => c.id !== id);
    if (this.data.contacts.length !== prev) {
      this.save();
      return true;
    }
    return false;
  }

  public async getAuditLogs(): Promise<ControlAuditLog[]> {
    if (isSupabaseEnabled) {
      const rows = await sbFetch<DbAuditRow[]>(
        'plts_audit_logs',
        '?order=timestamp.desc&limit=200'
      );
      return rows.map(mapAudit);
    }
    return this.data.auditLogs;
  }

  public async addAuditLog(
    entry: Omit<ControlAuditLog, 'id' | 'timestamp'>
  ): Promise<ControlAuditLog> {
    const id = `AUD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const timestamp = new Date().toISOString();

    if (isSupabaseEnabled) {
      const rows = await sbFetch<DbAuditRow[]>('plts_audit_logs', '', {
        method: 'POST',
        body: JSON.stringify({
          id,
          timestamp,
          device_sn: entry.deviceSn,
          action: entry.action,
          endpoint: entry.endpoint,
          payload: entry.payload,
          operator: entry.operator,
          success: entry.success,
          response_code: entry.responseCode ?? null,
          response_message: entry.responseMessage ?? null,
        }),
      });
      return mapAudit(rows[0]);
    }

    const log: ControlAuditLog = { ...entry, id, timestamp };
    this.data.auditLogs.unshift(log);
    if (this.data.auditLogs.length > 200) {
      this.data.auditLogs = this.data.auditLogs.slice(0, 200);
    }
    this.save();
    return log;
  }

  public recordTelemetry(point: TelemetryPoint) {
    const last = this.data.telemetryHistory[this.data.telemetryHistory.length - 1];
    if (last && Math.abs(point.timestamp - last.timestamp) < 30_000) {
      return;
    }
    this.data.telemetryHistory.push(point);
    if (this.data.telemetryHistory.length > 288) {
      this.data.telemetryHistory = this.data.telemetryHistory.slice(-288);
    }
    this.save();
  }

  public getTelemetryHistory() {
    return this.data.telemetryHistory;
  }
}
