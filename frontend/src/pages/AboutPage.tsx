import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useSeo } from '../hooks/useSeo';
import type { SiteSettingsMap } from '../types';

export const AboutPage: React.FC = () => {
  const [about, setAbout] = useState<SiteSettingsMap['about']>({});
  const [loading, setLoading] = useState(true);

  useSeo({
    title: 'About Jatin Kapoor | Multi-Domain Consultant',
    description:
      'Learn about Jatin Kapoor’s consulting approach, mission, vision, and values across business, strategy, career, and technology.',
    canonicalPath: '/about',
  });

  useEffect(() => {
    api
      .getSiteSettings()
      .then((s) => {
        if (s.about) setAbout(s.about);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const values = about?.values || [
    'Clarity over complexity',
    'Practical execution',
    'Confidentiality & integrity',
    'Client-centered focus',
  ];

  const achievements = about?.achievements || [
    'Placeholder achievement 1 — Edit in Admin Dashboard',
    'Placeholder achievement 2 — Edit in Admin Dashboard',
    'Placeholder achievement 3 — Edit in Admin Dashboard',
  ];

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-animate-1">
            <span className="eyebrow">About Jatin Kapoor</span>
            <h1>Thoughtful, Multi-Domain Consulting Built Around Your Goals</h1>
            <p className="hero-lead" style={{ marginBottom: 0 }}>
              {about?.intro ||
                'Jatin Kapoor provides structured, practical consulting across business, strategy, career, technology, and personal growth.'}
            </p>
          </div>
          <div className="profile-placeholder-card hero-animate-2" data-parallax="0.12" style={{ padding: 14 }}>
            <div className="profile-portrait-wrap" style={{ marginBottom: 0 }}>
              <img
                src="/images/jatin-kapoor.jpg"
                alt="Jatin Kapoor"
                className="profile-portrait-img"
                decoding="async"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container grid grid-2">
          <div className="card">
            <span className="badge badge-gold" style={{ marginBottom: 10 }}>Editable Background</span>
            <h2>Professional Background</h2>
            {loading ? (
              <div className="skeleton" style={{ height: 64, width: '100%' }} />
            ) : (
              <p style={{ color: 'var(--slate-600)', margin: 0 }}>
                {about?.background ||
                  'Placeholder: Add verified professional background, domain experience, and career milestones through the Admin Dashboard.'}
              </p>
            )}
          </div>

          <div className="card">
            <div className="icon-img-box">
              <img src="/icons/strategy.svg" alt="" className="icon-img" />
            </div>
            <h2>Consulting Approach</h2>
            <p style={{ color: 'var(--slate-600)', margin: 0 }}>
              {about?.approach ||
                'Every engagement begins with listening carefully to your context, identifying core constraints, and designing a practical path forward.'}
            </p>
          </div>
        </div>
      </section>

      <section className="section section-soft">
        <div className="container grid grid-2">
          <div className="card">
            <div className="icon-img-box">
              <img src="/icons/target.svg" alt="" className="icon-img" />
            </div>
            <h3>Mission</h3>
            <p style={{ color: 'var(--slate-600)', margin: 0 }}>
              {about?.mission ||
                'To deliver clear, actionable, and honest guidance that helps clients move from uncertainty to confident execution.'}
            </p>
          </div>
          <div className="card">
            <div className="icon-img-box">
              <img src="/icons/growth.svg" alt="" className="icon-img" />
            </div>
            <h3>Vision</h3>
            <p style={{ color: 'var(--slate-600)', margin: 0 }}>
              {about?.vision ||
                'To be a trusted multi-domain advisory partner for ambitious individuals and growing organizations.'}
            </p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container grid grid-2">
          <div>
            <span className="eyebrow">Work Philosophy</span>
            <h2>Values That Guide Every Session</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 20 }}>
              {values.map((v) => (
                <div className="card" key={v} style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
                  <img src="/icons/check.svg" alt="" className="icon-inline" />
                  <strong>{v}</strong>
                </div>
              ))}
            </div>
          </div>

          <div>
            <span className="eyebrow">Editable Highlights</span>
            <h2>Professional Achievements</h2>
            <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
              Keep these editable placeholders updated via Website Content Management in the Admin Dashboard.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 16 }}>
              {achievements.map((a, idx) => (
                <div className="card" key={idx} style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
                  <img src="/icons/shield.svg" alt="" className="icon-inline" />
                  <span>{a}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section section-soft">
        <div className="container" style={{ textAlign: 'center' }}>
          <h2>Have a Specific Challenge in Mind?</h2>
          <p style={{ color: 'var(--slate-600)', marginBottom: 24 }}>Schedule a one-on-one session tailored to your situation.</p>
          <Link to="/book" className="btn btn-primary">Book a Consultation &rarr;</Link>
        </div>
      </section>
    </>
  );
};
