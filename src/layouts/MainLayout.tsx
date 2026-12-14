import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigationType } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { useSiteTheme } from '../hooks/useTheme';

export const MainLayout: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const location = useLocation();
  const navType = useNavigationType();
  const { theme, toggleTheme } = useSiteTheme();

  useEffect(() => {
    setMobileOpen(false);
    setMoreOpen(false);
    if (navType !== 'POP') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [location.pathname, navType]);

  const navItems = [
    { to: '/', label: 'Home' },
    { to: '/about', label: 'About' },
    { to: '/services', label: 'Services' },
    { to: '/how-i-can-help', label: 'How I Can Help' },
    { to: '/emi-calculator', label: 'Payment Calculator' },
    { to: '/contact', label: 'Contact' },
  ];

  return (
    <div className="ed-shell" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="navbar">
        <div key={`bar-${location.pathname}`} className="page-route-bar" aria-hidden="true" />
        <div className="container navbar-inner">
          <Link to="/" aria-label="Jatin Kapoor Home">
            <BrandLogo />
          </Link>

          <nav className="nav-links" aria-label="Primary Navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="nav-actions">
            <Link to="/book" className="btn btn-primary btn-sm">
              Book Consultation
            </Link>
          </div>

          <button
            type="button"
            className="mobile-toggle"
            aria-label="Toggle Menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? '✕' : '☰'}
          </button>
        </div>

        <div className={`mobile-menu ${mobileOpen ? 'open' : ''}`}>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setMobileOpen(false)}
            >
              {item.label}
            </NavLink>
          ))}
          <Link to="/book" className="btn btn-primary" onClick={() => setMobileOpen(false)}>
            Book a Consultation
          </Link>
        </div>
      </header>

      <main style={{ flex: 1 }}>
        <div
          key={location.pathname}
          className={`page-transition ${navType === 'POP' ? 'page-enter-back' : 'page-enter-forward'}`}
        >
          <Outlet />
        </div>
      </main>

      <footer className="footer">
        <div className="container">
          <div className="footer-cta-bar">
            <div>
              <h3 style={{ margin: '0 0 4px', fontSize: '1.25rem' }}>Ready to move forward with clarity?</h3>
              <p style={{ margin: 0, fontSize: '0.94rem', color: 'var(--slate-600)' }}>
                Book a 1-on-1 consultation in your local timezone or estimate your auto loan.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link to="/emi-calculator" className="btn btn-outline btn-sm">
                Payment Calculator
              </Link>
              <Link to="/book" className="btn btn-primary btn-sm">
                Book a Consultation &rarr;
              </Link>
            </div>
          </div>

          <div className="footer-grid">
            <div>
              <BrandLogo />
              <p style={{ marginTop: 14, fontSize: '0.92rem', maxWidth: 320, lineHeight: 1.65 }}>
                Clarity. Strategy. Growth. Structured multi-domain consulting for individuals, professionals,
                entrepreneurs, and businesses.
              </p>
              <p style={{ margin: '12px 0 0', fontSize: '0.86rem', color: 'var(--ink-soft)', display: 'flex', alignItems: 'center' }}>
                <span className="footer-status-dot" />
                Edmonton, Canada &middot; Available Worldwide
              </p>
            </div>
            <div>
              <h4>Explore</h4>
              <ul className="footer-links">
                <li><Link to="/">Home</Link></li>
                <li><Link to="/about">About Jatin Kapoor</Link></li>
                <li><Link to="/services">Consulting Services</Link></li>
                <li><Link to="/how-i-can-help">How I Can Help</Link></li>
              </ul>
            </div>
            <div>
              <h4>Tools &amp; Booking</h4>
              <ul className="footer-links">
                <li><Link to="/book">Book a Consultation</Link></li>
                <li><Link to="/emi-calculator">Payment Calculator</Link></li>
                <li><Link to="/contact">Contact &amp; Inquiries</Link></li>
              </ul>
            </div>
            <div>
              <h4>Billing &amp; Security</h4>
              <p style={{ fontSize: '0.9rem', margin: '0 0 10px', lineHeight: 1.6 }}>
                All consultations are priced in Canadian Dollars (CAD) and processed securely via Stripe Checkout.
              </p>
              <p style={{ fontSize: '0.86rem', margin: 0, color: 'var(--orange-hover)', fontWeight: 600 }}>
                CAD ($) &middot; Timezone-Synced UTC Scheduling
              </p>
            </div>
          </div>

          <div className="footer-wordmark" aria-hidden="true">
            JATIN KAPOOR
          </div>

          <div className="footer-bottom">
            <span>&copy; {new Date().getFullYear()} Jatin Kapoor Consulting. All rights reserved.</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              <span>Edmonton, Canada &middot; CAD ($) &middot; Stripe Verified</span>
              <button
                type="button"
                className="theme-switcher-btn"
                onClick={toggleTheme}
                aria-label="Switch website theme"
              >
                <span className="theme-switcher-dot" aria-hidden="true" />
                {theme === 'editorial'
                  ? 'Theme: Editorial Amber'
                  : theme === 'cobalt'
                  ? 'Theme: Cobalt Blue'
                  : 'Theme: Sunset Light'}
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile More Drawer (opens above Bottom Nav) */}
      <div className={`mobile-more-sheet ${moreOpen ? 'open' : ''}`} aria-label="More Navigation">
        <NavLink to="/about" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          About Jatin Kapoor
        </NavLink>
        <NavLink to="/how-i-can-help" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          How I Can Help
        </NavLink>
        <NavLink to="/contact" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          Contact &amp; Inquiries
        </NavLink>
        <Link to="/book" className="btn btn-primary btn-sm" style={{ marginTop: 10, width: '100%' }}>
          Book a Consultation &rarr;
        </Link>
      </div>

      {/* Fixed Mobile Bottom Navigation Bar */}
      <nav className="mobile-bottom-nav" aria-label="Mobile Bottom Navigation">
        <NavLink to="/" end className={({ isActive }) => `mobile-bottom-item ${isActive ? 'active' : ''}`}>
          <img src="/icons/globe.svg" alt="" className="mobile-bottom-icon" />
          <span>Home</span>
        </NavLink>
        <NavLink to="/services" className={({ isActive }) => `mobile-bottom-item ${isActive ? 'active' : ''}`}>
          <img src="/icons/business.svg" alt="" className="mobile-bottom-icon" />
          <span>Services</span>
        </NavLink>
        <NavLink to="/emi-calculator" className={({ isActive }) => `mobile-bottom-item ${isActive ? 'active' : ''}`}>
          <img src="/icons/payment.svg" alt="" className="mobile-bottom-icon" />
          <span>Calculator</span>
        </NavLink>
        <NavLink to="/book" className={({ isActive }) => `mobile-bottom-item ${isActive ? 'active' : ''}`}>
          <img src="/icons/calendar.svg" alt="" className="mobile-bottom-icon" />
          <span>Book</span>
        </NavLink>
        <button
          type="button"
          className={`mobile-bottom-item ${moreOpen ? 'active' : ''}`}
          onClick={() => setMoreOpen((prev) => !prev)}
          aria-expanded={moreOpen}
        >
          <img src="/icons/help.svg" alt="" className="mobile-bottom-icon" />
          <span>{moreOpen ? 'Close' : 'More'}</span>
        </button>
      </nav>
    </div>
  );
};
