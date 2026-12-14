import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { hashPassword, type StoredUser } from './auth.js';

const SUPABASE_URL = process.env.SUPABASE_URL?.replace(/\/$/, '') || '';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
export const isSupabaseEnabled = Boolean(SUPABASE_URL && SUPABASE_KEY);

const DATA_DIR = path.resolve(process.cwd(), 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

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

function loadLocalUsers(): StoredUser[] {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(USERS_FILE)) {
      const defaultAdmin: StoredUser = {
        id: crypto.randomUUID(),
        username: (process.env.ADMIN_USERNAME || 'admin').toLowerCase(),
        displayName: 'Admin Miangas PLTS',
        role: 'admin',
        passwordHash: hashPassword(process.env.ADMIN_PASSWORD || 'miangas2026'),
        createdAt: new Date().toISOString(),
      };
      fs.writeFileSync(USERS_FILE, JSON.stringify([defaultAdmin], null, 2), 'utf8');
      return [defaultAdmin];
    }
    return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8')) as StoredUser[];
  } catch {
    // Fallback in-memory for read-only serverless FS without Supabase
    return [
      {
        id: 'default-admin',
        username: (process.env.ADMIN_USERNAME || 'admin').toLowerCase(),
        displayName: 'Admin Miangas PLTS',
        role: 'admin',
        passwordHash: hashPassword(process.env.ADMIN_PASSWORD || 'miangas2026'),
        createdAt: new Date().toISOString(),
      },
    ];
  }
}

function saveLocalUsers(users: StoredUser[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf8');
  } catch {
    // ignore on read-only FS
  }
}

export class UserStore {
  private memUsers: StoredUser[] | null = null;

  private getLocal(): StoredUser[] {
    if (!this.memUsers) this.memUsers = loadLocalUsers();
    return this.memUsers;
  }

  public async findByUsername(username: string): Promise<StoredUser | null> {
    const clean = username.trim().toLowerCase();
    if (isSupabaseEnabled) {
      const rows = await sbFetch<
        Array<{
          id: string;
          username: string;
          display_name: string;
          role: 'admin' | 'operator' | 'viewer';
          password_hash: string;
          created_at: string;
        }>
      >('plts_users', `?username=eq.${encodeURIComponent(clean)}&limit=1`);

      if (rows.length === 0) {
        // Auto-seed default admin on first login attempt if table is empty
        const all = await sbFetch<Array<{ id: string }>>('plts_users', '?select=id&limit=1');
        if (all.length === 0 && clean === (process.env.ADMIN_USERNAME || 'admin').toLowerCase()) {
          const created = await this.createUser({
            username: clean,
            displayName: 'Admin Miangas PLTS',
            role: 'admin',
            password: process.env.ADMIN_PASSWORD || 'miangas2026',
          });
          return created;
        }
        return null;
      }

      const r = rows[0];
      return {
        id: r.id,
        username: r.username,
        displayName: r.display_name,
        role: r.role,
        passwordHash: r.password_hash,
        createdAt: r.created_at,
      };
    }

    return this.getLocal().find((u) => u.username === clean) ?? null;
  }

  public async listUsers(): Promise<Array<Omit<StoredUser, 'passwordHash'>>> {
    if (isSupabaseEnabled) {
      const rows = await sbFetch<
        Array<{
          id: string;
          username: string;
          display_name: string;
          role: 'admin' | 'operator' | 'viewer';
          created_at: string;
        }>
      >('plts_users', '?select=id,username,display_name,role,created_at&order=created_at.asc');
      return rows.map((r) => ({
        id: r.id,
        username: r.username,
        displayName: r.display_name,
        role: r.role,
        createdAt: r.created_at,
      }));
    }
    return this.getLocal().map(({ passwordHash: _p, ...rest }) => rest);
  }

  public async createUser(input: {
    username: string;
    displayName: string;
    role: 'admin' | 'operator' | 'viewer';
    password: string;
  }): Promise<StoredUser> {
    const clean = input.username.trim().toLowerCase();
    const passwordHash = hashPassword(input.password);

    if (isSupabaseEnabled) {
      const rows = await sbFetch<
        Array<{
          id: string;
          username: string;
          display_name: string;
          role: 'admin' | 'operator' | 'viewer';
          password_hash: string;
          created_at: string;
        }>
      >('plts_users', '', {
        method: 'POST',
        body: JSON.stringify({
          username: clean,
          display_name: input.displayName.trim() || clean,
          role: input.role,
          password_hash: passwordHash,
        }),
      });
      const r = rows[0];
      return {
        id: r.id,
        username: r.username,
        displayName: r.display_name,
        role: r.role,
        passwordHash: r.password_hash,
        createdAt: r.created_at,
      };
    }

    const list = this.getLocal();
    if (list.some((u) => u.username === clean)) {
      throw new Error(`Username "${clean}" sudah terdaftar.`);
    }
    const created: StoredUser = {
      id: crypto.randomUUID(),
      username: clean,
      displayName: input.displayName.trim() || clean,
      role: input.role,
      passwordHash,
      createdAt: new Date().toISOString(),
    };
    list.push(created);
    saveLocalUsers(list);
    return created;
  }

  public async deleteUser(id: string): Promise<boolean> {
    if (isSupabaseEnabled) {
      await sbFetch('plts_users', `?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
      return true;
    }
    const list = this.getLocal();
    const next = list.filter((u) => u.id !== id);
    if (next.length === list.length) return false;
    this.memUsers = next;
    saveLocalUsers(next);
    return true;
  }
}
