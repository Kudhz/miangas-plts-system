import React, { useEffect, useState } from 'react';
import { Plus, Trash2, CheckCircle, Clock, Users, ShieldCheck } from 'lucide-react';
import { api } from '../api';
import type { ControlAuditLog, MaintenanceTicket, SiteContact } from '../types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export const CrmPage: React.FC = () => {
  const [tab, setTab] = useState<'tickets' | 'contacts' | 'audit'>('tickets');
  const [tickets, setTickets] = useState<MaintenanceTicket[]>([]);
  const [contacts, setContacts] = useState<SiteContact[]>([]);
  const [auditLogs, setAuditLogs] = useState<ControlAuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<MaintenanceTicket['category']>('Preventive');
  const [priority, setPriority] = useState<MaintenanceTicket['priority']>('Medium');
  const [assignee, setAssignee] = useState('');
  const [notes, setNotes] = useState('');

  const [cName, setCName] = useState('');
  const [cRole, setCRole] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cOrg, setCOrg] = useState('PLTS Bandara Miangas');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [tRes, cRes, aRes] = await Promise.all([
        api.getTickets(),
        api.getContacts(),
        api.getAuditLogs(),
      ]);
      setTickets(tRes.tickets);
      setContacts(cRes.contacts);
      setAuditLogs(aRes.auditLogs);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleAddTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await api.createTicket({
      title,
      category,
      priority,
      status: 'Open',
      assignee: assignee || 'Tim Teknisi PLTS',
      notes,
    });
    setTitle('');
    setAssignee('');
    setNotes('');
    loadAll();
  };

  const handleCycleStatus = async (t: MaintenanceTicket) => {
    const next: MaintenanceTicket['status'] =
      t.status === 'Open' ? 'In Progress' : t.status === 'In Progress' ? 'Resolved' : 'Open';
    await api.updateTicket(t.id, { status: next });
    loadAll();
  };

  const handleDeleteTicket = async (id: string) => {
    await api.deleteTicket(id);
    loadAll();
  };

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cName.trim()) return;
    await api.createContact({
      name: cName,
      role: cRole || 'Teknisi',
      phone: cPhone || '-',
      email: cEmail || '-',
      organization: cOrg || 'PLTS Bandara Miangas',
    });
    setCName('');
    setCRole('');
    setCPhone('');
    setCEmail('');
    loadAll();
  };

  const handleDeleteContact = async (id: string) => {
    await api.deleteContact(id);
    loadAll();
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">CRM & Maintenance</h1>
        <p className="text-sm text-muted-foreground">
          Tiket pemeliharaan site, daftar PIC teknisi, dan audit trail perintah kontrol inverter.
        </p>
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as 'tickets' | 'contacts' | 'audit')} className="space-y-6">
        <TabsList>
          <TabsTrigger value="tickets">
            <Clock className="size-4" />
            <span>Tiket ({tickets.length})</span>
          </TabsTrigger>
          <TabsTrigger value="contacts">
            <Users className="size-4" />
            <span>PIC & Teknisi ({contacts.length})</span>
          </TabsTrigger>
          <TabsTrigger value="audit">
            <ShieldCheck className="size-4" />
            <span>Audit Log ({auditLogs.length})</span>
          </TabsTrigger>
        </TabsList>

        {loading && <div className="text-sm text-muted-foreground">Memuat data CRM...</div>}

        <TabsContent value="tickets">
          {!loading && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Buat Tiket Operasional</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleAddTicket} className="space-y-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="ticket-title">Judul Pekerjaan / Temuan</Label>
                      <Input
                        id="ticket-title"
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Misal: Pembersihan modul PV string 1"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label>Kategori</Label>
                        <Select
                          value={category}
                          onValueChange={(v) => setCategory(v as MaintenanceTicket['category'])}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Preventive">Preventive</SelectItem>
                            <SelectItem value="Inverter">Inverter</SelectItem>
                            <SelectItem value="Battery">Battery</SelectItem>
                            <SelectItem value="Grid/Gen">Grid/Gen</SelectItem>
                            <SelectItem value="Inspection">Inspection</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label>Prioritas</Label>
                        <Select
                          value={priority}
                          onValueChange={(v) => setPriority(v as MaintenanceTicket['priority'])}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Low">Low</SelectItem>
                            <SelectItem value="Medium">Medium</SelectItem>
                            <SelectItem value="High">High</SelectItem>
                            <SelectItem value="Critical">Critical</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="ticket-pic">PIC / Teknisi</Label>
                      <Input
                        id="ticket-pic"
                        value={assignee}
                        onChange={(e) => setAssignee(e.target.value)}
                        placeholder="Nama teknisi"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="ticket-notes">Catatan Teknis</Label>
                      <Textarea
                        id="ticket-notes"
                        rows={3}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Detail pemeriksaan atau tindak lanjut..."
                      />
                    </div>
                    <Button type="submit" className="w-full">
                      <Plus className="size-4" />
                      <span>Simpan Tiket</span>
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <div className="lg:col-span-2 space-y-3">
                {tickets.map((t) => (
                  <Card key={t.id} className="py-4">
                    <CardContent className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-data text-xs text-muted-foreground">{t.id}</span>
                          <Badge variant="secondary">{t.category}</Badge>
                          <Badge
                            variant={
                              t.priority === 'Critical' || t.priority === 'High'
                                ? 'destructive'
                                : 'warning'
                            }
                          >
                            {t.priority}
                          </Badge>
                        </div>
                        <h4 className="text-sm font-semibold">{t.title}</h4>
                        {t.notes && <p className="text-xs text-muted-foreground">{t.notes}</p>}
                        <div className="text-xs text-muted-foreground">PIC: {t.assignee}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          type="button"
                          size="sm"
                          variant={t.status === 'Resolved' ? 'secondary' : 'outline'}
                          onClick={() => handleCycleStatus(t)}
                        >
                          <CheckCircle className="size-3.5" />
                          <span>{t.status}</span>
                        </Button>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          onClick={() => handleDeleteTicket(t.id)}
                          aria-label={`Hapus tiket ${t.id}`}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="contacts">
          {!loading && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Tambah PIC / Teknisi Site</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleAddContact} className="space-y-3">
                    <Input required value={cName} onChange={(e) => setCName(e.target.value)} placeholder="Nama lengkap" />
                    <Input value={cRole} onChange={(e) => setCRole(e.target.value)} placeholder="Peran (misal: Teknisi Listrik)" />
                    <Input value={cPhone} onChange={(e) => setCPhone(e.target.value)} placeholder="Nomor Telepon / WhatsApp" />
                    <Input value={cEmail} onChange={(e) => setCEmail(e.target.value)} placeholder="Email" />
                    <Input value={cOrg} onChange={(e) => setCOrg(e.target.value)} placeholder="Instansi / Organisasi" />
                    <Button type="submit" className="w-full">
                      <Plus className="size-4" />
                      <span>Simpan Kontak</span>
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                {contacts.map((c) => (
                  <Card key={c.id} className="py-4">
                    <CardContent className="flex justify-between gap-3">
                      <div className="space-y-1 text-sm">
                        <div className="font-semibold">{c.name}</div>
                        <Badge variant="success">{c.role}</Badge>
                        <div className="text-xs text-muted-foreground">{c.organization}</div>
                        <div className="text-xs font-data pt-1">{c.phone}</div>
                        <div className="text-xs text-muted-foreground">{c.email}</div>
                      </div>
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        onClick={() => handleDeleteContact(c.id)}
                        aria-label={`Hapus kontak ${c.name}`}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="audit">
          {!loading && (
            <Card>
              <CardHeader>
                <CardTitle>Audit Trail Perintah Kontrol Inverter</CardTitle>
                <CardDescription>
                  Setiap perintah yang dikirim dari halaman Inverter Control tercatat otomatis di sini
                </CardDescription>
              </CardHeader>
              <CardContent>
                {auditLogs.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Belum ada perintah kontrol yang dikirim.</p>
                ) : (
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Waktu</TableHead>
                          <TableHead>Action</TableHead>
                          <TableHead>Endpoint</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Respons</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody className="font-data text-xs">
                        {auditLogs.map((log) => (
                          <TableRow key={log.id}>
                            <TableCell className="text-muted-foreground">
                              {new Date(log.timestamp).toLocaleString('id-ID')}
                            </TableCell>
                            <TableCell className="font-semibold">{log.action}</TableCell>
                            <TableCell className="text-muted-foreground">{log.endpoint}</TableCell>
                            <TableCell>
                              <Badge variant={log.success ? 'success' : 'destructive'}>
                                {log.success ? 'OK' : `ERR ${log.responseCode ?? ''}`}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-sans text-muted-foreground">
                              {log.responseMessage || '-'}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};
