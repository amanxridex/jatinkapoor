import type {
  BookingCreatePayload,
  BookingRecord,
  ConsultingService,
  DayAvailability,
  FaqItem,
  MonthDaySummary,
  SiteSettingsMap,
  Testimonial,
} from '../types';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';
const PAYMENT_API_BASE = import.meta.env.VITE_PAYMENT_API_BASE_URL || '';

const readCache = new Map<string, { ts: number; data: unknown }>();
const inflightGets = new Map<string, Promise<unknown>>();
const CACHE_TTL_MS = 30_000;

async function requestJson<T>(url: string, options: RequestInit = {}, useCache = false): Promise<T> {
  const isGet = !options.method || options.method === 'GET';
  if (useCache && isGet) {
    const cached = readCache.get(url);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      return cached.data as T;
    }
    const inflight = inflightGets.get(url);
    if (inflight) {
      return inflight as Promise<T>;
    }
  }

  const exec = (async () => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);

    try {
      const res = await fetch(url, {
        ...options,
        signal: options.signal || controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {}),
        },
      });
      if (!res.ok) {
        let detail = `Request failed (${res.status})`;
        try {
          const body = await res.json();
          detail = body.detail || body.error || detail;
        } catch {
          // ignore parse error
        }
        throw new Error(detail);
      }
      if (res.status === 204) return undefined as T;
      const data = (await res.json()) as T;
      if (useCache && isGet) {
        readCache.set(url, { ts: Date.now(), data });
      }
      return data;
    } catch (err: any) {
      if (err?.name === 'AbortError' || String(err?.message || '').includes('aborted')) {
        throw new Error(
          'Live availability could not be reached (database offline). Start Supabase & FastAPI to view open slots.'
        );
      }
      throw err;
    } finally {
      window.clearTimeout(timer);
      if (useCache && isGet) {
        inflightGets.delete(url);
      }
    }
  })();

  if (useCache && isGet) {
    inflightGets.set(url, exec);
  }
  return exec;
}

