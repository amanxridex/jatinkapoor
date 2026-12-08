import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { FALLBACK_SERVICES } from '../data/fallbackData';
import { useScrollReveal } from '../hooks/useReveal';
import { useSeo } from '../hooks/useSeo';
import type { ConsultingService } from '../types';
import { formatCAD } from '../utils/format';

export const ServicesPage: React.FC = () => {
  const [services, setServices] = useState<ConsultingService[]>(FALLBACK_SERVICES);
  const [loading, setLoading] = useState(false);

  useScrollReveal();
  useSeo({
    title: 'Consulting Services & CAD Rates | Jatin Kapoor',
    description:
      'Explore 10 consulting categories including Business, Strategy, Career, Startup, Technology, and Project Management in CAD.',
    canonicalPath: '/services',
  });

  useEffect(() => {
    setLoading(true);
    api
      .getServices()
      .then((list) => {
        if (list.length > 0) setServices(list);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <section className="section section-navy">
        <div className="container" style={{ maxWidth: 820 }}>
          <span className="eyebrow">Consulting Catalog</span>
          <h1 style={{ fontSize: 'clamp(2.2rem, 3.8vw, 3.2rem)', marginBottom: 14 }}>
            Services &amp; Consultation Rates (CAD)
          </h1>
          <p style={{ fontSize: '1.08rem', margin: 0 }}>
            Explore all 10 consulting categories. Rates are displayed in Canadian Dollars (CAD) and are configurable
            through the Admin Dashboard.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {loading && services.length === 0 ? (
            <div className="grid grid-2">
              {[1, 2, 3, 4].map((i) => (
                <div className="card" key={i}>
                  <div className="skeleton" style={{ height: 24, width: '55%', marginBottom: 14 }} />
                  <div className="skeleton" style={{ height: 70, width: '100%', marginBottom: 16 }} />
                  <div className="skeleton" style={{ height: 40, width: '40%' }} />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-2 reveal-stagger">
              {services.map((svc) => (
                <article
                  className="card"
                  key={svc.id}
                  style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 12 }}>
                      <span className="badge badge-gold" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <img src="/icons/clock.svg" alt="" className="icon-inline" />
                        {svc.duration_minutes} minutes
                      </span>
                      <span style={{ fontWeight: 700, fontSize: '1.18rem', color: 'var(--ink)' }}>
                        {formatCAD(svc.price_cents)} <small style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>CAD</small>
                      </span>
                    </div>

                    <h2 style={{ fontSize: '1.5rem', marginBottom: 10 }}>{svc.title}</h2>
                    <p style={{ color: 'var(--slate-600)', marginBottom: 16 }}>{svc.description}</p>

                    <div style={{ marginBottom: 14 }}>
                      <strong style={{ fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--ink)' }}>
                        Who this is for
                      </strong>
                      <p style={{ margin: '4px 0 0', fontSize: '0.92rem', color: 'var(--slate-600)' }}>{svc.target_audience}</p>
                    </div>

                    {svc.problems_solved?.length > 0 && (
                      <div style={{ marginBottom: 22 }}>
                        <strong style={{ fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--ink)' }}>
                          What it helps with
                        </strong>
                        <ul style={{ listStyle: 'none', padding: 0, margin: '8px 0 0', display: 'grid', gap: 6 }}>
                          {svc.problems_solved.map((p) => (
                            <li key={p} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.92rem', color: 'var(--ink-soft)' }}>
                              <img src="/icons/check.svg" alt="" className="icon-inline" />
                              <span>{p}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  <Link to={`/book?service=${svc.id}`} className="btn btn-primary">
                    Book This Service &rarr;
                  </Link>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
};
