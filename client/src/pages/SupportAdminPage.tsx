import React, { useCallback, useEffect, useState } from 'react';
import { supportApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/common/Button';
import type { SupportTicket } from '../types';

interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  contactNumber?: string | null;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
}

export const SupportAdminPage: React.FC = () => {
  const { showToast } = useToast();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [contacts, setContacts] = useState<ContactSubmission[]>([]);
  const [selected, setSelected] = useState<SupportTicket | null>(null);
  const [reply, setReply] = useState('');

  const loadAll = useCallback(async () => {
    const [tRes, cRes] = await Promise.all([
      supportApi.adminListTickets(),
      supportApi.adminListContacts(),
    ]);
    setTickets(tRes.data.data ?? []);
    setContacts(cRes.data.data ?? []);
  }, []);

  useEffect(() => {
    loadAll().catch(() => {});
  }, [loadAll]);

  const openTicket = async (id: string) => {
    const res = await supportApi.getTicket(id);
    setSelected(res.data.data);
  };

  const handleStatusChange = async (id: string, status: string) => {
    await supportApi.updateTicketStatus(id, status);
    await loadAll();
    if (selected?.id === id) await openTicket(id);
    showToast(`Ticket updated to ${status}`, 'success');
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !reply.trim()) return;
    await supportApi.replyTicket(selected.id, reply.trim());
    setReply('');
    await openTicket(selected.id);
    await loadAll();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Support Administration</h1>
          <p className="page-subtitle">Manage user support tickets and contact form submissions</p>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: 'start', marginBottom: '1.5rem' }}>
        <div className="card">
          <h3 style={{ marginBottom: '0.75rem' }}>All Support Tickets ({tickets.length})</h3>
          <div style={{ display: 'grid', gap: '0.6rem' }}>
            {tickets.map((t) => (
              <div
                key={t.id}
                onClick={() => openTicket(t.id)}
                style={{
                  padding: '0.75rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-color)',
                  background: 'var(--surface-secondary)',
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <strong>{t.subject}</strong>
                  <span className="badge badge-info">{t.status}</span>
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  From: {t.user?.email} · {t.priority}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          {!selected ? (
            <p style={{ color: 'var(--text-muted)' }}>Select a ticket to respond or update status.</p>
          ) : (
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              <h3>{selected.subject}</h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{selected.description}</p>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                {['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'].map((st) => (
                  <Button
                    key={st}
                    size="sm"
                    variant={selected.status === st ? 'primary' : 'secondary'}
                    onClick={() => handleStatusChange(selected.id, st)}
                  >
                    {st}
                  </Button>
                ))}
              </div>
              <form onSubmit={handleReply} style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  className="input-field"
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="Write staff response..."
                  required
                />
                <Button type="submit" size="sm">Reply</Button>
              </form>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '0.75rem' }}>Contact Submissions ({contacts.length})</h3>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Subject</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {contacts.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>{c.email}</td>
                  <td>{c.subject}</td>
                  <td><span className="badge badge-info">{c.status}</span></td>
                  <td>{new Date(c.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
