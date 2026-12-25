import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Send, ExternalLink } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { endpointApi } from '../services/api';
import { Button } from '../components/common/Button';
import type { Endpoint } from '../types';

export const DeveloperPlaygroundPage: React.FC = () => {
  const { activeWorkspace } = useAuth();
  const { showToast } = useToast();
  const [endpoints, setEndpoints] = useState<Endpoint[]>([]);
  const [selectedEndpointId, setSelectedEndpointId] = useState('');
  const [method, setMethod] = useState<'POST' | 'PUT' | 'PATCH'>('POST');
  const [payloadText, setPayloadText] = useState(
    JSON.stringify(
      {
        event: 'payment.succeeded',
        source: 'playground',
        data: { amount: 4900, currency: 'USD', customerId: 'cus_test_101' },
      },
      null,
      2
    )
  );
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ eventId?: string; status?: number; body?: unknown } | null>(
    null
  );

  useEffect(() => {
    if (!activeWorkspace) return;
    endpointApi.list({ workspaceId: activeWorkspace.id }).then((res) => {
      const list: Endpoint[] = res.data.data ?? [];
      setEndpoints(list);
      if (list.length > 0 && !selectedEndpointId) {
        setSelectedEndpointId(list[0].id);
      }
    });
  }, [activeWorkspace, selectedEndpointId]);

  const selectedEndpoint = endpoints.find((e) => e.id === selectedEndpointId);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEndpoint) return;

    let parsed: unknown;
    try {
      parsed = JSON.parse(payloadText);
    } catch {
      showToast('Payload must be valid JSON', 'error');
      return;
    }

    setSending(true);
    try {
      const res = await axios.request({
        url: selectedEndpoint.webhookUrl,
        method,
        data: parsed,
        headers: { 'Content-Type': 'application/json' },
      });
      setResult({
        status: res.status,
        eventId: res.data?.data?.eventId,
        body: res.data,
      });
      showToast('Sample webhook accepted!', 'success');
    } catch (err: unknown) {
      const axiosErr = err as { response?: { status?: number; data?: unknown } };
      setResult({
        status: axiosErr.response?.status ?? 500,
        body: axiosErr.response?.data ?? { message: 'Request failed' },
      });
      showToast('Webhook request failed', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Developer Playground</h1>
          <p className="page-subtitle">
            Send sample webhook payloads to any endpoint and inspect the resulting event
          </p>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <form onSubmit={handleSend} style={{ display: 'grid', gap: '1rem' }}>
            <div className="input-group">
              <label className="input-label">Target Endpoint</label>
              <select
                className="form-select"
                value={selectedEndpointId}
                onChange={(e) => setSelectedEndpointId(e.target.value)}
                required
              >
                {endpoints.length === 0 && <option value="">No endpoints available</option>}
                {endpoints.map((ep) => (
                  <option key={ep.id} value={ep.id}>
                    {ep.name} ({ep.uniqueToken})
                  </option>
                ))}
              </select>
            </div>

            {selectedEndpoint && (
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                URL: <code className="mono">{selectedEndpoint.webhookUrl}</code>
              </div>
            )}

            <div className="input-group">
              <label className="input-label">HTTP Method</label>
              <select
                className="form-select"
                value={method}
                onChange={(e) => setMethod(e.target.value as 'POST' | 'PUT' | 'PATCH')}
              >
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="PATCH">PATCH</option>
              </select>
            </div>

            <div className="input-group">
              <label className="input-label">JSON Payload</label>
              <textarea
                className="input-field mono"
                rows={10}
                value={payloadText}
                onChange={(e) => setPayloadText(e.target.value)}
                style={{ fontSize: '0.85rem' }}
              />
            </div>

            <Button type="submit" loading={sending} disabled={!selectedEndpoint}>
              <Send size={15} /> Send Sample Webhook
            </Button>
          </form>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: '0.75rem' }}>Response</h3>
          {!result ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Send a sample webhook to view the HTTP response and event ID.
            </p>
          ) : (
            <div style={{ display: 'grid', gap: '0.85rem' }}>
              <div>
                <span className={`badge ${result.status && result.status < 300 ? 'badge-success' : 'badge-danger'}`}>
                  HTTP {result.status}
                </span>
              </div>
              {result.eventId && (
                <div>
                  <Link to={`/events/${result.eventId}`} className="btn btn-secondary btn-sm">
                    <ExternalLink size={14} /> Open Event Inspector
                  </Link>
                </div>
              )}
              <pre
                className="json-viewer"
                style={{
                  padding: '0.85rem',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--surface-secondary)',
                  border: '1px solid var(--border-color)',
                  overflowX: 'auto',
                }}
              >
                {JSON.stringify(result.body, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
