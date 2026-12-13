import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useSeo } from '../hooks/useSeo';
import type { SiteSettingsMap } from '../types';

export const ContactPage: React.FC = () => {
  const [contactInfo, setContactInfo] = useState<SiteSettingsMap['contact']>({});
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useSeo({
    title: 'Contact Jatin Kapoor | Consulting Inquiries',
    description: 'Reach out to Jatin Kapoor for consulting questions, advisory inquiries, or scheduling support.',
    canonicalPath: '/contact',
  });

  useEffect(() => {
    api.getSiteSettings().then((s) => {
      if (s.contact) setContactInfo(s.contact);
    }).catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (form.full_name.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!form.email.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (form.subject.trim().length < 3 || form.message.trim().length < 10) {
      setErrorMsg('Please provide a subject and a message of at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.submitContact(form);
      setSuccessMsg(res.message);
      setForm({ full_name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err: any) {
      setErrorMsg(err.message || 'Unable to send your message right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <section className="section section-navy">
        <div className="container" style={{ maxWidth: 780 }}>
          <span className="eyebrow">Contact</span>
          <h1 style={{ fontSize: 'clamp(2.2rem, 3.8vw, 3.2rem)', marginBottom: 12 }}>Get in Touch</h1>
          <p style={{ fontSize: '1.08rem', margin: 0 }}>
            Have a question before booking a consultation? Send a message and we will respond promptly.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container grid grid-2" style={{ alignItems: 'start' }}>
          <div className="card">
            <h2 style={{ marginBottom: 20 }}>Send a Message</h2>
            {successMsg && <div className="alert alert-success">{successMsg}</div>}
            {errorMsg && <div className="alert alert-error">{errorMsg}</div>}

            <form onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label className="form-label" htmlFor="contact-name">Full Name *</label>
                <input
                  id="contact-name"
                  className="form-control"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="contact-email">Email Address *</label>
                <input
                  id="contact-email"
                  type="email"
                  className="form-control"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="contact-phone">Phone Number</label>
                <input
                  id="contact-phone"
                  className="form-control"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="contact-subject">Subject *</label>
                <input
                  id="contact-subject"
                  className="form-control"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="contact-message">Message *</label>
                <textarea
                  id="contact-message"
                  rows={5}
                  className="form-control"
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  required
                />
              </div>

              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Sending...' : 'Send Message →'}
              </button>
            </form>
          </div>

          <div className="card">
            <h3 style={{ marginBottom: 14 }}>Contact Details</h3>
            <p style={{ fontSize: '0.86rem', color: 'var(--muted)', marginBottom: 18 }}>
              Configurable from Website Content Management in the Admin Dashboard.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <img src="/icons/mail.svg" alt="" className="icon-inline" />
                <a href={`mailto:${contactInfo?.email || 'consult@jatinkapoor.solutions'}`} style={{ color: 'inherit' }}>
                  {contactInfo?.email || 'consult@jatinkapoor.solutions'}
                </a>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <img src="/icons/phone.svg" alt="" className="icon-inline" />
                <span>{contactInfo?.phone || '+1 (416) 555-0100'}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <img src="/icons/location.svg" alt="" className="icon-inline" />
                <span>{contactInfo?.location || 'Edmonton, Alberta, Canada (Online Worldwide)'}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <img src="/icons/clock.svg" alt="" className="icon-inline" />
                <span>{contactInfo?.office_hours || 'Monday – Friday, 9:00 AM – 5:00 PM EST/EDT'}</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
