import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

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
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(this.data, null, 2), 'utf8');
  }

  public getTickets() {
    return this.data.tickets;
  }

  public createTicket(
    input: Omit<MaintenanceTicket, 'id' | 'createdAt' | 'updatedAt'>
  ): MaintenanceTicket {
    const now = new Date().toISOString();
    const ticket: MaintenanceTicket = {
      ...input,
      id: `TKT-${String(this.data.tickets.length + 1).padStart(3, '0')}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
      createdAt: now,
      updatedAt: now,
    };
    this.data.tickets.unshift(ticket);
    this.save();
    return ticket;
  }

  public updateTicket(
    id: string,
    patch: Partial<Omit<MaintenanceTicket, 'id' | 'createdAt'>>
  ): MaintenanceTicket | null {
    const idx = this.data.tickets.findIndex((t) => t.id === id);
    if (idx === -1) return null;
    this.data.tickets[idx] = {
      ...this.data.tickets[idx],
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    this.save();
    return this.data.tickets[idx];
  }

  public deleteTicket(id: string): boolean {
    const prev = this.data.tickets.length;
    this.data.tickets = this.data.tickets.filter((t) => t.id !== id);
    if (this.data.tickets.length !== prev) {
      this.save();
      return true;
    }
    return false;
  }

  public getContacts() {
    return this.data.contacts;
  }

  public createContact(input: Omit<SiteContact, 'id'>): SiteContact {
    const contact: SiteContact = {
      ...input,
      id: `PIC-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    };
    this.data.contacts.unshift(contact);
    this.save();
    return contact;
  }

  public deleteContact(id: string): boolean {
    const prev = this.data.contacts.length;
    this.data.contacts = this.data.contacts.filter((c) => c.id !== id);
    if (this.data.contacts.length !== prev) {
      this.save();
      return true;
    }
    return false;
  }

  public getAuditLogs() {
    return this.data.auditLogs;
  }

  public addAuditLog(entry: Omit<ControlAuditLog, 'id' | 'timestamp'>): ControlAuditLog {
    const log: ControlAuditLog = {
      ...entry,
      id: `AUD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      timestamp: new Date().toISOString(),
    };
    this.data.auditLogs.unshift(log);
    if (this.data.auditLogs.length > 200) {
      this.data.auditLogs = this.data.auditLogs.slice(0, 200);
    }
    this.save();
    return log;
  }

  public recordTelemetry(point: TelemetryPoint) {
    const last = this.data.telemetryHistory[this.data.telemetryHistory.length - 1];
    // Hindari duplikasi dalam 30 detik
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
