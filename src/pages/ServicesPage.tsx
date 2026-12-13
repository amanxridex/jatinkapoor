import React from 'react';
import { Link } from 'react-router-dom';
import { useScrollReveal } from '../hooks/useReveal';
import { useSeo } from '../hooks/useSeo';

const CONSULTANCY_OFFERINGS = [
  {
    id: '00000000-0000-0000-0000-000000000010',
    icon: '/icons/strategy.svg',
    tag: 'Advisory',
    title: 'General Consultancy',
    description:
      'Structured one-on-one guidance across business, strategy, career transitions, and personal decision-making.',
    target_audience:
      'Individuals, professionals, and founders seeking clear, practical direction and structured next steps.',
    problems_solved: [
      'Business & operational clarity',
      'Career & leadership decisions',
      'Multi-domain problem solving',
      'Prioritized action roadmap',
    ],
    featured: false,
  },
  {
    id: '00000000-0000-0000-0000-000000000011',
    icon: '/icons/location.svg',
    tag: 'Most Popular',
    title: 'Real Estate',
    description:
      'Dedicated advisory for property buying, selling, investment evaluation, and financing decisions in Canada.',
    target_audience:
      'Homebuyers, property investors, and owners navigating real estate transactions or portfolio decisions.',
    problems_solved: [
      'Property & market evaluation',
      'Financing & mortgage structuring',
      'Investment ROI analysis',
      'Offer & negotiation strategy',
    ],
    featured: true,
  },
  {
    id: '00000000-0000-0000-0000-000000000012',
    icon: '/icons/growth.svg',
    tag: 'Auto Advisory',
    title: 'Cars',
    description:
      'Unbiased guidance on vehicle selection, trade-in equity, dealership quotes, and payment structuring.',
    target_audience:
      'Car buyers and owners comparing financing, leasing, trade-ins, or total cost of ownership.',
    problems_solved: [
      'Vehicle selection & pricing',
      'Lease vs. finance breakdown',
      'Trade-in & loan balance review',
      'Dealership offer check',
    ],
    featured: false,
  },
];

export const ServicesPage: React.FC = () => {
  useScrollReveal();
  useSeo({
    title: 'Consultancy Services | Jatin Kapoor',
    description:
      'Explore Jatin Kapoor’s three core consultancy pillars: General Consultancy, Real Estate, and Cars. Choose your consultation on the next page.',
    canonicalPath: '/services',
  });

  return (
    <>
      <section className="section section-navy">
        <div className="container" style={{ maxWidth: 820 }}>
          <span className="eyebrow">Consulting Catalog</span>
          <h1 style={{ fontSize: 'clamp(2.2rem, 3.8vw, 3.2rem)', marginBottom: 14 }}>
            Consultancy Services
          </h1>
          <p style={{ fontSize: '1.08rem', margin: 0 }}>
            Choose from three focused consultancy areas — General Consultancy, Real Estate, and Cars. Session
            durations and CAD pricing options are shown on the booking page.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="grid grid-3 reveal-stagger">
            {CONSULTANCY_OFFERINGS.map((svc) => (
              <article
                className={`card ${svc.featured ? 'card-featured' : ''}`}
                key={svc.id}
                style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, gap: 12 }}>
                    <div className="icon-img-box" style={{ marginBottom: 0 }}>
                      <img src={svc.icon} alt="" className="icon-img" />
                    </div>
                    <span className="badge badge-gold">{svc.tag}</span>
                  </div>

                  <h2 style={{ fontSize: '1.42rem', marginBottom: 10 }}>{svc.title}</h2>
                  <p style={{ color: 'var(--slate-600)', marginBottom: 16, fontSize: '0.95rem' }}>{svc.description}</p>

                  <div style={{ marginBottom: 14 }}>
                    <strong style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--ink)' }}>
                      Who this is for
                    </strong>
                    <p style={{ margin: '4px 0 0', fontSize: '0.9rem', color: 'var(--slate-600)' }}>{svc.target_audience}</p>
                  </div>

                  <div style={{ marginBottom: 22 }}>
                    <strong style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--ink)' }}>
                      What it helps with
                    </strong>
                    <ul style={{ listStyle: 'none', padding: 0, margin: '8px 0 0', display: 'grid', gap: 6 }}>
                      {svc.problems_solved.map((p) => (
                        <li key={p} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.9rem', color: 'var(--ink-soft)' }}>
                          <img src="/icons/check.svg" alt="" className="icon-inline" />
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <Link to={`/book?service=${svc.id}`} className="btn btn-primary" style={{ width: '100%' }}>
                  Book This Session &rarr;
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
};
