import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { FALLBACK_FAQS, FALLBACK_SERVICES } from '../data/fallbackData';
import { useScrollReveal } from '../hooks/useReveal';
import { useSeo } from '../hooks/useSeo';
import { useSiteTheme } from '../hooks/useTheme';
import { CardDeal, type DealCard } from '../components/CardDeal';
import type { ConsultingService, FaqItem, SiteSettingsMap } from '../types';
import { formatCAD } from '../utils/format';

export const HomePage: React.FC = () => {
  const { theme } = useSiteTheme();
  const [settings, setSettings] = useState<SiteSettingsMap>({});
  const [services, setServices] = useState<ConsultingService[]>(FALLBACK_SERVICES.slice(0, 6));
  const [faqs, setFaqs] = useState<FaqItem[]>(FALLBACK_FAQS);
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  const [hydrating, setHydrating] = useState(true);

  useScrollReveal();
  useSeo({
    title: 'Jatin Kapoor | Clarity. Strategy. Growth.',
    description:
      'Multi-domain consulting for individuals, professionals, entrepreneurs, and businesses. Book online consultations with Jatin Kapoor in CAD.',
    canonicalPath: '/',
  });

  useEffect(() => {
    Promise.allSettled([
      api.getSiteSettings(),
      api.getServices(),
      api.getFaqs(),
    ]).then(([sRes, svcRes, fRes]) => {
      if (sRes.status === 'fulfilled') setSettings(sRes.value);
      if (svcRes.status === 'fulfilled' && svcRes.value.length > 0) setServices(svcRes.value.slice(0, 6));
      if (fRes.status === 'fulfilled' && fRes.value.length > 0) setFaqs(fRes.value);
      setHydrating(false);
    });
  }, []);

  const hp = settings.homepage;
  const subheadline =
    hp?.subheadline ||
    'Multi-domain consulting for individuals, professionals, entrepreneurs, and businesses seeking structured guidance and measurable progress.';

  const specialties = [
    { icon: '/icons/business.svg', tag: '01 · Specialty', title: 'Business & Strategy', desc: 'Operational structure, market positioning, and clear strategic roadmaps.' },
    { icon: '/icons/strategy.svg', tag: '02 · Specialty', title: 'Career & Personal Growth', desc: 'Career transitions, leadership communication, and intentional goal architecture.' },
    { icon: '/icons/tech.svg', tag: '03 · Specialty', title: 'Technology & Digital', desc: 'Architecture guidance, workflow modernization, and pragmatic tool selection.' },
    { icon: '/icons/startup.svg', tag: '04 · Specialty', title: 'Startups & Projects', desc: 'Idea validation, MVP scoping, milestone planning, and delivery execution.' },
  ];

  const specialtyCards: DealCard[] = specialties.map((item, idx) => ({
    label: `${item.title}: ${item.desc}`,
    content: (
      <div className="deal-card-face">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div className="icon-img-box" style={{ marginBottom: 0 }}>
            <img src={item.icon} alt="" className="icon-img" />
          </div>
          <span className="deal-card-kicker">0{idx + 1} · Specialty</span>
        </div>
        <div>
          <h3 className="deal-card-title">{item.title}</h3>
          <p className="deal-card-desc">{item.desc}</p>
        </div>
      </div>
    ),
  }));

  const whyChoose = [
    { icon: '/icons/target.svg', title: 'Tailored, Not Templated', desc: 'Every session is built around your exact situation, constraints, and desired outcomes.' },
    { icon: '/icons/shield.svg', title: 'Confidential & Objective', desc: 'Honest, independent perspective focused solely on helping you make sound decisions.' },
    { icon: '/icons/career.svg', title: 'Action-Oriented Clarity', desc: 'Leave every consultation with prioritized next steps rather than vague theory.' },
  ];

  // Scroll-trigger reveals + GPU parallax scrolling for Cobalt Blue theme
  useEffect(() => {
    if (theme !== 'cobalt') return;

    const revealEls = Array.from(document.querySelectorAll<HTMLElement>('[data-cb-reveal]'));
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let io: IntersectionObserver | null = null;

    if (reduced || !('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('cb-visible'));
    } else {
      io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('cb-visible');
              io?.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -30px 0px' },
      );
      revealEls.forEach((el) => io?.observe(el));
    }

    let raf = 0;
    const onScroll = () => {
      if (raf || reduced) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const y = Math.min(900, window.scrollY || 0);
        document.documentElement.style.setProperty('--cb-scroll', y.toFixed(1));
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      io?.disconnect();
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      document.documentElement.style.removeProperty('--cb-scroll');
    };
  }, [theme]);

  if (theme === 'cobalt') {
    return (
      <>
        {/* Ref 1: Atmospheric Ice-to-Royal-Blue Hero + Connected Node Hub */}
        <section className="cb-hero">
          <div className="cb-hero-parallax-orb" aria-hidden="true" />
          <div className="container">
            <div className="cb-hero-head">
              <h1 className="cb-hero-title">
                Strategic Consulting for{' '}
                <span>Decisions That Scale</span>
              </h1>
              <p className="cb-hero-sub">
                {subheadline} Based in Edmonton, Canada &mdash; 1-on-1 advisory across General Consultancy, Real
                Estate, and Cars.
              </p>
              <Link to="/book" className="cb-hero-cta">
                Book a Consultation &rarr;
              </Link>
            </div>

            <div className="cb-hub-stage">
              <div className="cb-hub-card" data-cb-reveal>
                <span className="cb-hub-badge">01 · General</span>
                <h3 style={{ fontSize: '1.12rem', color: '#0b1120', marginBottom: 6 }}>General Consultancy</h3>
                <p style={{ fontSize: '0.86rem', color: '#475569', margin: '0 0 14px' }}>
                  Business strategy, career direction, and structured execution roadmaps.
                </p>
                <Link to="/book?service=00000000-0000-0000-0000-000000000010" style={{ fontSize: '0.84rem', fontWeight: 700, color: '#1d4ed8' }}>
                  Book Session &rarr;
                </Link>
              </div>

              <div className="cb-hub-card cb-hub-portrait" data-cb-reveal>
                <img src="/images/jatin-kapoor.jpg" alt="Jatin Kapoor — Multi-Domain Consultant" />
                <strong style={{ fontSize: '1rem', color: '#0b1120' }}>Jatin Kapoor</strong>
                <span style={{ fontSize: '0.78rem', color: '#1d4ed8', fontWeight: 600 }}>
                  Edmonton, Canada · CAD ($)
                </span>
              </div>

              <div className="cb-hub-card" data-cb-reveal>
                <span className="cb-hub-badge">02 &amp; 03 · Assets</span>
                <h3 style={{ fontSize: '1.12rem', color: '#0b1120', marginBottom: 6 }}>Real Estate &amp; Cars</h3>
                <p style={{ fontSize: '0.86rem', color: '#475569', margin: '0 0 14px' }}>
                  Property investment evaluation, vehicle financing breakdowns, and trade-in clarity.
                </p>
                <Link to="/emi-calculator" style={{ fontSize: '0.84rem', fontWeight: 700, color: '#1d4ed8' }}>
                  Payment Calculator &rarr;
                </Link>
              </div>
            </div>

            <div className="cb-trust-row">
              <div>Trusted by founders, homebuyers, and professionals across Canada</div>
              <div className="cb-trust-logos">
                <span>General Consultancy</span>
                <span>Real Estate</span>
                <span>Cars Advisory</span>
                <span>Payment Calculator</span>
                <span>Stripe Verified</span>
              </div>
            </div>
          </div>
        </section>

        {/* Ref 2: Sweeping Cobalt Wave + 4-Col Core Capabilities */}
        <section className="cb-wave-band">
          <div className="cb-wave-glow" aria-hidden="true" />
          <div className="container">
            <div style={{ maxWidth: 620 }} data-cb-reveal>
              <span style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#60a5fa' }}>
                Core Capabilities
              </span>
              <h2 style={{ fontSize: 'clamp(1.9rem, 3.8vw, 2.9rem)', color: '#ffffff', margin: '10px 0 0' }}>
                Advisory Intelligence &amp; Structured Execution
              </h2>
            </div>

            <div className="cb-cap-grid">
              {specialties.map((item, idx) => (
                <div className={`cb-cap-card ${idx === 1 ? 'featured' : ''}`} key={item.title} data-cb-reveal>
                  <div className="cb-cap-num">0{idx + 1}</div>
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Ref 3: High-Contrast White Services Bento Slide + Electric Blue Vision Banner */}
        <section className="cb-slide-wrap">
          <div className="container">
            <div className="cb-white-slide" data-cb-reveal>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#2563eb' }}>
                    Consultancy Focus
                  </span>
                  <h2 style={{ fontSize: 'clamp(1.7rem, 3.2vw, 2.4rem)', color: '#0b1120', margin: '4px 0 0' }}>
                    Our Core Services
                  </h2>
                </div>
                <Link to="/services" className="btn btn-primary btn-sm">
                  View All Services &rarr;
                </Link>
              </div>

              <div className="cb-bento-tiles">
                <Link to="/book?service=00000000-0000-0000-0000-000000000010" className="cb-tile cb-tile-dark">
                  <span style={{ fontSize: '0.75rem', opacity: 0.7 }}>01 · ADVISORY</span>
                  <div>
                    <h3 style={{ color: '#fff', fontSize: '1.2rem', margin: '0 0 6px' }}>General Consultancy</h3>
                    <p style={{ margin: 0, fontSize: '0.84rem', color: '#cbd5e1' }}>
                      Business, career, and strategic decision clarity in 1-on-1 sessions.
                    </p>
                  </div>
                </Link>

                <Link to="/book?service=00000000-0000-0000-0000-000000000011" className="cb-tile cb-tile-blue">
                  <span style={{ fontSize: '0.75rem', opacity: 0.85 }}>02 · MOST POPULAR</span>
                  <div>
                    <h3 style={{ color: '#fff', fontSize: '1.2rem', margin: '0 0 6px' }}>Real Estate</h3>
                    <p style={{ margin: 0, fontSize: '0.84rem', color: '#e0ecff' }}>
                      Buying, selling, investment evaluation, and property financing strategy.
                    </p>
                  </div>
                </Link>

                <Link to="/book?service=00000000-0000-0000-0000-000000000012" className="cb-tile cb-tile-soft">
                  <span style={{ fontSize: '0.75rem', color: '#2563eb', fontWeight: 700 }}>03 · AUTOMOTIVE</span>
                  <div>
                    <h3 style={{ color: '#0f172a', fontSize: '1.2rem', margin: '0 0 6px' }}>Cars Consultancy</h3>
                    <p style={{ margin: 0, fontSize: '0.84rem', color: '#475569' }}>
                      Vehicle selection, trade-in strategy, dealership quote check, and loan math.
                    </p>
                  </div>
                </Link>
              </div>
            </div>

            <div className="cb-vision-banner" data-cb-reveal>
              <div>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', opacity: 0.85, marginBottom: 10 }}>
                  Our Vision
                </div>
                <h2 style={{ color: '#fff', fontSize: 'clamp(1.5rem, 3vw, 2.25rem)', margin: 0, lineHeight: 1.2 }}>
                  Financial &amp; strategic clarity comes from turning complex decisions into a clear, purpose-driven
                  plan.
                </h2>
              </div>
              <div style={{ textAlign: 'right' }}>
                <Link to="/emi-calculator" className="ed-btn-white">
                  Try Payment Calculator &rarr;
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Ref 4: Midnight Client Moments & Actionable Roadmap */}
        <section className="section">
          <div className="container">
            <div style={{ maxWidth: 640 }} data-cb-reveal>
              <span style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#60a5fa' }}>
                How We Work
              </span>
              <h2 style={{ fontSize: 'clamp(1.8rem, 3.4vw, 2.5rem)', margin: '8px 0 0' }}>
                Three Perspectives, One Clear Outcome
              </h2>
            </div>

            <div className="cb-persona-grid">
              <div className="cb-persona-dark" data-cb-reveal>
                <span style={{ fontSize: '0.74rem', color: '#60a5fa', fontWeight: 700, textTransform: 'uppercase' }}>
                  01 · Your Context
                </span>
                <h3 style={{ margin: '10px 0', color: '#fff' }}>Confidential &amp; Objective</h3>
                <p style={{ color: '#94a3b8', fontSize: '0.9rem', margin: 0 }}>
                  Share your exact scenario &mdash; whether structuring a business move, evaluating a property, or
                  comparing auto financing quotes.
                </p>
              </div>

              <div className="cb-persona-blue" data-cb-reveal>
                <span style={{ fontSize: '0.74rem', color: '#dbeafe', fontWeight: 700, textTransform: 'uppercase' }}>
                  02 · Session Flow
                </span>
                <h3 style={{ margin: '10px 0', color: '#fff' }}>4-Step Advisory</h3>
                <ol style={{ margin: 0, paddingLeft: 18, fontSize: '0.88rem', lineHeight: 1.7, color: '#eff6ff' }}>
                  <li>Choose General, Real Estate, or Cars</li>
                  <li>Pick your duration &amp; timezone slot</li>
                  <li>Complete secure CAD checkout</li>
                  <li>Leave with an actionable roadmap</li>
                </ol>
              </div>

              <div className="cb-persona-white" data-cb-reveal>
                <span style={{ fontSize: '0.74rem', color: '#2563eb', fontWeight: 700, textTransform: 'uppercase' }}>
                  03 · Next Step
                </span>
                <h3 style={{ margin: '10px 0', color: '#0f172a' }}>Ready When You Are</h3>
                <p style={{ color: '#475569', fontSize: '0.9rem', margin: '0 0 18px' }}>
                  Book online in your local timezone or reach out at consult@jatinkapoor.solutions.
                </p>
                <Link to="/book" className="btn btn-primary btn-sm">
                  Book Consultation &rarr;
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* FAQs */}
        {faqs.length > 0 && (
          <section className="section section-soft">
            <div className="container" style={{ maxWidth: 820 }}>
              <div className="section-header center">
                <span className="eyebrow">FAQ</span>
                <h2>Frequently Asked Questions</h2>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {faqs.map((faq) => {
                  const isOpen = openFaq === faq.id;
                  return (
                    <div className={`card faq-card ${isOpen ? 'open' : ''}`} key={faq.id}>
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : faq.id)}
                        aria-expanded={isOpen}
                        style={{
                          width: '100%',
                          background: 'none',
                          border: 'none',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          textAlign: 'left',
                          cursor: 'pointer',
                          padding: 0,
                          fontWeight: 600,
                          fontSize: '1.02rem',
                          color: 'var(--ink)',
                          gap: 12,
                        }}
                      >
                        <span>{faq.question}</span>
                        <span className="faq-plus" aria-hidden="true">+</span>
                      </button>
                      <div className={`faq-collapse ${isOpen ? 'open' : ''}`} aria-hidden={!isOpen}>
                        <div className="faq-collapse-inner">
                          <p>{faq.answer}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}
      </>
    );
  }

  if (theme === 'editorial') {
    return (
      <>
        {/* Editorial Hero + 2-Col Bento Split */}
        <section className="ed-hero">
          <div className="container">
            <div className="ed-hero-head">
              <div className="ed-eyebrow">
                <span className="ed-eyebrow-icon">&#10022;</span> WELCOME TO JATIN KAPOOR CONSULTING
              </div>
              <h1 className="ed-title">
                Your Next Best
                <br />
                Consulting <span className="ed-title-badge">&#8627;</span>{' '}
                <span className="ed-title-muted">Decision</span>
                <br />
                <span className="ed-title-muted">Starts Here</span>
              </h1>
              <p className="ed-sub">
                {subheadline} Based in Edmonton, Canada &mdash; advising across General Consultancy, Real Estate, and
                Cars.
              </p>
            </div>

            <div className="ed-split-grid">
              <div className="ed-dark-card">
                <div>
                  <div className="ed-dark-kicker">
                    <span>&#8627;</span> About the advisor
                  </div>
                  <h2 className="ed-dark-title">
                    Strategy first.
                    <em>Always.</em>
                  </h2>
                  <p className="ed-dark-copy">
                    Every consultation combines structured analysis with practical real-world execution across General
                    Consultancy, Real Estate, and Cars &mdash; with transparent CAD rates shown when you book.
                  </p>
                  <div className="ed-pill-row">
                    <Link to="/about" className="ed-btn-amber">
                      More About Me &#8627;
                    </Link>
                    <Link to="/services" className="ed-btn-white">
                      See Services &#8627;
                    </Link>
                  </div>
                </div>

                <div className="ed-mini-feature">
                  <div className="ed-mini-thumb">
                    <img src="/icons/growth.svg" alt="" className="icon-img" />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.94rem', fontWeight: 600, color: '#fff', marginBottom: 4 }}>
                      Auto Payment Calculator &amp; CAD Booking
                    </div>
                    <Link to="/emi-calculator" style={{ fontSize: '0.8rem', color: '#f0b938', fontWeight: 600 }}>
                      Open Calculator &#8627;
                    </Link>
                  </div>
                </div>
              </div>

              <div className="ed-portrait-card">
                <img src="/images/jatin-kapoor.jpg" alt="Jatin Kapoor — Consultant & Advisor" />
                <div className="ed-portrait-metrics">
                  <div className="ed-metric-box">
                    <div className="ed-metric-val">
                      3<span>+</span>
                    </div>
                    <div className="ed-metric-label">Core Pillars · General, Real Estate &amp; Cars</div>
                  </div>
                  <div className="ed-metric-box">
                    <div className="ed-metric-val">
                      CAD<span>$</span>
                    </div>
                    <div className="ed-metric-label">Edmonton, Canada · Online Worldwide</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="ed-trust-strip">
              <span>&#10022; General Consultancy</span>
              <span>&#10022; Real Estate</span>
              <span>&#10022; Cars Advisory</span>
              <span>&#10022; Payment Calculator</span>
              <span>&#10022; Stripe Verified</span>
            </div>
          </div>
        </section>

        {/* Philosophy Section */}
        <section className="section">
          <div className="container">
            <div className="section-header center">
              <div className="ed-eyebrow">
                <span className="ed-eyebrow-icon">&#10022;</span> MY PHILOSOPHY
              </div>
              <h2 className="ed-title" style={{ fontSize: 'clamp(1.9rem, 3.8vw, 2.8rem)', marginBottom: 10 }}>
                Advisor-Led
                <br />
                <span className="ed-title-muted">Built On Clarity</span>
              </h2>
              <p>Structured, confidential guidance backed by practical analysis tailored to your goals.</p>
            </div>

            <div className="ed-phil-grid">
              {whyChoose.map((item) => (
                <div className="ed-phil-card" key={item.title}>
                  <h3 style={{ fontSize: '1.1rem', margin: 0 }}>{item.title}</h3>
                  <div className="ed-phil-icon">
                    <img src={item.icon} alt="" className="icon-img" />
                  </div>
                  <p style={{ color: '#6b6b68', fontSize: '0.88rem', margin: 0 }}>{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Expertise / 3 Consultancy Pillars Dark Band */}
        <section className="section section-soft">
          <div className="container">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-end',
                gap: 20,
                flexWrap: 'wrap',
                marginBottom: 28,
              }}
            >
              <div>
                <div className="ed-eyebrow" style={{ marginBottom: 8 }}>
                  <span className="ed-eyebrow-icon">&#8627;</span> EXPERTISE
                </div>
                <h2 className="ed-title" style={{ fontSize: 'clamp(1.85rem, 3.6vw, 2.65rem)', margin: 0 }}>
                  Consultancy-Focused
                  <br />
                  <span className="ed-title-muted">Practical Solutions</span>
                </h2>
              </div>
              <p style={{ maxWidth: 360, margin: 0, color: '#6b6b68', fontSize: '0.92rem' }}>
                Select a consultancy area below. Session durations and CAD pricing are shown on the next page.
              </p>
            </div>

            <div className="ed-dark-band">
              {[
                {
                  id: '00000000-0000-0000-0000-000000000010',
                  num: '01 — Advisory',
                  title: 'General Consultancy',
                  desc: 'Structured one-on-one guidance across business, strategy, career decisions, and personal goals.',
                },
                {
                  id: '00000000-0000-0000-0000-000000000011',
                  num: '02 — Property',
                  title: 'Real Estate',
                  desc: 'Strategic advice on buying, selling, investment evaluation, and property financing decisions.',
                },
                {
                  id: '00000000-0000-0000-0000-000000000012',
                  num: '03 — Automotive',
                  title: 'Cars',
                  desc: 'Unbiased guidance on vehicle selection, trade-ins, dealership quotes, and payment structuring.',
                },
              ].map((col) => (
                <div className="ed-dark-col" key={col.id}>
                  <div>
                    <div className="ed-dark-col-num">{col.num}</div>
                    <h3>{col.title}</h3>
                    <p>{col.desc}</p>
                  </div>
                  <Link to={`/book?service=${col.id}`} className="ed-btn-amber" style={{ alignSelf: 'flex-start' }}>
                    Book Session &#8627;
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQs */}
        {faqs.length > 0 && (
          <section className="section section-soft">
            <div className="container" style={{ maxWidth: 820 }}>
              <div className="section-header center">
                <span className="eyebrow">FAQ</span>
                <h2>Frequently Asked Questions</h2>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {faqs.map((faq) => {
                  const isOpen = openFaq === faq.id;
                  return (
                    <div className={`card faq-card ${isOpen ? 'open' : ''}`} key={faq.id}>
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : faq.id)}
                        aria-expanded={isOpen}
                        style={{
                          width: '100%',
                          background: 'none',
                          border: 'none',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          textAlign: 'left',
                          cursor: 'pointer',
                          padding: 0,
                          fontWeight: 600,
                          fontSize: '1.02rem',
                          color: 'var(--ink)',
                          gap: 12,
                        }}
                      >
                        <span>{faq.question}</span>
                        <span className="faq-plus" aria-hidden="true">+</span>
                      </button>
                      <div className={`faq-collapse ${isOpen ? 'open' : ''}`} aria-hidden={!isOpen}>
                        <div className="faq-collapse-inner">
                          <p>{faq.answer}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}
      </>
    );
  }

  return (
    <>
      {/* Hero — portrait moves to top on mobile via CSS order: -1 */}
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-animate-1">
            <span className="eyebrow">Jatin Kapoor — Multi-Domain Consultant</span>
            <h1>
              Clarity. Strategy. Growth.{' '}
              <span className="hero-accent">Your Goals, My Expertise.</span>
            </h1>
            <p className="hero-lead">{subheadline}</p>
            <div className="hero-cta">
              <Link to="/book" className="btn btn-primary">
                {hp?.cta_primary || 'Book a Consultation'} &rarr;
              </Link>
              <Link to="/services" className="btn btn-outline">
                {hp?.cta_secondary || 'Explore Services'}
              </Link>
            </div>

            <div className="hero-meta-row">
              <span>10+ Consulting Domains</span>
              <span>CAD ($) Transparent Rates</span>
              <span>1-on-1 Tailored Advisory</span>
              <span>Timezone-Synced Booking</span>
            </div>
          </div>

          <div className="hero-portrait-stage hero-animate-2" data-parallax="0.14">
            <div className="profile-placeholder-card">
              <div className="profile-portrait-wrap">
                <img
                  src="/images/jatin-kapoor.jpg"
                  alt="Jatin Kapoor — Multi-Domain Consultant"
                  className="profile-portrait-img"
                  loading="eager"
                  decoding="async"
                />
              </div>
              <h3 style={{ marginBottom: 4, fontSize: '1.15rem' }}>Jatin Kapoor</h3>
              <p style={{ color: 'var(--orange-hover)', fontSize: '0.86rem', fontWeight: 600, margin: 0 }}>
                {hp?.profile_image_placeholder_text || 'Multi-Domain Consultant & Advisor'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Consulting Specialties — Smooth 3D CardDeal Showcase */}
      <CardDeal
        cards={specialtyCards}
        columns={2}
        aspect={0.54}
        length={1.55}
        tint="#F97316"
        tintInk="#FFFFFF"
        headroom={0.28}
        footroom={0.08}
      >
        <div className="container cd-header-overlay">
          <div className="section-header center" style={{ marginBottom: 0 }}>
            <span className="eyebrow">Consulting Specialties</span>
            <h2>Structured Guidance Across Key Domains</h2>
            <p>Focused one-on-one advisory tailored for individuals, leaders, and growing ventures.</p>
          </div>
        </div>
      </CardDeal>

      {/* Featured Consultancy Options (3 Cards — No Time/Price on Home) */}
      <section className="section section-soft">
        <div className="container">
          <div
            className="section-header"
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', maxWidth: '100%', flexWrap: 'wrap', gap: 16 }}
          >
            <div>
              <span className="eyebrow">Consultancy</span>
              <h2>Popular Consultation Options</h2>
              <p>Select a consultancy area below. Session durations and pricing are shown on the next page.</p>
            </div>
            <Link to="/services" className="btn btn-outline">
              View All Services &rarr;
            </Link>
          </div>

          <div className="grid grid-3 reveal-stagger">
            {[
              {
                id: '00000000-0000-0000-0000-000000000010',
                icon: '/icons/strategy.svg',
                tag: 'Advisory',
                title: 'General Consultancy',
                desc: 'Structured one-on-one guidance across business, strategy, career decisions, and personal goals.',
                featured: false,
              },
              {
                id: '00000000-0000-0000-0000-000000000011',
                icon: '/icons/real-estate.svg',
                tag: 'Most Popular',
                title: 'Real Estate',
                desc: 'Strategic advice on buying, selling, investment evaluation, and property financing decisions.',
                featured: true,
              },
              {
                id: '00000000-0000-0000-0000-000000000012',
                icon: '/icons/car.svg',
                tag: 'Auto Advisory',
                title: 'Cars',
                desc: 'Unbiased guidance on vehicle selection, trade-ins, dealership quotes, and payment structuring.',
                featured: false,
              },
            ].map((item) => (
              <div
                className={`card ${item.featured ? 'card-featured' : ''}`}
                key={item.id}
                style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                    <div className="icon-img-box" style={{ marginBottom: 0 }}>
                      <img src={item.icon} alt="" className="icon-img" />
                    </div>
                    <span className="badge badge-gold">{item.tag}</span>
                  </div>
                  <h3 style={{ fontSize: '1.28rem', marginBottom: 8 }}>{item.title}</h3>
                  <p style={{ color: 'var(--slate-600)', fontSize: '0.94rem', marginBottom: 22 }}>{item.desc}</p>
                </div>
                <Link to={`/book?service=${item.id}`} className="btn btn-primary btn-sm" style={{ width: '100%' }}>
                  Book This Session &rarr;
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Me */}
      <section className="section">
        <div className="container">
          <div className="section-header center">
            <span className="eyebrow">Why Choose Me</span>
            <h2>A Focused, Practical Consulting Experience</h2>
          </div>
          <div className="grid grid-3 reveal-stagger">
            {whyChoose.map((item) => (
              <div className="card" key={item.title}>
                <div className="icon-img-box">
                  <img src={item.icon} alt="" className="icon-img" />
                </div>
                <h3 style={{ fontSize: '1.12rem', marginBottom: 8 }}>{item.title}</h3>
                <p style={{ color: 'var(--slate-600)', margin: 0 }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How I Help */}
      <section className="section section-soft">
        <div className="container">
          <div className="section-header">
            <span className="eyebrow">How I Help</span>
            <h2>From Complex Challenges to Clear Execution</h2>
            <p>A simple three-step consultation process built around your priorities.</p>
          </div>
          <div className="grid grid-3 reveal-stagger">
            {[
              { step: '01', title: 'Share Your Context', text: 'Select your consulting category, choose an available time slot, and describe what you need help with.' },
              { step: '02', title: 'Focused Advisory Session', text: 'We unpack your core challenges, evaluate options, and identify high-leverage decisions together.' },
              { step: '03', title: 'Actionable Roadmap', text: 'Walk away with structured clarity, prioritized next steps, and practical momentum.' },
            ].map((s) => (
              <div className="card" key={s.step}>
                <span style={{ color: 'var(--orange)', fontWeight: 700, fontSize: '1.2rem' }}>{s.step}</span>
                <h3 style={{ marginTop: 10, marginBottom: 10 }}>{s.title}</h3>
                <p style={{ color: 'var(--slate-600)', margin: 0 }}>{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQs */}
      {faqs.length > 0 && (
        <section className="section section-soft">
          <div className="container" style={{ maxWidth: 820 }}>
            <div className="section-header center">
              <span className="eyebrow">FAQ</span>
              <h2>Frequently Asked Questions</h2>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {faqs.map((faq) => {
                const isOpen = openFaq === faq.id;
                return (
                  <div className={`card faq-card ${isOpen ? 'open' : ''}`} key={faq.id}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : faq.id)}
                      aria-expanded={isOpen}
                      style={{
                        width: '100%',
                        background: 'none',
                        border: 'none',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        textAlign: 'left',
                        cursor: 'pointer',
                        padding: 0,
                        fontWeight: 600,
                        fontSize: '1.02rem',
                        color: 'var(--ink)',
                        gap: 12,
                      }}
                    >
                      <span>{faq.question}</span>
                      <span className="faq-plus" aria-hidden="true">+</span>
                    </button>
                    <div className={`faq-collapse ${isOpen ? 'open' : ''}`} aria-hidden={!isOpen}>
                      <div className="faq-collapse-inner">
                        <p>{faq.answer}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Final CTA */}
      <section className="section">
        <div className="container">
          <div className="cta-spotlight reveal">
            <span className="eyebrow">Ready to Move Forward?</span>
            <h2 style={{ fontSize: 'clamp(2rem, 3.6vw, 2.85rem)', marginBottom: 14 }}>
              Book Your Personalized Consultation Today
            </h2>
            <p style={{ color: 'var(--slate-600)', maxWidth: 620, margin: '0 auto 28px' }}>
              Select a service, pick a convenient date and time in your timezone, and tell me what you need help with.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
              <Link to="/book" className="btn btn-primary">
                Book a Consultation &rarr;
              </Link>
              <Link to="/contact" className="btn btn-outline">
                Ask a Question
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
