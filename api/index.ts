import { FALLBACK_FAQS, FALLBACK_SERVICES } from '../src/data/fallbackData';

const DEFAULT_SLOTS = ['09:00', '10:00', '11:30', '13:30', '15:00', '16:30'];

function formatLabel(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr} ${ampm}`;
}

export default async function handler(req: any, res: any) {
  res.setHeader('Content-Type', 'application/json');

  const url = new URL(req.url || '/', `http://${req.headers?.host || 'localhost'}`);
  const path = url.pathname.replace(/\/+$/, '');
  const method = (req.method || 'GET').toUpperCase();

  if (path === '/api/health') {
    return res.status(200).json({ status: 'ok', service: 'jatinkapoor-api' });
  }

  if (method === 'GET' && path === '/api/services') {
    return res.status(200).json(FALLBACK_SERVICES);
  }

  if (method === 'GET' && path.startsWith('/api/services/')) {
    const id = path.replace('/api/services/', '');
    const svc = FALLBACK_SERVICES.find((s) => s.id === id || s.slug === id);
    if (!svc) return res.status(404).json({ detail: 'Service not found' });
    return res.status(200).json(svc);
  }

  if (method === 'GET' && path === '/api/faqs') {
    return res.status(200).json(FALLBACK_FAQS);
  }

  if (method === 'GET' && path === '/api/testimonials') {
    return res.status(200).json([]);
  }

  if (method === 'GET' && path === '/api/site-settings') {
    return res.status(200).json({});
  }

  if (method === 'GET' && path === '/api/availability') {
    const dateStr = url.searchParams.get('date') || new Date().toISOString().slice(0, 10);
    const timezone = url.searchParams.get('timezone') || 'America/Toronto';
    const d = new Date(`${dateStr}T12:00:00Z`);
    const isSunday = d.getUTCDay() === 0;
    const slots = isSunday
      ? []
      : DEFAULT_SLOTS.map((t) => ({
          start_time: `${dateStr}T${t}:00`,
          end_time: `${dateStr}T${t}:00`,
          label: formatLabel(t),
          timezone,
        }));
    return res.status(200).json({
      date: dateStr,
      timezone,
      available: !isSunday,
      slots,
    });
  }

  if (method === 'GET' && path === '/api/availability/month') {
    const year = Number(url.searchParams.get('year')) || new Date().getUTCFullYear();
    const month = Number(url.searchParams.get('month')) || new Date().getUTCMonth() + 1;
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const today = new Date().toISOString().slice(0, 10);
    const days = [];
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const isSunday = new Date(`${dateStr}T12:00:00Z`).getUTCDay() === 0;
      const isPast = dateStr < today;
      days.push({
        date: dateStr,
        available: !isSunday && !isPast,
        slot_count: !isSunday && !isPast ? DEFAULT_SLOTS.length : 0,
      });
    }
    return res.status(200).json(days);
  }

  if (method === 'POST' && path === '/api/contact') {
    return res.status(201).json({
      id: `msg-${Date.now()}`,
      message: 'Thank you for reaching out. Jatin Kapoor will respond shortly.',
    });
  }

  if (method === 'POST' && path === '/api/bookings') {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const svc = FALLBACK_SERVICES.find((s) => s.id === body.service_id) || FALLBACK_SERVICES[0];
    const id = `bk-${Date.now()}`;
    return res.status(201).json({
      id,
      booking_reference: `JK-${Date.now().toString().slice(-6)}`,
      service_id: svc.id,
      service_title: svc.title,
      client_name: body.client_name || 'Client',
      client_email: body.client_email || '',
      booking_date: body.booking_date || new Date().toISOString().slice(0, 10),
      start_time: body.start_time || '10:00',
      end_time: body.end_time || '11:00',
      timezone: body.timezone || 'America/Toronto',
      amount_cents: svc.price_cents,
      currency: 'cad',
      status: 'confirmed',
      payment_status: 'pending',
    });
  }

  if (method === 'POST' && path === '/api/payments/create-checkout-session') {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const origin = req.headers?.origin || `https://${req.headers?.host || 'localhost'}`;
    return res.status(200).json({
      checkout_url: `${origin}/booking-confirmation?booking_id=${encodeURIComponent(body.booking_id || 'confirmed')}`,
      session_id: `cs_demo_${Date.now()}`,
    });
  }

  return res.status(404).json({ detail: `Route ${method} ${path} not found` });
}
