export type ConsultationType = 'online_video' | 'phone' | 'in_person';

export interface ConsultingService {
  id: string;
  slug: string;
  category: string;
  title: string;
  short_description: string;
  description: string;
  target_audience: string;
  problems_solved: string[];
  duration_minutes: number;
  allowed_durations: number[];
  price_cents: number;
  currency: 'CAD';
  is_active: boolean;
  display_order: number;
}

export interface TimeSlot {
  start_time_utc: string;
  end_time_utc: string;
  start_time_local: string;
  end_time_local: string;
  label: string;
  available: boolean;
}

export interface DayAvailability {
  date: string;
  consultant_timezone: string;
  visitor_timezone: string;
  in_person_enabled: boolean;
  is_available: boolean;
  reason_unavailable?: string | null;
  slots: TimeSlot[];
}

export interface MonthDaySummary {
  date: string;
  has_slots: boolean;
  reason?: string | null;
}

export interface BookingCreatePayload {
  full_name: string;
  email: string;
  phone: string;
  country: string;
  customer_timezone: string;
  service_id: string;
  consultation_type: ConsultationType;
  duration_minutes: number;
  start_time: string;
  reason_for_help: string;
  main_problem: string;
  expected_outcome: string;
  additional_info: string;
  preferred_communication: 'email' | 'phone' | 'video_call';
}

export interface BookingRecord {
  id: string;
  booking_reference: string;
  customer_id: string;
  service_id: string;
  service_title?: string;
  consultation_category: string;
  consultation_type: ConsultationType;
  duration_minutes: number;
  start_time: string;
  end_time: string;
  customer_timezone: string;
  consultant_timezone: string;
  reason_for_help: string;
  main_problem: string;
  expected_outcome: string;
  additional_info: string;
  preferred_communication: string;
  amount_cents: number;
  currency: string;
  status: 'pending_payment' | 'confirmed' | 'completed' | 'cancelled' | 'expired';
  payment_status: string;
  reservation_expires_at?: string;
  confirmed_at?: string;
  cancelled_at?: string;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  customer_country?: string;
  created_at: string;
}

export interface Testimonial {
  id: string;
  client_name: string;
  client_role: string;
  company: string;
  quote: string;
  rating: number;
  is_placeholder: boolean;
  is_published: boolean;
  display_order: number;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
  is_published: boolean;
  display_order: number;
}

export interface SiteSettingsMap {
  homepage?: {
    brand_name?: string;
    headline?: string;
    subheadline?: string;
    cta_primary?: string;
    cta_secondary?: string;
    profile_image_placeholder_text?: string;
  };
  about?: {
    intro?: string;
    background?: string;
    mission?: string;
    vision?: string;
    approach?: string;
    values?: string[];
    achievements?: string[];
  };
  contact?: {
    email?: string;
    phone?: string;
    location?: string;
    office_hours?: string;
    social_links?: {
      linkedin?: string;
      twitter?: string;
      website?: string;
    };
  };
}
