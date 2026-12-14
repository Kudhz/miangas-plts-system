import React, { useEffect, useState } from 'react';
import { Plus, Trash2, CheckCircle, Clock, Users, ShieldCheck } from 'lucide-react';
import { api } from '../api';
import { CustomSelect } from './CustomSelect';
import type { ControlAuditLog, MaintenanceTicket, SiteContact } from '../types';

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
      <div
        className="inline-flex flex-wrap gap-1.5 p-1 rounded-xl border"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        {[
          { id: 'tickets', label: `Tiket Maintenance (${tickets.length})`, icon: Clock },
          { id: 'contacts', label: `PIC & Teknisi (${contacts.length})`, icon: Users },
          { id: 'audit', label: `Audit Log (${auditLogs.length})`, icon: ShieldCheck },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as 'tickets' | 'contacts' | 'audit')}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer"
              style={
                active
                  ? { backgroundColor: 'var(--accent-emerald)', color: '#FFFFFF' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {loading && (
        <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Memuat data CRM...
        </div>
      )}

      {!loading && tab === 'tickets' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleAddTicket} className="scada-panel p-5 space-y-3 h-fit">
            <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              Buat Tiket Operasional
            </h3>
            <label className="block">
              <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Judul Pekerjaan / Temuan
              </span>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Misal: Pembersihan modul PV string 1"
                className="scada-input mt-1 w-full px-3 py-2 text-sm"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-xs font-medium block mb-1" style={{ color: 'var(--text-muted)' }}>
                  Kategori
                </span>
                <CustomSelect
                  ariaLabel="Kategori Tiket"
                  value={category}
                  onChange={(v) => setCategory(v as MaintenanceTicket['category'])}
                  className="text-sm"
                  options={[
                    { value: 'Preventive', label: 'Preventive' },
                    { value: 'Inverter', label: 'Inverter' },
                    { value: 'Battery', label: 'Battery' },
                    { value: 'Grid/Gen', label: 'Grid/Gen' },
                    { value: 'Inspection', label: 'Inspection' },
                  ]}
                />
              </div>
              <div>
                <span className="text-xs font-medium block mb-1" style={{ color: 'var(--text-muted)' }}>
                  Prioritas
                </span>
                <CustomSelect
                  ariaLabel="Prioritas Tiket"
                  value={priority}
                  onChange={(v) => setPriority(v as MaintenanceTicket['priority'])}
                  className="text-sm"
                  options={[
                    { value: 'Low', label: 'Low' },
                    { value: 'Medium', label: 'Medium' },
                    { value: 'High', label: 'High' },
                    { value: 'Critical', label: 'Critical' },
                  ]}
                />
              </div>
            </div>
            <label className="block">
              <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                PIC / Teknisi
              </span>
              <input
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
                placeholder="Nama teknisi"
                className="scada-input mt-1 w-full px-3 py-2 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Catatan Teknis
              </span>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Detail pemeriksaan atau tindak lanjut..."
                className="scada-input mt-1 w-full px-3 py-2 text-sm"
              />
            </label>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-opacity hover:opacity-90 cursor-pointer"
              style={{ backgroundColor: 'var(--c-primary)', color: 'var(--c-primary-fg)' }}
            >
              <Plus className="h-4 w-4" />
              Simpan Tiket
            </button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {tickets.map((t) => (
              <div
                key={t.id}
                className="scada-panel p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-data text-xs" style={{ color: 'var(--text-muted)' }}>
                      {t.id}
                    </span>
                    <span
                      className="text-xs font-medium px-2 py-0.5 rounded"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {t.category}
                    </span>
                    <span
                      className="text-xs font-semibold px-2 py-0.5 rounded"
                      style={
                        t.priority === 'Critical' || t.priority === 'High'
                          ? {
                              backgroundColor: 'var(--accent-danger-bg)',
                              color: 'var(--accent-danger)',
                            }
                          : {
                              backgroundColor: 'var(--accent-solar-bg)',
                              color: 'var(--accent-solar)',
                            }
                      }
                    >
                      {t.priority}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                    {t.title}
                  </h4>
                  {t.notes && (
                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {t.notes}
                    </p>
                  )}
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    PIC: {t.assignee}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCycleStatus(t)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer"
                    style={
                      t.status === 'Resolved'
                        ? {
                            backgroundColor: 'var(--accent-emerald-bg)',
                            borderColor: 'var(--accent-emerald-border)',
                            color: 'var(--accent-emerald)',
                          }
                        : t.status === 'In Progress'
                          ? {
                              backgroundColor: 'var(--accent-load-bg)',
                              borderColor: 'var(--accent-load-border)',
                              color: 'var(--accent-load)',
                            }
                          : {
                              backgroundColor: 'var(--bg-subtle)',
                              borderColor: 'var(--border-strong)',
                              color: 'var(--text-secondary)',
                            }
                    }
                  >
                    <CheckCircle className="h-3.5 w-3.5" />
                    {t.status}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteTicket(t.id)}
                    aria-label={`Hapus tiket ${t.id}`}
                    className="p-1.5 rounded-lg cursor-pointer"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {!loading && tab === 'contacts' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleAddContact} className="scada-panel p-5 space-y-3 h-fit">
            <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              Tambah PIC / Teknisi Site
            </h3>
            <input
              required
              value={cName}
              onChange={(e) => setCName(e.target.value)}
              placeholder="Nama lengkap"
              className="scada-input w-full px-3 py-2 text-sm"
            />
            <input
              value={cRole}
              onChange={(e) => setCRole(e.target.value)}
              placeholder="Peran (misal: Teknisi Listrik)"
              className="scada-input w-full px-3 py-2 text-sm"
            />
            <input
              value={cPhone}
              onChange={(e) => setCPhone(e.target.value)}
              placeholder="Nomor Telepon / WhatsApp"
              className="scada-input w-full px-3 py-2 text-sm"
            />
            <input
              value={cEmail}
              onChange={(e) => setCEmail(e.target.value)}
              placeholder="Email"
              className="scada-input w-full px-3 py-2 text-sm"
            />
            <input
              value={cOrg}
              onChange={(e) => setCOrg(e.target.value)}
              placeholder="Instansi / Organisasi"
              className="scada-input w-full px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-opacity hover:opacity-90 cursor-pointer"
              style={{ backgroundColor: 'var(--c-primary)', color: 'var(--c-primary-fg)' }}
            >
              <Plus className="h-4 w-4" />
              Simpan Kontak
            </button>
          </form>

          <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 h-fit">
            {contacts.map((c) => (
              <div key={c.id} className="scada-panel p-4 flex justify-between gap-3">
                <div className="space-y-1 text-sm">
                  <div className="font-bold" style={{ color: 'var(--text-primary)' }}>
                    {c.name}
                  </div>
                  <div className="text-xs font-semibold" style={{ color: 'var(--accent-emerald)' }}>
                    {c.role}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {c.organization}
                  </div>
                  <div className="text-xs font-data pt-1" style={{ color: 'var(--text-secondary)' }}>
                    {c.phone}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {c.email}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteContact(c.id)}
                  aria-label={`Hapus kontak ${c.name}`}
                  className="p-1.5 h-fit rounded-lg cursor-pointer"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {!loading && tab === 'audit' && (
        <section className="scada-panel overflow-hidden">
          <div className="px-5 py-4 border-b" style={{ borderColor: 'var(--border-hairline)' }}>
            <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              Audit Trail Perintah Kontrol Inverter
            </h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Setiap perintah yang dikirim dari halaman Inverter Control tercatat otomatis di sini
            </p>
          </div>
          {auditLogs.length === 0 ? (
            <div className="p-6 text-sm" style={{ color: 'var(--text-muted)' }}>
              Belum ada perintah kontrol yang dikirim.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr
                    className="border-b"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    <th className="px-4 py-2.5 font-semibold">Waktu</th>
                    <th className="px-4 py-2.5 font-semibold">Action</th>
                    <th className="px-4 py-2.5 font-semibold">Endpoint</th>
                    <th className="px-4 py-2.5 font-semibold">Status</th>
                    <th className="px-4 py-2.5 font-semibold">Respons</th>
                  </tr>
                </thead>
                <tbody className="divide-y font-data" style={{ borderColor: 'var(--border-hairline)' }}>
                  {auditLogs.map((log) => (
                    <tr key={log.id} style={{ borderColor: 'var(--border-hairline)' }}>
                      <td className="px-4 py-2.5" style={{ color: 'var(--text-muted)' }}>
                        {new Date(log.timestamp).toLocaleString('id-ID')}
                      </td>
                      <td className="px-4 py-2.5 font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {log.action}
                      </td>
                      <td className="px-4 py-2.5" style={{ color: 'var(--text-secondary)' }}>
                        {log.endpoint}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className="px-2 py-0.5 rounded font-semibold"
                          style={
                            log.success
                              ? {
                                  backgroundColor: 'var(--accent-emerald-bg)',
                                  color: 'var(--accent-emerald)',
                                }
                              : {
                                  backgroundColor: 'var(--accent-danger-bg)',
                                  color: 'var(--accent-danger)',
                                }
                          }
                        >
                          {log.success ? 'OK' : `ERR ${log.responseCode ?? ''}`}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-sans" style={{ color: 'var(--text-secondary)' }}>
                        {log.responseMessage || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
