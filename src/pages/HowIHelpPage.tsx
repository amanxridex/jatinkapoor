import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useScrollReveal } from '../hooks/useReveal';
import { useSeo } from '../hooks/useSeo';

const HELP_AREAS = [
  { icon: '/icons/career.svg', title: 'Business Growth', desc: 'Clarifying priorities, improving operational workflows, and identifying practical levers for sustainable growth.' },
  { icon: '/icons/strategy.svg', title: 'Career Decisions', desc: 'Navigating job transitions, evaluating new roles, and building a clear long-term career trajectory.' },
  { icon: '/icons/growth.svg', title: 'Strategic Planning', desc: 'Breaking down complex goals into realistic roadmaps, milestones, and trade-off decisions.' },
  { icon: '/icons/business.svg', title: 'Professional Challenges', desc: 'Handling stakeholder alignment, leadership communication, and day-to-day workplace complexity.' },
  { icon: '/icons/startup.svg', title: 'Startup Ideas', desc: 'Structuring early concepts, defining an MVP scope, and planning your initial go-to-market steps.' },
  { icon: '/icons/project.svg', title: 'Project Challenges', desc: 'Recovering stalled timelines, clarifying scope, and establishing reliable delivery milestones.' },
  { icon: '/icons/globe.svg', title: 'Personal & Professional Development', desc: 'Designing sustainable habits, decision frameworks, and personal-professional alignment.' },
  { icon: '/icons/tech.svg', title: 'Digital & Technology Challenges', desc: 'Evaluating software tools, modernizing manual processes, and aligning technology with business goals.' },
  { icon: '/icons/help.svg', title: 'General Guidance', desc: 'An open discovery session when you want an objective second opinion on any multi-domain question.' },
];

export const HowIHelpPage: React.FC = () => {
  useScrollReveal();
  useSeo({
    title: 'How I Can Help | Jatin Kapoor Consulting',
    description:
      'Get structured guidance on business growth, career decisions, strategic planning, startup ideas, and digital challenges.',
    canonicalPath: '/how-i-can-help',
  });

  return (
    <>
      <section className="section section-navy">
        <div className="container" style={{ maxWidth: 820 }}>
          <span className="eyebrow">How I Can Help</span>
          <h1 style={{ fontSize: 'clamp(2.2rem, 3.8vw, 3.2rem)', marginBottom: 14 }}>
            Practical Support for the Challenges You Are Facing
          </h1>
          <p style={{ fontSize: '1.08rem', marginBottom: 28 }}>
            Whether you are making a pivotal career move, launching a startup, or untangling a business or technology
            bottleneck, each consultation focuses on clarity and actionable next steps.
          </p>
          <Link to="/book" className="btn btn-primary">
            Tell Me What You Need Help With &rarr;
          </Link>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="grid grid-3 reveal-stagger">
            {HELP_AREAS.map((area) => (
              <div className="card" key={area.title}>
                <div className="icon-img-box">
                  <img src={area.icon} alt="" className="icon-img" />
                </div>
                <h2 style={{ fontSize: '1.25rem', marginBottom: 8 }}>{area.title}</h2>
                <p style={{ color: 'var(--slate-600)', margin: 0, fontSize: '0.94rem' }}>{area.desc}</p>
              </div>
            ))}
          </div>

          <div className="card" style={{ marginTop: 44, textAlign: 'center', background: 'var(--white)' }}>
            <h2>Not Sure Where to Start?</h2>
            <p style={{ color: 'var(--slate-600)', maxWidth: 620, margin: '0 auto 22px' }}>
              Start a booking and use the "What would you like help with?" form to share your current situation and
              expected outcome.
            </p>
            <Link to="/book" className="btn btn-primary">
              Tell Me What You Need Help With &rarr;
            </Link>
          </div>
        </div>
      </section>
    </>
  );
};
