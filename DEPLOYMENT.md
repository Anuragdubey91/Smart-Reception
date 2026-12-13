# Deployment Guide (Vercel + Supabase)

## 1. Provision Supabase Production Database
1. Create a Supabase project in your target region (e.g., `ap-south-1` Mumbai for India).
2. Open the **SQL Editor** and run:
   1. `supabase/migrations/0001_initial_schema.sql`
   2. `supabase/migrations/0002_rls_and_booking_functions.sql`
3. In **Authentication -> URL Configuration**, set:
   - Site URL: `https://your-domain.vercel.app`
   - Redirect URLs: `https://your-domain.vercel.app/auth/callback`

## 2. Deploy to Vercel
1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the repository in **Vercel** (`Framework Preset: Next.js`).
3. Configure Environment Variables in Vercel Project Settings:
   - `NEXT_PUBLIC_APP_URL` (`https://your-domain.vercel.app`)
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (Server-only; never expose with `NEXT_PUBLIC_`)
   - `GEMINI_API_KEY`
   - `GROQ_API_KEY`
   - `RESEND_API_KEY` and `EMAIL_FROM` (optional, for email notifications)
   - `WHATSAPP_CLOUD_API_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID` (optional, for WhatsApp integration)
4. Trigger a production deployment.

## 3. Promote First Platform Admin
After registering an owner account via `/register`, grant platform admin rights in Supabase SQL Editor:
```sql
UPDATE public.profiles
SET is_platform_admin = TRUE
WHERE email = 'admin@yourdomain.com';
```

## 4. Verify Health Endpoint
Visit `https://your-domain.vercel.app/api/health` to confirm `supabasePublic`, `supabaseAdmin`, and AI provider keys are active.
