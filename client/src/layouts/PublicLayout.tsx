import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { HookRelayLogo } from '../components/common/HookRelayLogo';
import { ThemeToggle } from '../components/common/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { supportApi } from '../services/api';
import '../styles/layouts/PublicLayout.css';

export const PublicLayout: React.FC = () => {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [supportInfo, setSupportInfo] = useState<{
    supportEmail: string | null;
    supportPhone: string | null;
    supportAvailability: string | null;
  } | null>(null);

  useEffect(() => {
    supportApi
      .getPublicInfo()
      .then((res) => setSupportInfo(res.data?.data ?? null))
      .catch(() => {});
  }, []);

  return (
    <div className="hr-public-shell">
      <header className="hr-public-header">
        <div className="hr-public-nav-inner">
          <Link to="/" className="hr-public-brand" onClick={() => setMobileOpen(false)}>
            <HookRelayLogo size={30} />
          </Link>

          <nav className="hr-public-links" aria-label="Main navigation">
            <NavLink to="/" end>
              Home
            </NavLink>
            <NavLink to="/features">Features</NavLink>
            <NavLink to="/how-it-works">How It Works</NavLink>
            <NavLink to="/about">About</NavLink>
            <NavLink to="/docs">Documentation</NavLink>
            <NavLink to="/support">Support</NavLink>
            <NavLink to="/contact">Contact</NavLink>
          </nav>

          <div className="hr-public-actions">
            <ThemeToggle />
            {user ? (
              <Link to="/dashboard" className="btn btn-primary btn-sm">
                Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm">
                  Sign In
                </Link>
                <Link to="/signup" className="btn btn-primary btn-sm">
                  Get Started
                </Link>
              </>
            )}
            <button
              type="button"
              className="btn btn-ghost btn-sm hr-mobile-menu-btn"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="hr-mobile-drawer">
            <NavLink to="/" end onClick={() => setMobileOpen(false)}>
              Home
            </NavLink>
            <NavLink to="/features" onClick={() => setMobileOpen(false)}>
              Features
            </NavLink>
            <NavLink to="/how-it-works" onClick={() => setMobileOpen(false)}>
              How It Works
            </NavLink>
            <NavLink to="/about" onClick={() => setMobileOpen(false)}>
              About
            </NavLink>
            <NavLink to="/docs" onClick={() => setMobileOpen(false)}>
              Documentation
            </NavLink>
            <NavLink to="/support" onClick={() => setMobileOpen(false)}>
              Support
            </NavLink>
            <NavLink to="/contact" onClick={() => setMobileOpen(false)}>
              Contact
            </NavLink>
            {user ? (
              <Link
                to="/dashboard"
                className="btn btn-primary btn-sm"
                onClick={() => setMobileOpen(false)}
              >
                Open Dashboard
              </Link>
            ) : (
              <div className="hr-mobile-auth">
                <Link to="/login" className="btn btn-secondary btn-sm" onClick={() => setMobileOpen(false)}>
                  Sign In
                </Link>
                <Link to="/signup" className="btn btn-primary btn-sm" onClick={() => setMobileOpen(false)}>
                  Get Started
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      <main className="hr-public-main">
        <Outlet />
      </main>

      <footer className="hr-public-footer">
        <div className="hr-footer-grid">
          <div className="hr-footer-brand">
            <HookRelayLogo size={28} />
            <p>
              Receive. Inspect. Deliver. Replay. Developer infrastructure for reliable webhook
              ingestion, background delivery, and real-time observability.
            </p>
          </div>
          <div>
            <h4>Platform</h4>
            <ul>
              <li>
                <Link to="/features">Features</Link>
              </li>
              <li>
                <Link to="/how-it-works">How It Works</Link>
              </li>
              <li>
                <Link to="/docs">Documentation</Link>
              </li>
              <li>
                <Link to="/about">About HookRelay</Link>
              </li>
            </ul>
          </div>
          <div>
            <h4>Support</h4>
            <ul>
              <li>
                <Link to="/support">Support Center</Link>
              </li>
              <li>
                <Link to="/contact">Contact Us</Link>
              </li>
              {supportInfo?.supportEmail && <li>{supportInfo.supportEmail}</li>}
              {supportInfo?.supportPhone && <li>{supportInfo.supportPhone}</li>}
              {supportInfo?.supportAvailability && <li>{supportInfo.supportAvailability}</li>}
            </ul>
          </div>
          <div>
            <h4>Legal</h4>
            <ul>
              <li>
                <Link to="/privacy">Privacy Policy</Link>
              </li>
              <li>
                <Link to="/terms">Terms of Service</Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="hr-footer-bottom">
          <span>HookRelay — MIT Licensed Open-Architecture Webhook SaaS</span>
          <span>Receive · Inspect · Deliver · Replay</span>
        </div>
      </footer>
    </div>
  );
};
