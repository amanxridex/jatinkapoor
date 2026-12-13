import Stripe from 'stripe';

const CONSULTANT_TZ = 'America/Edmonton';
const DEFAULT_HOURS = [9, 10, 11, 13, 15, 16];

const SERVICES = [
  {
    id: '00000000-0000-0000-0000-000000000001',
    slug: 'business-consulting',
    category: 'Business Consulting',
    title: 'Business Consulting',
    short_description: 'Structured operational clarity, revenue alignment, and sustainable business growth guidance.',
    description: 'A focused consultation designed to examine your business model, operational bottlenecks, and growth priorities.',
    target_audience: 'Business owners, founders, and team leads seeking operational structure and growth.',
    problems_solved: ['Operational bottlenecks', 'Revenue & margin clarity', 'Process optimization', 'Scaling readiness'],
    duration_minutes: 60,
    allowed_durations: [30, 60, 90],
    price_cents: 15000,
    currency: 'CAD',
    is_active: true,
    display_order: 1,
  },
  {
    id: '00000000-0000-0000-0000-000000000002',
    slug: 'strategy-consulting',
    category: 'Strategy Consulting',
    title: 'Strategy Consulting',
    short_description: 'Actionable strategic planning, market positioning, and long-term roadmap design.',
    description: 'Work through high-stakes strategic decisions, competitive positioning, and prioritization frameworks.',
    target_audience: 'Executives, entrepreneurs, and decision-makers navigating key inflection points.',
    problems_solved: ['Strategic roadmap planning', 'Market positioning', 'Prioritization & trade-offs', 'Risk assessment'],
    duration_minutes: 60,
    allowed_durations: [30, 60, 90],
    price_cents: 20000,
    currency: 'CAD',
    is_active: true,
    display_order: 2,
  },
  {
    id: '00000000-0000-0000-0000-000000000003',
    slug: 'career-consulting',
    category: 'Career Consulting',
    title: 'Career Consulting',
    short_description: 'Thoughtful career direction, transition planning, and positioning for your next role.',
    description: 'Dedicated one-on-one guidance to clarify your career trajectory and build a practical action plan.',
    target_audience: 'Professionals, graduates, and career changers seeking clarity and momentum.',
    problems_solved: ['Career transition planning', 'Role & offer evaluation', 'Positioning & narrative', 'Long-term career roadmap'],
    duration_minutes: 60,
    allowed_durations: [30, 60, 90],
    price_cents: 10000,
    currency: 'CAD',
    is_active: true,
    display_order: 3,
  },
  {
    id: '00000000-0000-0000-0000-000000000010',
    slug: 'general-consultation',
    category: 'General Consultancy',
    title: 'General Consultancy',
    short_description: 'Structured one-on-one guidance across business, strategy, career decisions, and personal goals.',
    description: 'Book a general consultation to discuss your situation openly and leave with a clear, structured path forward.',
    target_audience: 'Anyone seeking tailored multi-domain guidance or an initial discovery session.',
    problems_solved: ['Business & operational clarity', 'Career & leadership decisions', 'Multi-domain problem solving', 'Prioritized action roadmap'],
    duration_minutes: 30,
    allowed_durations: [30, 60],
    price_cents: 5000,
    currency: 'CAD',
    is_active: true,
    display_order: 10,
  },
  {
    id: '00000000-0000-0000-0000-000000000011',
    slug: 'real-estate-consultancy',
    category: 'Real Estate',
    title: 'Real Estate Consultancy',
    short_description: 'Strategic guidance on property buying, selling, investment evaluation, and financing decisions.',
    description: 'Dedicated one-on-one advisory for residential and investment real estate decisions, deal structuring, and cash-flow clarity.',
    target_audience: 'Homebuyers, property investors, and owners navigating real estate transactions or portfolio decisions.',
    problems_solved: ['Property & market evaluation', 'Financing & mortgage structuring', 'Investment ROI analysis', 'Offer & negotiation strategy'],
    duration_minutes: 60,
    allowed_durations: [30, 60, 90],
    price_cents: 15000,
    currency: 'CAD',
    is_active: true,
    display_order: 11,
  },
  {
    id: '00000000-0000-0000-0000-000000000012',
    slug: 'cars-consultancy',
    category: 'Cars',
    title: 'Cars Consultancy',
    short_description: 'Unbiased vehicle buying, lease-vs-finance comparison, trade-in strategy, and payment structuring.',
    description: 'Expert advisory to help you choose the right vehicle, evaluate dealership offers, and structure auto financing cleanly.',
    target_audience: 'Car buyers and owners comparing financing, leasing, trade-in equity, or total cost of ownership.',
    problems_solved: ['Vehicle selection & pricing', 'Lease vs. finance breakdown', 'Trade-in & negative equity review', 'Dealership offer check'],
    duration_minutes: 45,
    allowed_durations: [30, 45, 60],
    price_cents: 10000,
    currency: 'CAD',
    is_active: true,
    display_order: 12,
  },
];

