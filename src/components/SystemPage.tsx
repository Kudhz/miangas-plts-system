import React, { useEffect, useState } from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';
import { api } from '../api';
import type { ApiStatusResponse } from '../types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

interface SystemPageProps {
  onForceRefresh: () => void;
}

export const SystemPage: React.FC<SystemPageProps> = ({ onForceRefresh }) => {
  const [status, setStatus] = useState<ApiStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.getStatus();
      setStatus(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">API & System Status</h1>
          <p className="text-sm text-muted-foreground">
            Integrasi DeyeCloud Open API, status token backend, dan cache telemetri.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Cek Status</span>
          </Button>
          <Button size="sm" onClick={onForceRefresh}>
            Force Refresh Telemetri
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Status Integrasi DeyeCloud Open API</CardTitle>
          <CardDescription>
            Semua kredensial disimpan di backend (.env) dan tidak pernah diekspos ke browser
          </CardDescription>
        </CardHeader>
        <CardContent>
          {status ? (
            <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="rounded-lg border bg-muted/40 p-4">
                <dt className="text-xs text-muted-foreground">Base URL Region</dt>
                <dd className="font-data font-semibold mt-1">{status.deye.baseUrl}</dd>
              </div>
              <div className="rounded-lg border bg-muted/40 p-4">
                <dt className="text-xs text-muted-foreground">Token Session</dt>
                <dd className="mt-1 flex items-center gap-2">
                  <Badge variant={status.deye.hasActiveToken ? 'success' : 'secondary'}>
                    {status.deye.hasActiveToken ? 'AKTIF' : 'BELUM INISIALISASI'}
                  </Badge>
                  {status.deye.tokenExpiresAt && (
                    <span className="font-data text-xs text-muted-foreground">
                      exp {new Date(status.deye.tokenExpiresAt).toLocaleDateString('id-ID')}
                    </span>
                  )}
                </dd>
              </div>
              <div className="rounded-lg border bg-muted/40 p-4">
                <dt className="text-xs text-muted-foreground">Cache TTL Backend</dt>
                <dd className="font-data font-semibold mt-1">
                  {status.deye.cacheTtlSeconds} detik (hemat kuota 100k/bulan)
                </dd>
              </div>
              <div className="rounded-lg border bg-muted/40 p-4">
                <dt className="text-xs text-muted-foreground">Sinkronisasi Terakhir</dt>
                <dd className="font-data font-semibold mt-1">
                  {status.deye.lastFetchedAt
                    ? new Date(status.deye.lastFetchedAt).toLocaleString('id-ID')
                    : '-'}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="text-sm text-muted-foreground">Memuat status API...</p>
          )}
        </CardContent>
      </Card>

      <Alert variant="warning">
        <ShieldAlert className="size-4" />
        <AlertTitle>Checklist Keamanan Sebelum Production</AlertTitle>
        <AlertDescription className="text-xs">
          1. Ganti password akun DeyeCloud dan klik Reset App Secret di developer.deyecloud.com,
          lalu perbarui file <span className="font-data font-semibold">.env</span> lokal.
          2. Pastikan autentikasi login dashboard dan secret token selalu aktif saat dibuka ke internet publik.
        </AlertDescription>
      </Alert>
    </div>
  );
};
