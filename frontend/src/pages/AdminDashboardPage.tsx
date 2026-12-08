import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useSeo } from '../hooks/useSeo';
import { supabase } from '../services/supabase';
import type { BookingRecord, ConsultingService, FaqItem, Testimonial } from '../types';
import { formatCAD, formatUtcInTimezone } from '../utils/format';

type TabKey = 'overview' | 'bookings' | 'services' | 'calendar' | 'content' | 'messages' | 'payments';

export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [token, setToken] = useState<string>('');
  const [tab, setTab] = useState<TabKey>('overview');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Data states
  const [stats, setStats] = useState<any>({});
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState('');
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(null);

  // Services CRUD state
  const [services, setServices] = useState<ConsultingService[]>([]);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [svcForm, setSvcForm] = useState({
    title: '',
    category: 'Business Consulting',
    short_description: '',
    description: '',
    target_audience: 'Individuals, professionals, and organizations.',
    priceCad: '150',
    duration: '60',
  });

  // Calendar state
  const [availSettings, setAvailSettings] = useState<any>(null);
  const [unavailableDates, setUnavailableDates] = useState<any[]>([]);
  const [newHolidayDate, setNewHolidayDate] = useState('');
  const [newHolidayReason, setNewHolidayReason] = useState('');

  // Website Content state
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [newFaqQ, setNewFaqQ] = useState('');
  const [newFaqA, setNewFaqA] = useState('');
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [newTestName, setNewTestName] = useState('');
  const [newTestRole, setNewTestRole] = useState('');
  const [newTestQuote, setNewTestQuote] = useState('');
  const [hpSettings, setHpSettings] = useState({
    headline: '',
    subheadline: '',
    cta_primary: 'Book a Consultation',
    cta_secondary: 'Explore Services',
    profile_image_placeholder_text: 'Multi-Domain Consultant & Advisor',
  });
  const [aboutSettings, setAboutSettings] = useState({
    intro: '',
    background: '',
    mission: '',
    vision: '',
    approach: '',
  });
  const [contactSettings, setContactSettings] = useState({
    email: '',
    phone: '',
    location: '',
    office_hours: '',
  });

  const [messages, setMessages] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);

  useSeo({
    title: 'Admin Dashboard | Jatin Kapoor',
    description: 'Administrator portal.',
    noIndex: true,
  });

  useEffect(() => {
    const localToken = sessionStorage.getItem('jk_local_admin_token');
    if (localToken) {
      setToken(localToken);
      return;
    }
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!data.session) {
          navigate('/admin/login');
          return;
        }
        setToken(data.session.access_token);
      })
      .catch(() => navigate('/admin/login'));
  }, [navigate]);

  const loadAll = async (accessToken: string) => {
    setLoading(true);
    setError('');
    api.clearCache();
    try {
      const [dash, allBookings, allServices, avail, payList, faqList, testList, siteSettings, msgList] =
        await Promise.all([
          api.adminGetDashboard(accessToken),
          api.adminGetBookings(accessToken),
          api.adminGetServices(accessToken),
          api.adminGetAvailability(accessToken),
          api.adminGetPayments(accessToken),
          api.getFaqs(),
          api.getTestimonials(),
          api.getSiteSettings(),
          api.adminGetContactMessages(accessToken),
        ]);
      setStats(dash.stats);
      setBookings(allBookings);
      setServices(allServices);
      setAvailSettings(avail.settings);
      setUnavailableDates(avail.unavailable_dates || []);
      setPayments(payList);
      setFaqs(faqList);
      setTestimonials(testList);
      setMessages(msgList || []);

      if (siteSettings.homepage) {
        setHpSettings((prev) => ({ ...prev, ...siteSettings.homepage }));
      }
      if (siteSettings.about) {
        setAboutSettings((prev) => ({ ...prev, ...siteSettings.about }));
      }
      if (siteSettings.contact) {
        setContactSettings((prev) => ({ ...prev, ...siteSettings.contact }));
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load admin dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) loadAll(token);
  }, [token]);

  const handleLogout = async () => {
    sessionStorage.removeItem('jk_local_admin_token');
    await supabase.auth.signOut().catch(() => {});
    navigate('/admin/login');
  };

  const resetSvcForm = () => {
    setEditingServiceId(null);
    setSvcForm({
      title: '',
      category: 'Business Consulting',
      short_description: '',
      description: '',
      target_audience: 'Individuals, professionals, and organizations.',
      priceCad: '150',
      duration: '60',
    });
  };

  const startEditService = (svc: ConsultingService) => {
    setEditingServiceId(svc.id);
    setSvcForm({
      title: svc.title,
      category: svc.category,
      short_description: svc.short_description,
      description: svc.description,
      target_audience: svc.target_audience,
      priceCad: String((svc.price_cents / 100).toFixed(0)),
      duration: String(svc.duration_minutes),
    });
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const priceCents = Math.round(Number(svcForm.priceCad) * 100);
      const durationMin = Number(svcForm.duration);

      if (editingServiceId) {
        await api.adminUpdateService(token, editingServiceId, {
          title: svcForm.title,
          category: svcForm.category,
          short_description: svcForm.short_description || `${svcForm.title} consultation.`,
          description: svcForm.description || `Dedicated ${svcForm.title} session.`,
          target_audience: svcForm.target_audience,
          price_cents: priceCents,
          duration_minutes: durationMin,
        });
        setNotice(`Updated "${svcForm.title}".`);
      } else {
        const slug = `${svcForm.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${Date.now().toString().slice(-4)}`;
        await api.adminCreateService(token, {
          slug,
          category: svcForm.category,
          title: svcForm.title,
          short_description: svcForm.short_description || `${svcForm.title} consultation with Jatin Kapoor.`,
          description: svcForm.description || `Dedicated ${svcForm.title} session tailored to your goals.`,
          target_audience: svcForm.target_audience,
          problems_solved: ['Strategic clarity', 'Actionable planning'],
          duration_minutes: durationMin,
          allowed_durations: [30, 60, 90],
          price_cents: priceCents,
          is_active: true,
          display_order: services.length + 1,
        });
        setNotice(`Created "${svcForm.title}".`);
      }
      resetSvcForm();
      loadAll(token);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDeleteService = async (svc: ConsultingService) => {
    if (!window.confirm(`Delete consultation option "${svc.title}"?`)) return;
    try {
      await api.adminDeleteService(token, svc.id);
      setNotice(`Deleted "${svc.title}".`);
      if (editingServiceId === svc.id) resetSvcForm();
      loadAll(token);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleToggleService = async (svc: ConsultingService) => {
    try {
      await api.adminUpdateService(token, svc.id, { is_active: !svc.is_active });
      setNotice(`${svc.title} ${svc.is_active ? 'disabled' : 'enabled'}.`);
      loadAll(token);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleBookingStatusChange = async (bookingId: string, status: string) => {
    try {
      await api.adminUpdateBooking(token, bookingId, { status });
      setNotice(`Booking updated to ${status}`);
      loadAll(token);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleSaveAvailability = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!availSettings) return;
    try {
      await api.adminUpdateAvailability(token, availSettings);
      setNotice('Calendar availability settings saved.');
      loadAll(token);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleAddHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHolidayDate) return;
    try {
      await api.adminAddUnavailableDate(token, {
        unavailable_date: newHolidayDate,
        reason: newHolidayReason || 'Holiday / Unavailable',
        is_holiday: true,
      });
      setNewHolidayDate('');
      setNewHolidayReason('');
      loadAll(token);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleSaveAllContent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await Promise.all([
        api.adminUpdateSiteSetting(token, 'homepage', hpSettings),
        api.adminUpdateSiteSetting(token, 'about', aboutSettings),
        api.adminUpdateSiteSetting(token, 'contact', contactSettings),
      ]);
      api.clearCache();
      setNotice('All website content (Home, About, Contact) saved.');
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleAddFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFaqQ.trim() || !newFaqA.trim()) return;
    try {
      await api.adminCreateFaq(token, {
        question: newFaqQ.trim(),
        answer: newFaqA.trim(),
        category: 'General',
        is_published: true,
        display_order: faqs.length + 1,
      });
      setNewFaqQ('');
      setNewFaqA('');
      setNotice('FAQ added.');
      loadAll(token);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleAddTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTestName.trim() || !newTestQuote.trim()) return;
    try {
      await api.adminCreateTestimonial(token, {
        client_name: newTestName.trim(),
        client_role: newTestRole.trim() || 'Client',
        company: '',
        quote: newTestQuote.trim(),
        rating: 5,
        is_placeholder: false,
        is_published: true,
        display_order: testimonials.length + 1,
      });
      setNewTestName('');
      setNewTestRole('');
      setNewTestQuote('');
      setNotice('Testimonial added.');
      loadAll(token);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const filteredBookings = bookings.filter((b) => {
    const q = bookingSearch.toLowerCase();
    const matchesSearch =
      !q ||
      b.booking_reference.toLowerCase().includes(q) ||
      (b.customer_name || '').toLowerCase().includes(q) ||
      (b.customer_email || '').toLowerCase().includes(q);
    const matchesStatus = !bookingStatusFilter || b.status === bookingStatusFilter;
    return matchesSearch && matchesStatus;
  });

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'bookings', label: 'Bookings' },
    { key: 'services', label: 'Consultation Options' },
    { key: 'calendar', label: 'Calendar' },
    { key: 'content', label: 'Website Content' },
    { key: 'messages', label: `Messages (${messages.length})` },
    { key: 'payments', label: 'Payments' },
  ];

  return (
    <section className="section section-sm" style={{ background: 'var(--cream)', minHeight: '85vh' }}>
      <div className="container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginBottom: 24 }}>
          <div>
            <span className="eyebrow" style={{ marginBottom: 4 }}>Admin Dashboard</span>
            <h1 style={{ fontSize: '1.9rem', margin: 0 }}>Jatin Kapoor Consulting Portal</h1>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
            Sign Out
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 24 }}>
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              className={`btn btn-sm ${tab === t.key ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {notice && <div className="alert alert-success">{notice}</div>}
        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <div className="card"><div className="skeleton" style={{ height: 260 }} /></div>
        ) : (
          <>
            {/* OVERVIEW */}
            {tab === 'overview' && (
              <>
                <div className="grid grid-4" style={{ marginBottom: 24 }}>
                  <div className="card">
                    <span style={{ color: 'var(--muted)', fontSize: '0.86rem' }}>Total Bookings</span>
                    <h2 style={{ margin: '6px 0 0' }}>{stats.total_bookings ?? 0}</h2>
                  </div>
                  <div className="card">
                    <span style={{ color: 'var(--muted)', fontSize: '0.86rem' }}>Upcoming</span>
                    <h2 style={{ margin: '6px 0 0' }}>{stats.upcoming_bookings ?? 0}</h2>
                  </div>
                  <div className="card">
                    <span style={{ color: 'var(--muted)', fontSize: '0.86rem' }}>Completed / Cancelled</span>
                    <h2 style={{ margin: '6px 0 0' }}>
                      {stats.completed_bookings ?? 0} / {stats.cancelled_bookings ?? 0}
                    </h2>
                  </div>
                  <div className="card">
                    <span style={{ color: 'var(--muted)', fontSize: '0.86rem' }}>Total Revenue (CAD)</span>
                    <h2 style={{ margin: '6px 0 0', color: 'var(--success)' }}>
                      {formatCAD(stats.total_revenue_cents ?? 0)}
                    </h2>
                  </div>
                </div>

                <div className="card">
                  <h3>Recent Booking Activity</h3>
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Reference</th>
                          <th>Client</th>
                          <th>Service</th>
                          <th>Start (UTC)</th>
                          <th>Amount</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bookings.slice(0, 8).map((b) => (
                          <tr key={b.id}>
                            <td><strong>{b.booking_reference}</strong></td>
                            <td>{b.customer_name}</td>
                            <td>{b.service_title}</td>
                            <td>{formatUtcInTimezone(b.start_time, 'UTC')}</td>
                            <td>{formatCAD(b.amount_cents)} CAD</td>
                            <td><span className="badge">{b.status}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {/* BOOKINGS */}
            {tab === 'bookings' && (
              <div className="card">
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 18 }}>
                  <input
                    className="form-control"
                    style={{ maxWidth: 280 }}
                    placeholder="Search reference, name, email..."
                    value={bookingSearch}
                    onChange={(e) => setBookingSearch(e.target.value)}
                  />
                  <select
                    className="form-control"
                    style={{ maxWidth: 200 }}
                    value={bookingStatusFilter}
                    onChange={(e) => setBookingStatusFilter(e.target.value)}
                  >
                    <option value="">All Statuses</option>
                    <option value="pending_payment">Pending Payment</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="expired">Expired</option>
                  </select>
                </div>

                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Ref</th>
                        <th>Client</th>
                        <th>Service</th>
                        <th>Status</th>
                        <th>Payment</th>
                        <th>Amount</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredBookings.map((b) => (
                        <tr key={b.id}>
                          <td><strong>{b.booking_reference}</strong></td>
                          <td>
                            {b.customer_name}<br />
                            <small style={{ color: 'var(--muted)' }}>{b.customer_email}</small>
                          </td>
                          <td>{b.service_title} ({b.duration_minutes}m)</td>
                          <td><span className="badge">{b.status}</span></td>
                          <td><span className="badge badge-gold">{b.payment_status}</span></td>
                          <td>{formatCAD(b.amount_cents)}</td>
                          <td style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelectedBooking(b)}>
                              View
                            </button>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => handleBookingStatusChange(b.id, 'confirmed')}>
                              Confirm
                            </button>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => handleBookingStatusChange(b.id, 'completed')}>
                              Complete
                            </button>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => handleBookingStatusChange(b.id, 'cancelled')}>
                              Cancel
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {selectedBooking && (
                  <div className="card" style={{ marginTop: 20, background: 'var(--cream)' }}>
                    <h4>Details: {selectedBooking.booking_reference}</h4>
                    <p><strong>What would you like help with?</strong> {selectedBooking.reason_for_help}</p>
                    <p><strong>Main Problem:</strong> {selectedBooking.main_problem}</p>
                    <p><strong>Expected Outcome:</strong> {selectedBooking.expected_outcome}</p>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelectedBooking(null)}>Close</button>
                  </div>
                )}
              </div>
            )}

            {/* CONSULTATION OPTIONS (FULL ADD / EDIT / ENABLE-DISABLE / DELETE) */}
            {tab === 'services' && (
              <div className="grid grid-2" style={{ alignItems: 'start' }}>
                <div className="card">
                  <h3>{editingServiceId ? 'Edit Consultation Option' : 'Add Consultation Option'}</h3>
                  <form onSubmit={handleSaveService}>
                    <div className="form-group">
                      <label className="form-label">Service Title *</label>
                      <input
                        className="form-control"
                        value={svcForm.title}
                        onChange={(e) => setSvcForm({ ...svcForm, title: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Consultation Category *</label>
                      <input
                        className="form-control"
                        value={svcForm.category}
                        onChange={(e) => setSvcForm({ ...svcForm, category: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Short Description</label>
                      <input
                        className="form-control"
                        value={svcForm.short_description}
                        onChange={(e) => setSvcForm({ ...svcForm, short_description: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Full Description</label>
                      <textarea
                        rows={3}
                        className="form-control"
                        value={svcForm.description}
                        onChange={(e) => setSvcForm({ ...svcForm, description: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Target Audience</label>
                      <input
                        className="form-control"
                        value={svcForm.target_audience}
                        onChange={(e) => setSvcForm({ ...svcForm, target_audience: e.target.value })}
                      />
                    </div>
                    <div className="grid grid-2">
                      <div className="form-group">
                        <label className="form-label">Price (CAD $) *</label>
                        <input
                          type="number"
                          className="form-control"
                          value={svcForm.priceCad}
                          onChange={(e) => setSvcForm({ ...svcForm, priceCad: e.target.value })}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Duration (min) *</label>
                        <select
                          className="form-control"
                          value={svcForm.duration}
                          onChange={(e) => setSvcForm({ ...svcForm, duration: e.target.value })}
                        >
                          <option value="30">30 min</option>
                          <option value="45">45 min</option>
                          <option value="60">60 min</option>
                          <option value="90">90 min</option>
                          <option value="120">120 min</option>
                        </select>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 10 }}>
                      <button type="submit" className="btn btn-primary">
                        {editingServiceId ? 'Save Changes' : 'Create Option'}
                      </button>
                      {editingServiceId && (
                        <button type="button" className="btn btn-outline" onClick={resetSvcForm}>
                          Cancel Edit
                        </button>
                      )}
                    </div>
                  </form>
                </div>

                <div className="card">
                  <h3>All Consultation Options ({services.length})</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {services.map((svc) => (
                      <div
                        key={svc.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 10,
                          flexWrap: 'wrap',
                          padding: '12px 14px',
                          border: '1px solid var(--border)',
                          borderRadius: 8,
                          opacity: svc.is_active ? 1 : 0.6,
                        }}
                      >
                        <div>
                          <strong>{svc.title}</strong>
                          <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                            {svc.category} • {formatCAD(svc.price_cents)} CAD • {svc.duration_minutes} min
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => startEditService(svc)}>
                            Edit
                          </button>
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => handleToggleService(svc)}>
                            {svc.is_active ? 'Disable' : 'Enable'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ color: 'var(--danger)', borderColor: '#fecaca' }}
                            onClick={() => handleDeleteService(svc)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* CALENDAR */}
            {tab === 'calendar' && availSettings && (
              <div className="grid grid-2" style={{ alignItems: 'start' }}>
                <div className="card">
                  <h3>Working Hours &amp; Rules</h3>
                  <form onSubmit={handleSaveAvailability}>
                    <div className="form-group">
                      <label className="form-label">Consultant Timezone</label>
                      <input
                        className="form-control"
                        value={availSettings.consultant_timezone}
                        onChange={(e) => setAvailSettings({ ...availSettings, consultant_timezone: e.target.value })}
                      />
                    </div>
                    <div className="grid grid-2">
                      <div className="form-group">
                        <label className="form-label">Work Start</label>
                        <input
                          type="time"
                          className="form-control"
                          value={String(availSettings.work_start_time).slice(0, 5)}
                          onChange={(e) => setAvailSettings({ ...availSettings, work_start_time: `${e.target.value}:00` })}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Work End</label>
                        <input
                          type="time"
                          className="form-control"
                          value={String(availSettings.work_end_time).slice(0, 5)}
                          onChange={(e) => setAvailSettings({ ...availSettings, work_end_time: `${e.target.value}:00` })}
                        />
                      </div>
                    </div>
                    <div className="grid grid-2">
                      <div className="form-group">
                        <label className="form-label">Buffer (minutes)</label>
                        <input
                          type="number"
                          className="form-control"
                          value={availSettings.buffer_minutes}
                          onChange={(e) => setAvailSettings({ ...availSettings, buffer_minutes: Number(e.target.value) })}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Min Advance (hours)</label>
                        <input
                          type="number"
                          className="form-control"
                          value={availSettings.min_advance_hours}
                          onChange={(e) => setAvailSettings({ ...availSettings, min_advance_hours: Number(e.target.value) })}
                        />
                      </div>
                    </div>
                    <div className="form-group">
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={Boolean(availSettings.in_person_enabled)}
                          onChange={(e) => setAvailSettings({ ...availSettings, in_person_enabled: e.target.checked })}
                        />
                        <span>Enable In-person Consultations</span>
                      </label>
                    </div>
                    <button type="submit" className="btn btn-primary">Save Availability Settings</button>
                  </form>
                </div>

                <div className="card">
                  <h3>Holidays &amp; Unavailable Dates</h3>
                  <form onSubmit={handleAddHoliday} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                    <input type="date" className="form-control" value={newHolidayDate} onChange={(e) => setNewHolidayDate(e.target.value)} required />
                    <input className="form-control" placeholder="Reason" value={newHolidayReason} onChange={(e) => setNewHolidayReason(e.target.value)} />
                    <button type="submit" className="btn btn-primary btn-sm">Add</button>
                  </form>
                  {unavailableDates.map((d) => (
                    <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                      <span><strong>{d.unavailable_date}</strong> — {d.reason}</span>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => api.adminDeleteUnavailableDate(token, d.id).then(() => loadAll(token))}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* WHOLE WEBSITE CONTENT CONTROL */}
            {tab === 'content' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                <div className="card">
                  <h3>Website Pages Control (Home, About &amp; Contact)</h3>
                  <form onSubmit={handleSaveAllContent}>
                    <div className="grid grid-2">
                      <div>
                        <h4 style={{ marginBottom: 12 }}>Home Page</h4>
                        <div className="form-group">
                          <label className="form-label">Hero Subheadline</label>
                          <textarea
                            rows={2}
                            className="form-control"
                            value={hpSettings.subheadline}
                            onChange={(e) => setHpSettings({ ...hpSettings, subheadline: e.target.value })}
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Profile Card Role Title</label>
                          <input
                            className="form-control"
                            value={hpSettings.profile_image_placeholder_text}
                            onChange={(e) => setHpSettings({ ...hpSettings, profile_image_placeholder_text: e.target.value })}
                          />
                        </div>
                        <div className="grid grid-2">
                          <div className="form-group">
                            <label className="form-label">Primary CTA Label</label>
                            <input
                              className="form-control"
                              value={hpSettings.cta_primary}
                              onChange={(e) => setHpSettings({ ...hpSettings, cta_primary: e.target.value })}
                            />
                          </div>
                          <div className="form-group">
                            <label className="form-label">Secondary CTA Label</label>
                            <input
                              className="form-control"
                              value={hpSettings.cta_secondary}
                              onChange={(e) => setHpSettings({ ...hpSettings, cta_secondary: e.target.value })}
                            />
                          </div>
                        </div>

                        <h4 style={{ margin: '18px 0 12px' }}>Contact Details</h4>
                        <div className="grid grid-2">
                          <div className="form-group">
                            <label className="form-label">Contact Email</label>
                            <input
                              className="form-control"
                              value={contactSettings.email}
                              onChange={(e) => setContactSettings({ ...contactSettings, email: e.target.value })}
                            />
                          </div>
                          <div className="form-group">
                            <label className="form-label">Phone</label>
                            <input
                              className="form-control"
                              value={contactSettings.phone}
                              onChange={(e) => setContactSettings({ ...contactSettings, phone: e.target.value })}
                            />
                          </div>
                        </div>
                        <div className="form-group">
                          <label className="form-label">Location</label>
                          <input
                            className="form-control"
                            value={contactSettings.location}
                            onChange={(e) => setContactSettings({ ...contactSettings, location: e.target.value })}
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Office Hours</label>
                          <input
                            className="form-control"
                            value={contactSettings.office_hours}
                            onChange={(e) => setContactSettings({ ...contactSettings, office_hours: e.target.value })}
                          />
                        </div>
                      </div>

                      <div>
                        <h4 style={{ marginBottom: 12 }}>About Page</h4>
                        <div className="form-group">
                          <label className="form-label">About Intro</label>
                          <textarea
                            rows={2}
                            className="form-control"
                            value={aboutSettings.intro}
                            onChange={(e) => setAboutSettings({ ...aboutSettings, intro: e.target.value })}
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Professional Background</label>
                          <textarea
                            rows={2}
                            className="form-control"
                            value={aboutSettings.background}
                            onChange={(e) => setAboutSettings({ ...aboutSettings, background: e.target.value })}
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Consulting Approach</label>
                          <textarea
                            rows={2}
                            className="form-control"
                            value={aboutSettings.approach}
                            onChange={(e) => setAboutSettings({ ...aboutSettings, approach: e.target.value })}
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Mission</label>
                          <input
                            className="form-control"
                            value={aboutSettings.mission}
                            onChange={(e) => setAboutSettings({ ...aboutSettings, mission: e.target.value })}
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Vision</label>
                          <input
                            className="form-control"
                            value={aboutSettings.vision}
                            onChange={(e) => setAboutSettings({ ...aboutSettings, vision: e.target.value })}
                          />
                        </div>
                      </div>
                    </div>
                    <button type="submit" className="btn btn-primary">Save All Website Content</button>
                  </form>
                </div>

                {/* FAQs & Testimonials Management */}
                <div className="grid grid-2" style={{ alignItems: 'start' }}>
                  <div className="card">
                    <h3>Manage FAQs ({faqs.length})</h3>
                    <form onSubmit={handleAddFaq} style={{ marginBottom: 16 }}>
                      <div className="form-group">
                        <input className="form-control" placeholder="FAQ Question" value={newFaqQ} onChange={(e) => setNewFaqQ(e.target.value)} required />
                      </div>
                      <div className="form-group">
                        <textarea rows={2} className="form-control" placeholder="FAQ Answer" value={newFaqA} onChange={(e) => setNewFaqA(e.target.value)} required />
                      </div>
                      <button type="submit" className="btn btn-primary btn-sm">Add FAQ</button>
                    </form>
                    {faqs.map((f) => (
                      <div key={f.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                        <span style={{ fontSize: '0.9rem' }}><strong>{f.question}</strong></span>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => api.adminDeleteFaq(token, f.id).then(() => loadAll(token))}>
                          Delete
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="card">
                    <h3>Manage Testimonials ({testimonials.length})</h3>
                    <form onSubmit={handleAddTestimonial} style={{ marginBottom: 16 }}>
                      <div className="grid grid-2">
                        <div className="form-group">
                          <input className="form-control" placeholder="Client Name" value={newTestName} onChange={(e) => setNewTestName(e.target.value)} required />
                        </div>
                        <div className="form-group">
                          <input className="form-control" placeholder="Role / Title" value={newTestRole} onChange={(e) => setNewTestRole(e.target.value)} />
                        </div>
                      </div>
                      <div className="form-group">
                        <textarea rows={2} className="form-control" placeholder="Client Quote" value={newTestQuote} onChange={(e) => setNewTestQuote(e.target.value)} required />
                      </div>
                      <button type="submit" className="btn btn-primary btn-sm">Add Testimonial</button>
                    </form>
                    {testimonials.map((t) => (
                      <div key={t.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                        <span style={{ fontSize: '0.9rem' }}><strong>{t.client_name}</strong> — "{t.quote.slice(0, 60)}..."</span>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => api.adminDeleteTestimonial(token, t.id).then(() => loadAll(token))}>
                          Delete
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* CONTACT MESSAGES */}
            {tab === 'messages' && (
              <div className="card">
                <h3>Contact Form Inquiries ({messages.length})</h3>
                {messages.length === 0 ? (
                  <p style={{ color: 'var(--muted)' }}>No contact messages submitted yet.</p>
                ) : (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>From</th>
                          <th>Subject</th>
                          <th>Message</th>
                          <th>Received</th>
                        </tr>
                      </thead>
                      <tbody>
                        {messages.map((m) => (
                          <tr key={m.id}>
                            <td>
                              <strong>{m.full_name}</strong><br />
                              <small style={{ color: 'var(--muted)' }}>{m.email} {m.phone ? `• ${m.phone}` : ''}</small>
                            </td>
                            <td>{m.subject}</td>
                            <td>{m.message}</td>
                            <td>{formatUtcInTimezone(m.created_at, 'UTC')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* PAYMENTS */}
            {tab === 'payments' && (
              <div className="card">
                <h3>Payment Records (CAD)</h3>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Booking Ref</th>
                        <th>Client</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th>Stripe Session / Intent</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payments.map((p) => (
                        <tr key={p.id}>
                          <td><strong>{p.booking_reference}</strong></td>
                          <td>{p.customer_name}</td>
                          <td>{formatCAD(p.amount_cents)} CAD</td>
                          <td><span className="badge">{p.status}</span></td>
                          <td style={{ fontSize: '0.8rem' }}>{p.stripe_payment_intent_id || p.stripe_checkout_session_id}</td>
                          <td>
                            {p.status === 'succeeded' && p.stripe_payment_intent_id && (
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() =>
                                  api.refundPayment(p.stripe_payment_intent_id).then(() => {
                                    setNotice('Refund initiated via Stripe.');
                                    loadAll(token);
                                  }).catch((err) => setError(err.message))
                                }
                              >
                                Refund
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};
