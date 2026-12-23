import type {
  AlertsResponse,
  ApiStatusResponse,
  ControlAuditLog,
  EnergyReportResponse,
  GridMapDocument,
  GridMapPayload,
  IntradayResponse,
  InverterConfigResponse,
  MaintenanceTicket,
  OverviewResponse,
  PlnResponse,
  SiteContact,
  UserProfile,
  UserRole,
} from './types';

export type AuthUser = UserProfile;

const TOKEN_STORAGE_KEY = 'miangas-plts-auth-token';

export const getAuthToken = (): string | null => {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
};

export const setAuthToken = (token: string | null) => {
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore
  }
};

let unauthorizedHandler: (() => void) | null = null;
export const setUnauthorizedHandler = (fn: () => void) => {
  unauthorizedHandler = fn;
};

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options?.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });
  const data = await res.json();
  if (res.status === 401 && !url.includes('/api/auth/login')) {
    setAuthToken(null);
    unauthorizedHandler?.();
    throw new Error(data.error || 'Sesi berakhir. Silakan login kembali.');
  }
  if (!res.ok) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data as T;
}

export const api = {
  login: async (username: string, password: string) => {
    const res = await request<{ ok: boolean; token: string; user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    setAuthToken(res.token);
    return res;
  },
  logout: () => {
    setAuthToken(null);
  },
  me: () => request<{ ok: boolean; user: UserProfile; supabaseConnected: boolean }>('/api/auth/me'),
  updateProfile: (patch: {
    displayName?: string;
    email?: string;
    phone?: string;
    jobTitle?: string;
    department?: string;
    bio?: string;
    avatarUrl?: string;
    currentPassword?: string;
    newPassword?: string;
  }) =>
    request<{ ok: boolean; user: UserProfile }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  getUsers: () =>
    request<{ ok: boolean; users: UserProfile[]; storage: 'supabase' | 'local' }>('/api/auth/users'),
  createUser: (body: {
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
  }) =>
    request<{ ok: boolean; user: UserProfile }>('/api/auth/users', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateUser: (
    id: string,
    patch: {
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
  ) =>
    request<{ ok: boolean; user: UserProfile }>(`/api/auth/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  deleteUser: (id: string) =>
    request<{ ok: boolean }>(`/api/auth/users/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  getOverview: (refresh = false) =>
    request<OverviewResponse>(`/api/overview${refresh ? '?refresh=1' : ''}`),
  getStatus: () => request<ApiStatusResponse>('/api/status'),
  getConfig: (deviceSn?: string) =>
    request<InverterConfigResponse>(
      `/api/config${deviceSn ? `?deviceSn=${encodeURIComponent(deviceSn)}` : ''}`
    ),
  executeControl: (body: {
    action: string;
    deviceSn: string;
    payload: Record<string, unknown>;
    operator?: string;
  }) =>
    request<{
      ok: boolean;
      code?: string;
      msg?: string;
      auditLog: ControlAuditLog;
    }>('/api/control/execute', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  getTickets: () => request<{ tickets: MaintenanceTicket[] }>('/api/crm/tickets'),
  createTicket: (body: Omit<MaintenanceTicket, 'id' | 'createdAt' | 'updatedAt'>) =>
    request<{ ok: boolean; ticket: MaintenanceTicket }>('/api/crm/tickets', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateTicket: (id: string, patch: Partial<MaintenanceTicket>) =>
    request<{ ok: boolean; ticket: MaintenanceTicket }>(`/api/crm/tickets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  deleteTicket: (id: string) =>
    request<{ ok: boolean }>(`/api/crm/tickets/${id}`, { method: 'DELETE' }),
  getContacts: () => request<{ contacts: SiteContact[] }>('/api/crm/contacts'),
  createContact: (body: Omit<SiteContact, 'id'>) =>
    request<{ ok: boolean; contact: SiteContact }>('/api/crm/contacts', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  deleteContact: (id: string) =>
    request<{ ok: boolean }>(`/api/crm/contacts/${id}`, { method: 'DELETE' }),
  getAuditLogs: () => request<{ auditLogs: ControlAuditLog[] }>('/api/crm/audit'),
  getGridMaps: () =>
    request<{ ok: boolean; maps: GridMapDocument[]; storage: 'supabase' | 'local' }>('/api/grid-maps'),
  createGridMap: (body: {
    name: string;
    subtitle?: string;
    category?: string;
    data: GridMapPayload;
  }) =>
    request<{ ok: boolean; map: GridMapDocument }>('/api/grid-maps', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateGridMap: (
    id: string,
    patch: {
      name?: string;
      subtitle?: string;
      category?: string;
      data?: GridMapPayload;
    }
  ) =>
    request<{ ok: boolean; map: GridMapDocument }>(`/api/grid-maps/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  deleteGridMap: (id: string) =>
    request<{ ok: boolean }>(`/api/grid-maps/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  resetGridMap: (id: string) =>
    request<{ ok: boolean; map: GridMapDocument }>(`/api/grid-maps/${encodeURIComponent(id)}/reset`, {
      method: 'POST',
    }),
  getEnergyReport: (period: 'daily' | 'monthly', year: number, month?: number) => {
    const params = new URLSearchParams({ period, year: String(year) });
    if (month) params.set('month', String(month));
    return request<EnergyReportResponse>(`/api/reports/energy?${params.toString()}`);
  },
  getIntraday: (date?: string) =>
    request<IntradayResponse>(
      `/api/reports/intraday${date ? `?date=${encodeURIComponent(date)}` : ''}`
    ),
  getPlnData: (year?: number, month?: number) => {
    const params = new URLSearchParams();
    if (year) params.set('year', String(year));
    if (month) params.set('month', String(month));
    const qs = params.toString();
    return request<PlnResponse>(`/api/pln${qs ? `?${qs}` : ''}`);
  },
  getAlerts: (days = 30) =>
    request<AlertsResponse>(`/api/alerts?days=${encodeURIComponent(String(days))}`),
  getExportUrl: (
    period: 'daily' | 'monthly',
    format: 'csv' | 'json',
    year: number,
    month?: number
  ) => {
    const params = new URLSearchParams({ period, format, year: String(year) });
    if (month) params.set('month', String(month));
    const token = getAuthToken();
    if (token) params.set('token', token);
    return `/api/reports/export?${params.toString()}`;
  },
};
