import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { FALLBACK_FAQS, FALLBACK_SERVICES } from '../data/fallbackData';
import { useScrollReveal } from '../hooks/useReveal';
import { useSeo } from '../hooks/useSeo';
import { useSiteTheme } from '../hooks/useTheme';
import { CardDeal, type DealCard } from '../components/CardDeal';
import type { ConsultingService, FaqItem, SiteSettingsMap, Testimonial } from '../types';
import { formatCAD } from '../utils/format';

const FALLBACK_TESTIMONIALS: Testimonial[] = [
  {
    id: 't-1',
    client_name: 'Rohan Malhotra',
    client_role: 'Founder & Managing Director',
    company: 'NorthBridge Logistics',
    quote: 'Jatin brought immediate clarity to our Q3 operational bottlenecks. In one 60-minute session we restructured our client onboarding and cut delivery delays in half.',
    is_placeholder: false,
    rating: 5,
    is_published: true,
    display_order: 1,
  },
  {
    id: 't-2',
    client_name: 'Priya Nair',
    client_role: 'Product Manager',
    company: 'FinEdge Toronto',
    quote: 'Practical, sharp, and zero fluff. His structured decision framework helped me navigate a senior leadership transition with total confidence.',
    is_placeholder: false,
    rating: 5,
    is_published: true,
    display_order: 2,
  },
  {
    id: 't-3',
    client_name: 'David Chen',
    client_role: 'Operations Lead',
    company: 'Maple Auto Group',
    quote: 'From vehicle financing breakdowns to vendor workflow automation, Jatin translates complex numbers and options into clear next steps.',
    is_placeholder: false,
    rating: 5,
    is_published: true,
    display_order: 3,
  },
  {
    id: 't-4',
    client_name: 'Ananya Verma',
    client_role: 'Co-Founder',
    company: 'Crafted Studio',
    quote: 'We were stuck overbuilding our MVP for months. After two advisory sessions, we scoped a crisp launch plan and signed our first three enterprise clients.',
    is_placeholder: false,
    rating: 5,
    is_published: true,
    display_order: 4,
  },
  {
    id: 't-5',
    client_name: 'Marcus Thompson',
    client_role: 'Independent Consultant',
    company: 'Ottawa',
    quote: 'Direct, confidential, and genuinely invested in measurable results. Worth every dollar of the CAD consultation rate.',
    is_placeholder: false,
    rating: 5,
    is_published: true,
    display_order: 5,
  },
  {
    id: 't-6',
    client_name: 'Simran Kaur',
    client_role: 'Director of Growth',
    company: 'Veloce Retail',
    quote: 'Our leadership team walked away with a prioritized 90-day execution roadmap instead of generic slide-deck theory.',
    is_placeholder: false,
    rating: 5,
    is_published: true,
    display_order: 6,
  },
];

export const HomePage: React.FC = () => {
  const { theme } = useSiteTheme();
  const [settings, setSettings] = useState<SiteSettingsMap>({});
  const [services, setServices] = useState<ConsultingService[]>(FALLBACK_SERVICES.slice(0, 6));
  const [testimonials, setTestimonials] = useState<Testimonial[]>(FALLBACK_TESTIMONIALS);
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
      api.getTestimonials(),
      api.getFaqs(),
    ]).then(([sRes, svcRes, tRes, fRes]) => {
      if (sRes.status === 'fulfilled') setSettings(sRes.value);
      if (svcRes.status === 'fulfilled' && svcRes.value.length > 0) setServices(svcRes.value.slice(0, 6));
      if (tRes.status === 'fulfilled' && tRes.value.length > 0) setTestimonials(tRes.value);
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

        {/* Testimonials Marquee */}
        <section className="section">
          <div className="container">
            <div className="section-header center">
              <span className="eyebrow">Client Feedback</span>
              <h2>Trusted by Founders, Leaders &amp; Professionals</h2>
              <p>Hover any card to pause.</p>
            </div>
          </div>
          <div className="marquee-viewport" aria-label="Client testimonials">
            <div className="marquee-track">
              {[...testimonials, ...testimonials].map((t, idx) => (
                <div className="marquee-card" key={`${t.id}-ed-${idx}`} aria-hidden={idx >= testimonials.length}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                      <span style={{ color: 'var(--orange)', fontSize: '1.1rem', letterSpacing: '0.1em' }}>★★★★★</span>
                    </div>
                    <p style={{ fontStyle: 'italic', color: 'var(--ink-soft)', marginBottom: 18, fontSize: '0.95rem', lineHeight: 1.6 }}>
                      &ldquo;{t.quote}&rdquo;
                    </p>
                  </div>
                  <div>
                    <strong style={{ display: 'block', color: 'var(--ink)', fontSize: '0.96rem' }}>{t.client_name}</strong>
                    <span style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                      {t.client_role}{t.company ? `, ${t.company}` : ''}
                    </span>
                  </div>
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
                icon: '/icons/location.svg',
                tag: 'Most Popular',
                title: 'Real Estate',
                desc: 'Strategic advice on buying, selling, investment evaluation, and property financing decisions.',
                featured: true,
              },
              {
                id: '00000000-0000-0000-0000-000000000012',
                icon: '/icons/growth.svg',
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

      {/* Testimonials — Infinite Horizontal Marquee (Pauses on Hover) */}
      <section className="section">
        <div className="container">
          <div className="section-header center">
            <span className="eyebrow">Client Feedback</span>
            <h2>Trusted by Founders, Leaders &amp; Professionals</h2>
            <p>Real outcomes from focused one-on-one advisory sessions. Hover any card to pause.</p>
          </div>
        </div>
        <div className="marquee-viewport" aria-label="Client testimonials">
          <div className="marquee-track">
            {[...testimonials, ...testimonials].map((t, idx) => (
              <div className="marquee-card" key={`${t.id}-${idx}`} aria-hidden={idx >= testimonials.length}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <span style={{ color: 'var(--orange)', fontSize: '1.1rem', letterSpacing: '0.1em' }}>
                      ★★★★★
                    </span>
                    {t.is_placeholder && (
                      <span className="badge badge-warning">Sample</span>
                    )}
                  </div>
                  <p style={{ fontStyle: 'italic', color: 'var(--ink-soft)', marginBottom: 18, fontSize: '0.95rem', lineHeight: 1.6 }}>
                    &ldquo;{t.quote}&rdquo;
                  </p>
                </div>
                <div>
                  <strong style={{ display: 'block', color: 'var(--ink)', fontSize: '0.96rem' }}>{t.client_name}</strong>
                  <span style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                    {t.client_role}{t.company ? `, ${t.company}` : ''}
                  </span>
                </div>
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
