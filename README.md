# Smart Reception
### AI-Powered Virtual Receptionist & Unified Appointment Management Platform

Smart Reception is a production-oriented, multi-tenant SaaS application built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Supabase PostgreSQL + Auth + RLS**, **Gemini API**, and **Groq API**.

## Core Capabilities

- **Multi-Business SaaS Architecture**: Supports Clinics & Hospitals, Hotels & Resorts, Salons & Spas, Restaurants & Cafes, Coaching Centres, Consultancies, and custom appointment businesses.
- **8-Step Resumable Onboarding Wizard**: Configure business category, profile, hours, services, pricing, resources, AI receptionist, booking confirmation mode, and generate your public URL + QR code.
- **Unified Central Booking Engine**: AI receptionist, manual phone entries, walk-ins, website bookings, WhatsApp, and external webhooks all write to one PostgreSQL database using `pg_advisory_xact_lock` atomic functions—preventing double bookings under concurrent traffic.
- **Hybrid Confirmation Modes**: Supports Automatic Confirmation, Owner Approval Required, and Hybrid per-service/per-resource overrides.
- **Bilingual AI Receptionist (English & Hindi)**: Automatically detects Devanagari Hindi, Roman Hinglish, and English. Strictly grounded in controlled backend tool calls (`get_business_info`, `get_services`, `get_pricing`, `check_availability`, `create_booking_hold`, `confirm_booking`, `request_booking_approval`, `get_booking_details`, `request_cancellation`, `request_rescheduling`).
- **Interactive Booking Calendar**: Day, Week, and Month views with search, resource filter, details drawer, rescheduling, cancellation, and manual booking creation.
- **Public Business Portal & QR Codes**: Every business receives `/b/<slug>` and downloadable PNG & SVG QR codes, plus a phone-verified self-service booking portal.
- **Platform Admin Console**: Dedicated `/admin` interface for platform admins to manage registered businesses, subscriptions, support requests, and audit events.

## Quick Start

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and fill in your Supabase, Gemini, Groq, and Resend credentials.

3. **Run database migrations**:
   Follow [supabase/README.md](./supabase/README.md) to execute:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_rls_and_booking_functions.sql`

4. **Run automated tests & checks**:
   ```bash
   npm test
   npm run typecheck
   npm run lint
   npm run build
   ```

5. **Start the development server**:
   ```bash
   npm run dev
   ```

## Deployment (Vercel)

See [DEPLOYMENT.md](./DEPLOYMENT.md) for production deployment instructions on Vercel + Supabase.
