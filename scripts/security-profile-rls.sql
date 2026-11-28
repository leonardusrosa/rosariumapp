-- Apply in the actual Supabase project after confirming username-login works.
-- The legacy public SELECT policy exposes profile data through PostgREST.
-- The server-side username login uses a service-role lookup and returns only a verified session.
BEGIN;
DROP POLICY IF EXISTS "Allow username lookup for authentication" ON public.user_profiles;
COMMIT;
