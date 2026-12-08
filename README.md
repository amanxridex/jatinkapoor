# Jatin Kapoor — Personal Consultant Portfolio & Online Booking Platform

A complete, full-stack consultant portfolio, interactive calendar booking system, CAD Stripe Checkout integration, and Supabase-backed Admin Dashboard for **Jatin Kapoor**.

## Architecture

- **Frontend (`frontend/`)**: React 19, TypeScript, React Router, Custom CSS3, Lucide React icons, Supabase Auth client.
- **FastAPI Backend (`backend/fastapi/`)**: Python REST API for services, real-time availability, transactional double-booking prevention, bookings, FAQs, testimonials, contact messages, and admin management.
- **Node.js Backend (`backend/node/`)**: TypeScript + Express service for Stripe Checkout Sessions (CAD), Stripe Webhook signature verification, refunds, and branded email notifications.
- **Database (`supabase/`)**: Supabase PostgreSQL with 12 tables, UUID primary keys, `TIMESTAMPTZ` UTC storage, integer cents in `CAD`, `btree_gist` exclusion constraint against double booking, and Row Level Security (RLS).

---

## Database Schema Overview

Migrations in `supabase/migrations/20261201000001_initial_schema.sql` automatically create:
1. `profiles` (linked to `auth.users`, stores `role` `'admin' | 'user'`)
2. `services` (10 seeded consulting categories, CAD cents)
3. `customers` (private client contact records)
4. `availability_settings` (working days, hours, breaks, buffer, min advance hours, `in_person_enabled`)
5. `unavailable_dates` (holidays / full-day blocks)
6. `blocked_time_slots` (specific UTC blocked ranges)
7. `bookings` (UTC `start_time`/`end_time`, `excl_no_double_booking` GIST exclusion constraint)
8. `payments` (Stripe session/intent/charge tracking in CAD cents)
9. `testimonials` (editable, placeholder flag supported)
10. `faqs` (editable)
11. `contact_messages` (contact form submissions)
12. `site_settings` (editable homepage, about, and contact JSON config)

---

## Prerequisites

- **Node.js** (v20+)
- **Python** (3.11+)
- **Docker** (required by Supabase CLI for local Postgres & Auth)
- **Supabase CLI** (`npm install -g supabase` or official binary)
- **Stripe CLI** (optional, for local webhook forwarding)

---

## Local Setup & Run Instructions

### 1. Configure Environment Variables

```bash
cp .env.example .env
```
Fill in your local Supabase keys (printed after `supabase start`) and Stripe test mode keys (`sk_test_...`, `pk_test_...`, `whsec_...`).

### 2. Start Local Supabase, Apply Migrations & Seed Data

```bash
supabase start
supabase db reset
```
`supabase db reset` automatically runs `supabase/migrations/20261201000001_initial_schema.sql` and `supabase/seed.sql`.

To create your first Admin user:
1. Open Supabase Studio (`http://127.0.0.1:54323`) -> **Authentication** -> **Add User**.
2. Insert a matching row in `public.profiles` with `role = 'admin'`:
   ```sql
   INSERT INTO public.profiles (id, email, full_name, role)
   VALUES ('<USER_UUID_FROM_AUTH>', 'admin@jatinkapoor.example', 'Jatin Kapoor', 'admin');
   ```

### 3. Start the FastAPI Backend

```bash
cd backend/fastapi
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
Swagger docs: `http://localhost:8000/docs`

### 4. Start the Node.js Payment & Notification Backend

```bash
cd backend/node
npm install
npm run dev
```
Service runs on `http://localhost:4000`

### 5. Configure Stripe Test Mode Webhook Forwarding

```bash
stripe login
stripe listen --forward-to localhost:4000/api/payments/webhook
```
Copy the printed `whsec_...` signing secret into `STRIPE_WEBHOOK_SECRET` in `.env` and restart the Node.js service.

### 6. Start the React Frontend

```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

---

## Running Automated Tests

- **FastAPI (`backend/fastapi`)**: `pytest`
- **Node.js (`backend/node`)**: `npm test`
- **Frontend (`frontend`)**: `npm test` and `npm run build`
