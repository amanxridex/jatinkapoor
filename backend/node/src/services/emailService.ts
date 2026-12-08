import nodemailer from 'nodemailer';
import { env } from '../config/env';

export interface BookingEmailData {
  bookingReference: string;
  customerName: string;
  customerEmail: string;
  serviceTitle: string;
  consultationType: string;
  startTimeIso: string;
  customerTimezone: string;
  durationMinutes: number;
  amountCents: number;
  reasonForHelp?: string;
}

function formatCad(cents: number): string {
  return `C$${(cents / 100).toFixed(2)} CAD`;
}

function wrapBrandedTemplate(title: string, bodyHtml: string): string {
  return `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; background:#f6f7fb; padding:32px 16px; color:#0f172a;">
    <div style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:12px; overflow:hidden; border:1px solid #e2e8f0;">
      <div style="background:#0a192f; padding:24px 32px; border-bottom:3px solid #c5a059;">
        <h1 style="margin:0; color:#ffffff; font-size:20px; letter-spacing:0.5px;">JATIN KAPOOR</h1>
        <p style="margin:4px 0 0; color:#c5a059; font-size:12px; text-transform:uppercase; letter-spacing:1.2px;">Consulting &amp; Advisory</p>
      </div>
      <div style="padding:32px;">
        <h2 style="margin:0 0 16px; color:#0a192f; font-size:18px;">${title}</h2>
        ${bodyHtml}
      </div>
      <div style="background:#f8fafc; padding:16px 32px; font-size:12px; color:#64748b; border-top:1px solid #e2e8f0;">
        <p style="margin:0;">Jatin Kapoor Consulting • Clarity. Strategy. Growth.</p>
      </div>
    </div>
  </div>`;
}

function createTransporter() {
  if (!env.smtpHost || !env.smtpUser) {
    return null;
  }
  return nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpSecure,
    auth: {
      user: env.smtpUser,
      pass: env.smtpPass,
    },
  });
}

async function sendMail(to: string, subject: string, html: string): Promise<{ sent: boolean; previewOnly?: boolean }> {
  const transporter = createTransporter();
  if (!transporter) {
    console.info(`[Email Preview - SMTP not configured] To: ${to} | Subject: ${subject}`);
    return { sent: false, previewOnly: true };
  }
  await transporter.sendMail({
    from: env.emailFrom,
    to,
    subject,
    html,
  });
  return { sent: true };
}

export async function sendBookingCreatedEmail(data: BookingEmailData) {
  const html = wrapBrandedTemplate(
    'Consultation Reservation Created',
    `<p>Hello ${data.customerName},</p>
     <p>Your temporary reservation for <strong>${data.serviceTitle}</strong> (${data.durationMinutes} min) has been created.</p>
     <p><strong>Reference:</strong> ${data.bookingReference}<br/>
        <strong>Amount:</strong> ${formatCad(data.amountCents)}</p>
     <p>Please complete payment via Stripe Checkout to confirm your appointment.</p>`
  );
  return sendMail(data.customerEmail, `Reservation Pending Payment — ${data.bookingReference}`, html);
}

export async function sendPaymentSuccessAndConfirmationEmail(data: BookingEmailData) {
  const clientHtml = wrapBrandedTemplate(
    'Booking Confirmed & Payment Received',
    `<p>Hello ${data.customerName},</p>
     <p>Thank you for your payment. Your consultation with <strong>Jatin Kapoor</strong> is now confirmed.</p>
     <table style="width:100%; border-collapse:collapse; margin:16px 0;">
       <tr><td style="padding:8px 0; color:#64748b;">Booking Reference</td><td style="padding:8px 0; font-weight:600;">${data.bookingReference}</td></tr>
       <tr><td style="padding:8px 0; color:#64748b;">Service</td><td style="padding:8px 0;">${data.serviceTitle}</td></tr>
       <tr><td style="padding:8px 0; color:#64748b;">Type</td><td style="padding:8px 0;">${data.consultationType.replace('_', ' ')}</td></tr>
       <tr><td style="padding:8px 0; color:#64748b;">Duration</td><td style="padding:8px 0;">${data.durationMinutes} minutes</td></tr>
       <tr><td style="padding:8px 0; color:#64748b;">Scheduled Time (UTC)</td><td style="padding:8px 0;">${data.startTimeIso}</td></tr>
       <tr><td style="padding:8px 0; color:#64748b;">Amount Paid</td><td style="padding:8px 0; font-weight:600;">${formatCad(data.amountCents)}</td></tr>
     </table>
     <p>We look forward to speaking with you.</p>`
  );
  await sendMail(data.customerEmail, `Consultation Confirmed — ${data.bookingReference}`, clientHtml);

  const adminHtml = wrapBrandedTemplate(
    'New Confirmed Consultation Booking',
    `<p>A new consultation has been paid and confirmed.</p>
     <p><strong>Client:</strong> ${data.customerName} (${data.customerEmail})<br/>
        <strong>Reference:</strong> ${data.bookingReference}<br/>
        <strong>Service:</strong> ${data.serviceTitle}<br/>
        <strong>Amount:</strong> ${formatCad(data.amountCents)}</p>
     ${data.reasonForHelp ? `<p><strong>Reason for help:</strong><br/>${data.reasonForHelp}</p>` : ''}`
  );
  return sendMail(env.adminNotificationEmail, `New Paid Booking — ${data.bookingReference}`, adminHtml);
}

export async function sendBookingCancellationEmail(data: BookingEmailData, reason?: string) {
  const html = wrapBrandedTemplate(
    'Consultation Cancelled',
    `<p>Hello ${data.customerName},</p>
     <p>Your consultation booking <strong>${data.bookingReference}</strong> (${data.serviceTitle}) has been cancelled.</p>
     ${reason ? `<p><strong>Details:</strong> ${reason}</p>` : ''}
     <p>If you have questions or wish to reschedule, please contact us anytime.</p>`
  );
  return sendMail(data.customerEmail, `Consultation Cancelled — ${data.bookingReference}`, html);
}

export async function sendBookingReminderEmail(data: BookingEmailData) {
  const html = wrapBrandedTemplate(
    'Upcoming Consultation Reminder',
    `<p>Hello ${data.customerName},</p>
     <p>This is a friendly reminder of your upcoming consultation with <strong>Jatin Kapoor</strong>.</p>
     <p><strong>Reference:</strong> ${data.bookingReference}<br/>
        <strong>Service:</strong> ${data.serviceTitle}<br/>
        <strong>Scheduled Time (UTC):</strong> ${data.startTimeIso}</p>`
  );
  return sendMail(data.customerEmail, `Reminder: Upcoming Consultation — ${data.bookingReference}`, html);
}

export async function sendContactNotificationEmail(payload: {
  fullName: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}) {
  const html = wrapBrandedTemplate(
    'New Contact Form Submission',
    `<p><strong>From:</strong> ${payload.fullName} (${payload.email})</p>
     ${payload.phone ? `<p><strong>Phone:</strong> ${payload.phone}</p>` : ''}
     <p><strong>Subject:</strong> ${payload.subject}</p>
     <p><strong>Message:</strong><br/>${payload.message}</p>`
  );
  return sendMail(env.adminNotificationEmail, `Contact Inquiry: ${payload.subject}`, html);
}
