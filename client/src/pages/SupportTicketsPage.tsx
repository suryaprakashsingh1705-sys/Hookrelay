import React, { useCallback, useEffect, useState } from 'react';
import { MessageSquare, Plus, Send } from 'lucide-react';
import { supportApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import type { SupportTicket } from '../types';

export const SupportTicketsPage: React.FC = () => {
  const { showToast } = useToast();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('WEBHOOK');
  const [priority, setPriority] = useState('MEDIUM');
  const [replyText, setReplyText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadTickets = useCallback(async () => {
    const res = await supportApi.listTickets();
    setTickets(res.data.data ?? []);
  }, []);

  useEffect(() => {
    loadTickets().catch(() => {});
  }, [loadTickets]);

  const openTicket = async (id: string) => {
    const res = await supportApi.getTicket(id);
    setSelectedTicket(res.data.data);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await supportApi.createTicket({ subject, description, category, priority });
      showToast('Support ticket created', 'success');
      setSubject('');
      setDescription('');
      setShowCreate(false);
      await loadTickets();
      await openTicket(res.data.data.id);
    } catch {
      showToast('Failed to create ticket', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyText.trim()) return;
    setSubmitting(true);
    try {
      await supportApi.replyTicket(selectedTicket.id, replyText.trim());
      setReplyText('');
      await openTicket(selectedTicket.id);
      await loadTickets();
    } catch {
      showToast('Failed to send reply', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseTicket = async () => {
    if (!selectedTicket) return;
    await supportApi.updateTicketStatus(selectedTicket.id, 'CLOSED');
    await openTicket(selectedTicket.id);
    await loadTickets();
    showToast('Ticket closed', 'info');
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Support Tickets</h1>
          <p className="page-subtitle">Submit tickets 24/7 and track responses from support staff</p>
        </div>
        <Button onClick={() => setShowCreate((prev) => !prev)}>
          <Plus size={16} /> New Ticket
        </Button>
      </div>

      {showCreate && (
        <div className="card" style={{ marginBottom: '1.25rem' }}>
          <form onSubmit={handleCreate} style={{ display: 'grid', gap: '0.85rem' }}>
            <Input
              label="Subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
              minLength={3}
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div className="input-group">
                <label className="input-label">Category</label>
                <select className="form-select" value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="ACCOUNT">Account</option>
                  <option value="PROJECT">Project</option>
                  <option value="WEBHOOK">Webhook</option>
                  <option value="DELIVERY">Delivery</option>
                  <option value="BILLING">Billing</option>
                  <option value="BUG_REPORT">Bug Report</option>
                  <option value="FEATURE_REQUEST">Feature Request</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">Priority</label>
                <select className="form-select" value={priority} onChange={(e) => setPriority(e.target.value)}>
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </select>
              </div>
            </div>
            <div className="input-group">
              <label className="input-label">Description</label>
              <textarea
                className="input-field"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                minLength={10}
              />
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <Button type="submit" loading={submitting}>Submit Ticket</Button>
              <Button type="button" variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Button>
            </div>
          </form>
        </div>
      )}

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h3 style={{ marginBottom: '0.75rem' }}>Your Tickets</h3>
          {tickets.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No support tickets yet.</p>
          ) : (
            <div style={{ display: 'grid', gap: '0.6rem' }}>
              {tickets.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => openTicket(t.id)}
                  style={{
                    textAlign: 'left',
                    padding: '0.75rem',
                    borderRadius: 'var(--radius-md)',
                    border: `1px solid ${selectedTicket?.id === t.id ? 'var(--primary)' : 'var(--border-color)'}`,
                    background: 'var(--surface-secondary)',
                    color: 'var(--text-primary)',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                    <strong>{t.subject}</strong>
                    <span className="badge badge-info">{t.status}</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    {t.category} · {t.priority} · {new Date(t.updatedAt).toLocaleDateString()}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          {!selectedTicket ? (
            <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem 0' }}>
              <MessageSquare size={24} style={{ margin: '0 auto 0.5rem' }} />
              <p>Select a ticket to view conversation</p>
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <div>
                  <h3>{selectedTicket.subject}</h3>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    {selectedTicket.category} · {selectedTicket.priority} · {selectedTicket.status}
                  </span>
                </div>
                {selectedTicket.status !== 'CLOSED' && (
                  <Button variant="secondary" size="sm" onClick={handleCloseTicket}>
                    Close Ticket
                  </Button>
                )}
              </div>

              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1rem' }}>
                {selectedTicket.description}
              </p>

              <div style={{ display: 'grid', gap: '0.6rem', marginBottom: '1rem' }}>
                {(selectedTicket.messages ?? []).map((m) => (
                  <div
                    key={m.id}
                    style={{
                      padding: '0.65rem 0.85rem',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--surface-secondary)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                      <strong>{m.sender.name}</strong>{' '}
                      {m.sender.appRole === 'SUPPORT_ADMIN' && (
                        <span className="badge badge-info">Support Staff</span>
                      )}{' '}
                      · {new Date(m.createdAt).toLocaleString()}
                    </div>
                    <div style={{ fontSize: '0.9rem' }}>{m.message}</div>
                  </div>
                ))}
              </div>

              {selectedTicket.status !== 'CLOSED' && (
                <form onSubmit={handleReply} style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    className="input-field"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write a reply..."
                    required
                  />
                  <Button type="submit" loading={submitting}>
                    <Send size={14} /> Send
                  </Button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
