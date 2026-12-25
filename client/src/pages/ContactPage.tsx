import React, { useEffect, useState } from 'react';
import { Mail, Phone, Clock, CheckCircle2 } from 'lucide-react';
import { supportApi } from '../services/api';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { useToast } from '../context/ToastContext';

export const ContactPage: React.FC = () => {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [publicInfo, setPublicInfo] = useState<{
    supportEmail: string | null;
    supportPhone: string | null;
    supportAvailability: string | null;
  } | null>(null);

  useEffect(() => {
    supportApi
      .getPublicInfo()
      .then((res) => setPublicInfo(res.data?.data ?? null))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await supportApi.submitContact({
        name,
        email,
        contactNumber: contactNumber || undefined,
        subject,
        message,
        website,
      });
      setSubmitted(true);
      setName('');
      setEmail('');
      setContactNumber('');
      setSubject('');
      setMessage('');
      showToast('Message sent successfully', 'success');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error
          ?.message || 'Failed to submit contact form';
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="hr-public-page-container">
      <h1 style={{ marginBottom: '0.5rem' }}>Contact Us</h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
        Send a message to the HookRelay team. Submissions are stored securely for review.
      </p>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '1.5rem',
          alignItems: 'start',
        }}
      >
        <div className="hr-public-card">
          {submitted ? (
            <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
              <CheckCircle2 size={36} color="var(--success)" style={{ margin: '0 auto 0.75rem' }} />
              <h3>Message Received</h3>
              <p style={{ color: 'var(--text-secondary)', margin: '0.5rem 0 1.25rem' }}>
                Thank you for reaching out. Your inquiry has been recorded.
              </p>
              <Button variant="secondary" onClick={() => setSubmitted(false)}>
                Send Another Message
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1rem' }}>
              <Input
                label="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                minLength={2}
              />
              <Input
                label="Email Address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <Input
                label="Contact Number (Optional)"
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value)}
              />
              <Input
                label="Subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
                minLength={3}
              />
              <div className="input-group">
                <label className="input-label">Message</label>
                <textarea
                  className="input-field"
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                  minLength={10}
                  placeholder="Describe your question or issue..."
                />
              </div>
              <input
                type="text"
                name="website"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                style={{ display: 'none' }}
                aria-hidden="true"
              />
              <Button type="submit" loading={submitting}>
                Send Message
              </Button>
            </form>
          )}
        </div>

        <div className="hr-public-card" style={{ display: 'grid', gap: '1rem' }}>
          <h3>Support Channels</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: 1.6 }}>
            Support tickets can be submitted 24/7 from your authenticated dashboard.
          </p>
          {publicInfo?.supportEmail && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.92rem' }}>
              <Mail size={16} color="var(--primary)" />
              <span>{publicInfo.supportEmail}</span>
            </div>
          )}
          {publicInfo?.supportPhone && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.92rem' }}>
              <Phone size={16} color="var(--primary)" />
              <span>{publicInfo.supportPhone}</span>
            </div>
          )}
          {publicInfo?.supportAvailability && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.92rem' }}>
              <Clock size={16} color="var(--primary)" />
              <span>{publicInfo.supportAvailability}</span>
            </div>
          )}
          {!publicInfo?.supportEmail && !publicInfo?.supportPhone && (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              Direct email/phone contact details can be configured via <code>SUPPORT_EMAIL</code>{' '}
              and <code>SUPPORT_PHONE</code> in <code>server/.env</code>.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
