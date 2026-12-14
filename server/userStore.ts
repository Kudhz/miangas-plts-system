import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  hashPassword,
  toPublicUser,
  type StoredUser,
  type UserProfile,
  type UserRole,
} from './auth.js';

const SUPABASE_URL = process.env.SUPABASE_URL?.replace(/\/$/, '') || '';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
export const isSupabaseEnabled = Boolean(SUPABASE_URL && SUPABASE_KEY);

const DATA_DIR = path.resolve(process.cwd(), 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

interface SupabaseUserRow {
  id: string;
  username: string;
  display_name: string;
  role: UserRole;
  email?: string | null;
  phone?: string | null;
  job_title?: string | null;
  department?: string | null;
  bio?: string | null;
  avatar_url?: string | null;
  is_active?: boolean | null;
  password_hash?: string;
  created_at: string;
  updated_at?: string | null;
}

function mapSupabaseRow(r: SupabaseUserRow): StoredUser {
  return {
    id: r.id,
    username: r.username,
    displayName: r.display_name || r.username,
    role: r.role || 'operator',
    email: r.email ?? '',
    phone: r.phone ?? '',
    jobTitle: r.job_title ?? '',
    department: r.department ?? '',
    bio: r.bio ?? '',
    avatarUrl: r.avatar_url ?? '',
    isActive: r.is_active !== false,
    passwordHash: r.password_hash ?? '',
    createdAt: r.created_at,
    updatedAt: r.updated_at ?? r.created_at,
  };
}

function normalizeLocalUser(u: Partial<StoredUser> & { id: string; username: string; passwordHash: string }): StoredUser {
  const now = new Date().toISOString();
  return {
    id: u.id,
    username: u.username,
    displayName: u.displayName || u.username,
    role: u.role || 'operator',
    email: u.email ?? '',
    phone: u.phone ?? '',
    jobTitle: u.jobTitle ?? '',
    department: u.department ?? '',
    bio: u.bio ?? '',
    avatarUrl: u.avatarUrl ?? '',
    isActive: u.isActive !== false,
    passwordHash: u.passwordHash,
    createdAt: u.createdAt || now,
    updatedAt: u.updatedAt || u.createdAt || now,
  };
}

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

function makeDefaultAdmin(): StoredUser {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    username: (process.env.ADMIN_USERNAME || 'admin').toLowerCase(),
    displayName: 'Admin Miangas PLTS',
    role: 'admin',
    email: '',
    phone: '',
    jobTitle: 'Administrator Sistem',
    department: 'PLTS Bandara Miangas',
    bio: '',
    avatarUrl: '',
    isActive: true,
    passwordHash: hashPassword(process.env.ADMIN_PASSWORD || 'miangas2026'),
    createdAt: now,
    updatedAt: now,
  };
}

