-- Networking → Your plan: the events someone has said they're going to.
--
-- Until now an event on /networking lived only on the page the coach saved
-- for that city, and that page is replaced each time it's rebuilt. Saying
-- "Going" keeps the event here, whole (as the page showed it), so it stays in
-- the plan when the city's page changes or the day passes: Home shows it when
-- it's close, and after the day the page asks how it went and keeps the notes
-- written to the people met there.
--
-- The site writes the rows itself, as the person (RLS). The coach never reads
-- them: it's sent the event when it's asked to get someone ready for it, or to
-- write their notes.
--
-- Deleting the account removes them (user_id cascades from auth.users, and
-- delete_user_data sweeps every table with a user_id column).

CREATE TABLE IF NOT EXISTS public.event_plans (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  -- The event's own page: one plan per event.
  url        text NOT NULL CHECK (url ~* '^https?://' AND char_length(url) <= 2048),
  -- going: still to come, or not yet said how it went. went / missed: how it went.
  status     text NOT NULL DEFAULT 'going' CHECK (status IN ('going', 'went', 'missed')),
  -- The day it's on (the 1st when only the month is known), for "coming up" and "how did it go".
  event_date date NOT NULL,
  -- The event as the page showed it: title, when, site, kind, why, the listing's words, the city.
  event      jsonb NOT NULL CHECK (jsonb_typeof(event) = 'object' AND octet_length(event::text) <= 8000),
  -- The people met there: each one's name, the person's own notes, and the note written for them.
  people     jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(people) = 'array' AND octet_length(people::text) <= 16000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, url)
);

ALTER TABLE public.event_plans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "event_plans: read own" ON public.event_plans;
CREATE POLICY "event_plans: read own" ON public.event_plans
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "event_plans: add own" ON public.event_plans;
CREATE POLICY "event_plans: add own" ON public.event_plans
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

-- Saying how it went, and keeping the notes to the people met there.
DROP POLICY IF EXISTS "event_plans: change own" ON public.event_plans;
CREATE POLICY "event_plans: change own" ON public.event_plans
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "event_plans: remove own" ON public.event_plans;
CREATE POLICY "event_plans: remove own" ON public.event_plans
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

REVOKE ALL ON public.event_plans FROM anon;

DROP TRIGGER IF EXISTS event_plans_updated_at ON public.event_plans;
CREATE TRIGGER event_plans_updated_at
  BEFORE UPDATE ON public.event_plans
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

COMMENT ON TABLE public.event_plans IS
  'Networking → Your plan: events someone said they''re going to, kept whole, with how it went and the notes to the people they met. Written by the site as the user (RLS); the coach never reads it.';
