# Supabase Database Setup Guide

## 1. Create a Supabase Project
1. Go to https://supabase.com and create a new project.
2. Copy your Project URL, `anon` public key, and `service_role` secret key into `.env.local` (see `.env.example`).

## 2. Run Migrations
You can apply the migrations in `supabase/migrations/` in two ways:

### Option A: Supabase Dashboard SQL Editor
1. Open the **SQL Editor** in your Supabase project.
2. Run `supabase/migrations/0001_initial_schema.sql`.
3. Run `supabase/migrations/0002_rls_and_booking_functions.sql`.

### Option B: Supabase CLI
```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

## 3. Enable Realtime (Optional)
In Supabase Dashboard -> Database -> Replication, enable Realtime on:
- `public.bookings`
- `public.notifications`
- `public.messages`

## 4. Create First Platform Admin
After registering an account through `/register`, promote your user to platform admin in SQL Editor:
```sql
UPDATE public.profiles
SET is_platform_admin = TRUE
WHERE email = 'your-admin-email@example.com';
```