function loadLocalUsers(): StoredUser[] {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(USERS_FILE)) {
      const defaultAdmin = makeDefaultAdmin();
      fs.writeFileSync(USERS_FILE, JSON.stringify([defaultAdmin], null, 2), 'utf8');
      return [defaultAdmin];
    }
    const raw = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8')) as StoredUser[];
    return raw.map(normalizeLocalUser);
  } catch {
    return [makeDefaultAdmin()];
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

export interface CreateUserInput {
  username: string;
  displayName: string;
  role: UserRole;
  password: string;
  email?: string;
  phone?: string;
  jobTitle?: string;
  department?: string;
  bio?: string;
  avatarUrl?: string;
  isActive?: boolean;
}

export interface UpdateUserInput {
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
      const rows = await sbFetch<SupabaseUserRow[]>(
        'plts_users',
        `?username=eq.${encodeURIComponent(clean)}&limit=1`
      );

      if (rows.length === 0) {
        const all = await sbFetch<Array<{ id: string }>>('plts_users', '?select=id&limit=1');
        if (all.length === 0 && clean === (process.env.ADMIN_USERNAME || 'admin').toLowerCase()) {
          return this.createUser({
            username: clean,
            displayName: 'Admin Miangas PLTS',
            role: 'admin',
            jobTitle: 'Administrator Sistem',
            department: 'PLTS Bandara Miangas',
            password: process.env.ADMIN_PASSWORD || 'miangas2026',
          });
        }
        return null;
      }

      return mapSupabaseRow(rows[0]);
    }

    return this.getLocal().find((u) => u.username === clean) ?? null;
  }

  public async findById(id: string): Promise<StoredUser | null> {
    if (isSupabaseEnabled) {
      const rows = await sbFetch<SupabaseUserRow[]>(
        'plts_users',
        `?id=eq.${encodeURIComponent(id)}&limit=1`
      );
      return rows[0] ? mapSupabaseRow(rows[0]) : null;
    }
    return this.getLocal().find((u) => u.id === id) ?? null;
  }

  public async listUsers(): Promise<UserProfile[]> {
    if (isSupabaseEnabled) {
      const rows = await sbFetch<SupabaseUserRow[]>(
        'plts_users',
        '?select=id,username,display_name,role,email,phone,job_title,department,bio,avatar_url,is_active,created_at,updated_at&order=created_at.asc'
      );
      return rows.map((r) => toPublicUser(mapSupabaseRow(r)));
    }
    return this.getLocal().map(toPublicUser);
  }

  public async createUser(input: CreateUserInput): Promise<StoredUser> {
    const clean = input.username.trim().toLowerCase();
    const passwordHash = hashPassword(input.password);
    const now = new Date().toISOString();

    if (isSupabaseEnabled) {
      const rows = await sbFetch<SupabaseUserRow[]>('plts_users', '', {
        method: 'POST',
        body: JSON.stringify({
          username: clean,
          display_name: input.displayName.trim() || clean,
          role: input.role,
          email: (input.email ?? '').trim(),
          phone: (input.phone ?? '').trim(),
          job_title: (input.jobTitle ?? '').trim(),
          department: (input.department ?? '').trim(),
          bio: (input.bio ?? '').trim(),
          avatar_url: (input.avatarUrl ?? '').trim(),
          is_active: input.isActive !== false,
          password_hash: passwordHash,
          updated_at: now,
        }),
      });
      return mapSupabaseRow(rows[0]);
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
      email: (input.email ?? '').trim(),
      phone: (input.phone ?? '').trim(),
      jobTitle: (input.jobTitle ?? '').trim(),
      department: (input.department ?? '').trim(),
      bio: (input.bio ?? '').trim(),
      avatarUrl: (input.avatarUrl ?? '').trim(),
      isActive: input.isActive !== false,
      passwordHash,
      createdAt: now,
      updatedAt: now,
    };
    list.push(created);
    saveLocalUsers(list);
    return created;
  }

  public async updateUser(id: string, patch: UpdateUserInput): Promise<StoredUser | null> {
    const now = new Date().toISOString();

    if (isSupabaseEnabled) {
      const body: Record<string, unknown> = { updated_at: now };
      if (patch.displayName !== undefined) body.display_name = patch.displayName.trim();
      if (patch.role !== undefined) body.role = patch.role;
      if (patch.email !== undefined) body.email = patch.email.trim();
      if (patch.phone !== undefined) body.phone = patch.phone.trim();
      if (patch.jobTitle !== undefined) body.job_title = patch.jobTitle.trim();
      if (patch.department !== undefined) body.department = patch.department.trim();
      if (patch.bio !== undefined) body.bio = patch.bio.trim();
      if (patch.avatarUrl !== undefined) body.avatar_url = patch.avatarUrl;
      if (patch.isActive !== undefined) body.is_active = patch.isActive;
      if (patch.password && patch.password.length >= 6) {
        body.password_hash = hashPassword(patch.password);
      }

      const rows = await sbFetch<SupabaseUserRow[]>(
        'plts_users',
        `?id=eq.${encodeURIComponent(id)}`,
        {
          method: 'PATCH',
          body: JSON.stringify(body),
        }
      );
      return rows[0] ? mapSupabaseRow(rows[0]) : null;
    }

    const list = this.getLocal();
    const idx = list.findIndex((u) => u.id === id);
    if (idx === -1) return null;

    const current = list[idx];
    const updated: StoredUser = {
      ...current,
      displayName: patch.displayName !== undefined ? patch.displayName.trim() : current.displayName,
      role: patch.role !== undefined ? patch.role : current.role,
      email: patch.email !== undefined ? patch.email.trim() : current.email,
      phone: patch.phone !== undefined ? patch.phone.trim() : current.phone,
      jobTitle: patch.jobTitle !== undefined ? patch.jobTitle.trim() : current.jobTitle,
      department: patch.department !== undefined ? patch.department.trim() : current.department,
      bio: patch.bio !== undefined ? patch.bio.trim() : current.bio,
      avatarUrl: patch.avatarUrl !== undefined ? patch.avatarUrl : current.avatarUrl,
      isActive: patch.isActive !== undefined ? patch.isActive : current.isActive,
      passwordHash:
        patch.password && patch.password.length >= 6
          ? hashPassword(patch.password)
          : current.passwordHash,
      updatedAt: now,
    };
    list[idx] = updated;
    saveLocalUsers(list);
    return updated;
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