const FAQS = [
  {
    id: 'faq-1',
    question: 'How do online consultations work?',
    answer: 'Once you select your service, date, and time and complete checkout in CAD, your booking is confirmed automatically.',
  },
  {
    id: 'faq-2',
    question: 'What currency are prices listed in?',
    answer: 'All consultation rates are listed and billed in Canadian Dollars (CAD).',
  },
  {
    id: 'faq-3',
    question: 'What timezone are appointment times shown in?',
    answer: 'Available slots automatically convert to your local browser timezone while keeping Jatin Kapoor’s schedule synchronized.',
  },
];

function computePriceCents(basePrice: number, baseDuration: number, chosenDuration: number): number {
  if (chosenDuration === baseDuration || baseDuration <= 0) return basePrice;
  return Math.round((basePrice / baseDuration) * chosenDuration);
}

function formatSlotLabel(dateStr: string, hourUtc: number, tz: string): string {
  const dt = new Date(`${dateStr}T${String(hourUtc + 7).padStart(2, '0')}:00:00Z`);
  try {
    return new Intl.DateTimeFormat('en-CA', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: tz,
    }).format(dt);
  } catch {
    const ampm = hourUtc >= 12 ? 'PM' : 'AM';
    const h12 = hourUtc % 12 === 0 ? 12 : hourUtc % 12;
    return `${h12}:00 ${ampm}`;
  }
}

function getBookingStore(): Map<string, any> {
  const g = globalThis as any;
  if (!g.__jkBookings) {
    g.__jkBookings = new Map<string, any>();
  }
  return g.__jkBookings;
}