export const api = {
  clearCache: () => {
    readCache.clear();
  },

  // Public FastAPI endpoints
  getServices: () => requestJson<ConsultingService[]>(`${API_BASE}/api/services`, {}, true),
  getService: (id: string) => requestJson<ConsultingService>(`${API_BASE}/api/services/${id}`, {}, true),
  getDayAvailability: (date: string, duration: number, timezone: string) =>
    requestJson<DayAvailability>(
      `${API_BASE}/api/availability?date=${encodeURIComponent(date)}&duration=${duration}&timezone=${encodeURIComponent(timezone)}`,
      {},
      true
    ),
  getMonthAvailability: (year: number, month: number, duration: number, timezone: string) =>
    requestJson<MonthDaySummary[]>(
      `${API_BASE}/api/availability/month?year=${year}&month=${month}&duration=${duration}&timezone=${encodeURIComponent(timezone)}`,
      {},
      true
    ),
  createBooking: async (payload: BookingCreatePayload) => {
    const res = await requestJson<BookingRecord>(`${API_BASE}/api/bookings`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    // Invalidate cached availability after a new booking
    for (const key of readCache.keys()) {
      if (key.includes('/api/availability')) readCache.delete(key);
    }
    return res;
  },
  getBooking: (bookingId: string, sessionId?: string, demo?: boolean) => {
    const qs = new URLSearchParams();
    if (sessionId) qs.set('session_id', sessionId);
    if (demo) qs.set('demo', '1');
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return requestJson<BookingRecord>(`${API_BASE}/api/bookings/${bookingId}${suffix}`);
  },
  getFaqs: () => requestJson<FaqItem[]>(`${API_BASE}/api/faqs`, {}, true),
  getTestimonials: () => requestJson<Testimonial[]>(`${API_BASE}/api/testimonials`, {}, true),
  getSiteSettings: () => requestJson<SiteSettingsMap>(`${API_BASE}/api/site-settings`, {}, true),
  submitContact: async (payload: {
    full_name: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
  }) => {
    const res = await requestJson<{ id: string; message: string }>(`${API_BASE}/api/contact`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    // Trigger admin email notification via Node service non-blockingly
    fetch(`${PAYMENT_API_BASE}/api/notifications/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: payload.full_name,
        email: payload.email,
        phone: payload.phone,
        subject: payload.subject,
        message: payload.message,
      }),
    }).catch(() => {});
    return res;
  },

  // Stripe Payment endpoints
  createCheckoutSession: (bookingId: string, booking?: BookingRecord) =>
    requestJson<{ session_id: string; url: string; currency?: string; amount_cents?: number; demo?: boolean }>(
      `${PAYMENT_API_BASE}/api/payments/create-checkout-session`,
      {
        method: 'POST',
        body: JSON.stringify({ booking_id: bookingId, booking }),
      }
    ),
  getPaymentStatus: (paymentId: string) =>
    requestJson<{ id: string; status: string; amount_cents: number; currency: string; booking_id?: string }>(
      `${PAYMENT_API_BASE}/api/payments/${paymentId}`
    ),
  refundPayment: (paymentIntentId: string, amountCents?: number) =>
    requestJson<{ refund_id: string; status: string }>(`${PAYMENT_API_BASE}/api/payments/refund`, {
      method: 'POST',
      body: JSON.stringify({ payment_intent_id: paymentIntentId, amount_cents: amountCents }),
    }),

  // Admin FastAPI endpoints (require Supabase JWT or local-dev admin JWT)
  adminLocalLogin: (email: string, password: string) =>
    requestJson<{ access_token: string; token_type: string }>(`${API_BASE}/api/admin/local-login`, {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  adminGetDashboard: (token: string) =>
    requestJson<{ stats: any; recent_bookings: BookingRecord[] }>(`${API_BASE}/api/admin/dashboard`, {
      headers: { Authorization: `Bearer ${token}` },
    }),
  adminGetBookings: (token: string, query = '') =>
    requestJson<BookingRecord[]>(`${API_BASE}/api/admin/bookings${query}`, {
      headers: { Authorization: `Bearer ${token}` },
    }),
  adminUpdateBooking: (token: string, bookingId: string, payload: any) =>
    requestJson<BookingRecord>(`${API_BASE}/api/admin/bookings/${bookingId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),
  adminGetServices: (token: string) =>
    requestJson<ConsultingService[]>(`${API_BASE}/api/admin/services`, {
      headers: { Authorization: `Bearer ${token}` },
    }),
  adminCreateService: (token: string, payload: any) =>
    requestJson<ConsultingService>(`${API_BASE}/api/admin/services`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),
  adminUpdateService: (token: string, serviceId: string, payload: any) =>
    requestJson<ConsultingService>(`${API_BASE}/api/admin/services/${serviceId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),
  adminDeleteService: (token: string, serviceId: string) =>
    requestJson<void>(`${API_BASE}/api/admin/services/${serviceId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }),
  adminGetAvailability: (token: string) =>
    requestJson<{ settings: any; unavailable_dates: any[]; blocked_slots: any[] }>(
      `${API_BASE}/api/admin/availability`,
      { headers: { Authorization: `Bearer ${token}` } }
    ),
  adminUpdateAvailability: (token: string, payload: any) =>
    requestJson<any>(`${API_BASE}/api/admin/availability`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),
  adminAddUnavailableDate: (token: string, payload: { unavailable_date: string; reason: string; is_holiday: boolean }) =>
    requestJson<any>(`${API_BASE}/api/admin/unavailable-dates`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),
  adminDeleteUnavailableDate: (token: string, dateId: string) =>
    requestJson<void>(`${API_BASE}/api/admin/unavailable-dates/${dateId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }),
  adminGetPayments: (token: string) =>
    requestJson<any[]>(`${API_BASE}/api/admin/payments`, {
      headers: { Authorization: `Bearer ${token}` },
    }),
  adminUpdateSiteSetting: (token: string, key: string, settingValue: any) =>
    requestJson<any>(`${API_BASE}/api/admin/site-settings/${key}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ setting_value: settingValue }),
    }),
  adminCreateFaq: (token: string, payload: any) =>
    requestJson<FaqItem>(`${API_BASE}/api/admin/faqs`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),
  adminDeleteFaq: (token: string, id: string) =>
    requestJson<void>(`${API_BASE}/api/admin/faqs/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }),
  adminCreateTestimonial: (token: string, payload: any) =>
    requestJson<Testimonial>(`${API_BASE}/api/admin/testimonials`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),
  adminDeleteTestimonial: (token: string, id: string) =>
    requestJson<void>(`${API_BASE}/api/admin/testimonials/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }),
  adminGetContactMessages: (token: string) =>
    requestJson<any[]>(`${API_BASE}/api/admin/contact-messages`, {
      headers: { Authorization: `Bearer ${token}` },
    }),
};