export default async function handler(req: any, res: any) {
  res.setHeader('Content-Type', 'application/json');

  try {
    const url = new URL(req.url || '/', `https://${req.headers?.host || 'localhost'}`);
    const path = url.pathname.replace(/\/+$/, '');
    const method = (req.method || 'GET').toUpperCase();
    const bookings = getBookingStore();

    if (path === '/api/health') {
      return res.status(200).json({
        status: 'ok',
        service: 'jatinkapoor-api',
        stripe_configured: Boolean(process.env.STRIPE_SECRET_KEY),
      });
    }

    if (method === 'GET' && path === '/api/services') {
      return res.status(200).json(SERVICES);
    }

    if (method === 'GET' && path.startsWith('/api/services/')) {
      const id = path.replace('/api/services/', '');
      const svc = SERVICES.find((s) => s.id === id || s.slug === id);
      if (!svc) return res.status(404).json({ detail: 'Service not found' });
      return res.status(200).json(svc);
    }

    if (method === 'GET' && path === '/api/faqs') {
      return res.status(200).json(FAQS);
    }

    if (method === 'GET' && path === '/api/testimonials') {
      return res.status(200).json([]);
    }

    if (method === 'GET' && path === '/api/site-settings') {
      return res.status(200).json({});
    }

    if (method === 'GET' && path === '/api/availability') {
      const dateStr = url.searchParams.get('date') || new Date().toISOString().slice(0, 10);
      const duration = Math.max(15, Number(url.searchParams.get('duration')) || 60);
      const visitorTz = url.searchParams.get('timezone') || CONSULTANT_TZ;
      const d = new Date(`${dateStr}T12:00:00Z`);
      const isSunday = d.getUTCDay() === 0;
      const today = new Date().toISOString().slice(0, 10);
      const isPast = dateStr < today;
      const isAvailable = !isSunday && !isPast;

      const slots = isAvailable
        ? DEFAULT_HOURS.map((hour) => {
            const startDt = new Date(`${dateStr}T${String(hour + 7).padStart(2, '0')}:00:00Z`);
            const endDt = new Date(startDt.getTime() + duration * 60 * 1000);
            return {
              start_time_utc: startDt.toISOString(),
              end_time_utc: endDt.toISOString(),
              start_time_local: startDt.toISOString(),
              end_time_local: endDt.toISOString(),
              label: formatSlotLabel(dateStr, hour, visitorTz),
              available: true,
            };
          })
        : [];

      return res.status(200).json({
        date: dateStr,
        consultant_timezone: CONSULTANT_TZ,
        visitor_timezone: visitorTz,
        in_person_enabled: true,
        is_available: isAvailable,
        reason_unavailable: isSunday
          ? 'Sundays are closed for consultations.'
          : isPast
          ? 'Date is in the past.'
          : null,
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
          has_slots: !isSunday && !isPast,
          reason: isSunday ? 'Closed on Sundays' : null,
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
      const svc = SERVICES.find((s) => s.id === body.service_id) || SERVICES[3];
      const duration = Number(body.duration_minutes) || svc.duration_minutes;
      const amountCents = computePriceCents(svc.price_cents, svc.duration_minutes, duration);
      const startDt = body.start_time ? new Date(body.start_time) : new Date();
      const endDt = new Date(startDt.getTime() + duration * 60 * 1000);
      const id = `bk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      const record = {
        id,
        booking_reference: `JK-${Date.now().toString().slice(-6)}`,
        customer_id: `cust-${Date.now()}`,
        service_id: svc.id,
        service_title: svc.title,
        consultation_category: svc.category,
        consultation_type: body.consultation_type || 'online_video',
        duration_minutes: duration,
        start_time: startDt.toISOString(),
        end_time: endDt.toISOString(),
        customer_timezone: body.customer_timezone || CONSULTANT_TZ,
        consultant_timezone: CONSULTANT_TZ,
        reason_for_help: body.reason_for_help || '',
        main_problem: body.main_problem || '',
        expected_outcome: body.expected_outcome || '',
        additional_info: body.additional_info || '',
        preferred_communication: body.preferred_communication || 'email',
        customer_name: body.full_name || 'Client',
        customer_email: body.email || '',
        customer_phone: body.phone || '',
        customer_country: body.country || 'Canada',
        amount_cents: amountCents,
        currency: 'CAD',
        status: 'pending_payment',
        payment_status: 'pending',
      };

      bookings.set(id, record);
      return res.status(201).json(record);
    }

    if (method === 'GET' && path.startsWith('/api/bookings/')) {
      const id = path.replace('/api/bookings/', '');
      const sessionId = url.searchParams.get('session_id') || '';
      const isDemo = url.searchParams.get('demo') === '1';
      let record = bookings.get(id);

      if (sessionId && process.env.STRIPE_SECRET_KEY) {
        const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
        const session = await stripe.checkout.sessions.retrieve(sessionId);
        const meta = session.metadata || {};
        const svc = SERVICES.find((s) => s.id === meta.service_id) || SERVICES[3];
        const isPaid = session.payment_status === 'paid';

        record = {
          ...(record || {}),
          id,
          booking_reference: meta.booking_reference || record?.booking_reference || `JK-${id.slice(-6).toUpperCase()}`,
          customer_id: record?.customer_id || 'stripe-customer',
          service_id: meta.service_id || svc.id,
          service_title: meta.service_title || svc.title,
          consultation_category: meta.consultation_category || svc.category,
          consultation_type: meta.consultation_type || 'online_video',
          duration_minutes: Number(meta.duration_minutes) || svc.duration_minutes,
          start_time: meta.start_time || record?.start_time || new Date().toISOString(),
          end_time: meta.end_time || record?.end_time || new Date().toISOString(),
          customer_timezone: meta.customer_timezone || CONSULTANT_TZ,
          consultant_timezone: CONSULTANT_TZ,
          customer_name: meta.customer_name || session.customer_details?.name || 'Client',
          customer_email: meta.customer_email || session.customer_details?.email || '',
          customer_phone: meta.customer_phone || '',
          customer_country: meta.customer_country || 'Canada',
          amount_cents: session.amount_total ?? Number(meta.amount_cents) ?? svc.price_cents,
          currency: (session.currency || 'cad').toUpperCase(),
          status: isPaid ? 'confirmed' : 'pending_payment',
          payment_status: session.payment_status || 'pending',
          confirmed_at: isPaid ? new Date().toISOString() : undefined,
        };
        bookings.set(id, record);
      } else if (isDemo && record) {
        record = {
          ...record,
          status: 'confirmed',
          payment_status: 'paid_demo',
          confirmed_at: new Date().toISOString(),
        };
        bookings.set(id, record);
      }

      if (!record) {
        return res.status(404).json({ detail: 'Booking not found' });
      }
      return res.status(200).json(record);
    }

    if (method === 'POST' && path === '/api/payments/create-checkout-session') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
      const bookingId = body.booking_id || `bk-${Date.now()}`;
      const booking = bookings.get(bookingId) || body.booking;
      const svc = SERVICES.find((s) => s.id === (booking?.service_id || body.service_id)) || SERVICES[3];
      const duration = Number(booking?.duration_minutes || body.duration_minutes) || svc.duration_minutes;
      const amountCents =
        booking?.amount_cents || computePriceCents(svc.price_cents, svc.duration_minutes, duration);

      const proto = req.headers?.['x-forwarded-proto'] || 'https';
      const host = req.headers?.host || 'localhost:5173';
      const origin = req.headers?.origin || `${proto}://${host}`;

      if (process.env.STRIPE_SECRET_KEY) {
        const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
        const session = await stripe.checkout.sessions.create({
          mode: 'payment',
          payment_method_types: ['card'],
          customer_email: booking?.customer_email || undefined,
          line_items: [
            {
              price_data: {
                currency: 'cad',
                unit_amount: amountCents,
                product_data: {
                  name: `${svc.title} (${duration} min)`,
                  description: `1-on-1 Consultation with Jatin Kapoor (${booking?.consultation_type || 'online_video'})`,
                },
              },
              quantity: 1,
            },
          ],
          metadata: {
            booking_id: bookingId,
            booking_reference: booking?.booking_reference || `JK-${bookingId.slice(-6).toUpperCase()}`,
            service_id: svc.id,
            service_title: svc.title,
            consultation_category: svc.category,
            consultation_type: String(booking?.consultation_type || 'online_video'),
            duration_minutes: String(duration),
            start_time: String(booking?.start_time || new Date().toISOString()),
            end_time: String(booking?.end_time || new Date().toISOString()),
            customer_timezone: String(booking?.customer_timezone || CONSULTANT_TZ),
            customer_name: String(booking?.customer_name || 'Client'),
            customer_email: String(booking?.customer_email || ''),
            customer_phone: String(booking?.customer_phone || ''),
            customer_country: String(booking?.customer_country || 'Canada'),
            amount_cents: String(amountCents),
          },
          success_url: `${origin}/payment/success?booking_id=${encodeURIComponent(bookingId)}&session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${origin}/payment/cancelled?booking_id=${encodeURIComponent(bookingId)}`,
        });

        return res.status(200).json({
          url: session.url,
          session_id: session.id,
        });
      }

      return res.status(200).json({
        url: `${origin}/payment/success?booking_id=${encodeURIComponent(bookingId)}&demo=1`,
        session_id: `cs_demo_${Date.now()}`,
        demo: true,
      });
    }

    if (method === 'POST' && path === '/api/payments/webhook') {
      return res.status(200).json({ received: true });
    }

    return res.status(404).json({ detail: `Route ${method} ${path} not found` });
  } catch (err: any) {
    return res.status(500).json({ detail: err?.message || 'Internal server error' });
  }
}
