-- ============================================================================
-- FINACATE MVP — ALL-IN-ONE SUPABASE SETUP (Vercel + Supabase-Only Architecture)
-- Combines ordered migrations:
--   1. 2026121001_schema_and_rls.sql
--   2. 2026121002_learning_and_auth_rpcs.sql
--   3. 2026121003_seed_catalog_and_demo_cohort.sql
-- Run 000_preflight_inspect.sql first to verify no legacy conflicting tables exist.
-- ============================================================================
-- ============================================================================
-- Finacate MVP (Vercel + Supabase Only) â€” Migration 2026121001
-- Core Schema, Rule Reference Tables, Indexes, Triggers & Strict RLS Policies
-- Non-destructive & idempotent: never drops tables or deletes existing data.
-- ============================================================================

BEGIN;

-- 0. Non-destructive preflight conflict guard against incompatible legacy tables
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'cohorts'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'cohorts' AND column_name = 'assigned_path_id'
  ) THEN
    RAISE EXCEPTION
      'PREFLIGHT ABORT: Existing table public.cohorts lacks assigned_path_id (legacy schema detected). Aborting safely with zero changes.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'assessment_attempts'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'assessment_attempts' AND column_name = 'student_id'
  ) THEN
    RAISE EXCEPTION
      'PREFLIGHT ABORT: Existing table public.assessment_attempts lacks student_id (legacy schema detected). Aborting safely with zero changes.';
  END IF;
END $$;

-- 1. Required Extension
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 2. Lightweight Rule Reference Tables (Used by Postgres RPCs for server-side validation)
CREATE TABLE IF NOT EXISTS public.curriculum_topic_rules (
  topic_id text PRIMARY KEY,
  topic_order integer NOT NULL UNIQUE CHECK (topic_order > 0),
  title text NOT NULL,
  short_title text NOT NULL,
  lesson_step_count integer NOT NULL DEFAULT 7 CHECK (lesson_step_count > 0),
  xp_lesson integer NOT NULL CHECK (xp_lesson >= 0),
  xp_assessment integer NOT NULL CHECK (xp_assessment >= 0),
  xp_mastery_bonus integer NOT NULL CHECK (xp_mastery_bonus >= 0),
  prerequisite_topic_ids text[] NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS public.decision_scenario_rules (
  scenario_id text PRIMARY KEY,
  scenario_order integer NOT NULL UNIQUE CHECK (scenario_order > 0),
  title text NOT NULL,
  required_topic_id text NOT NULL REFERENCES public.curriculum_topic_rules(topic_id) ON DELETE RESTRICT,
  xp_reward integer NOT NULL CHECK (xp_reward >= 0)
);

CREATE TABLE IF NOT EXISTS public.decision_scenario_options (
  scenario_id text NOT NULL REFERENCES public.decision_scenario_rules(scenario_id) ON DELETE CASCADE,
  option_id text NOT NULL,
  is_recommended boolean NOT NULL,
  PRIMARY KEY (scenario_id, option_id)
);

-- 3. Core Institutional, Learner & Progress Tables (8 MVP Tables)
CREATE TABLE IF NOT EXISTS public.institutions (
  id text PRIMARY KEY,
  name text NOT NULL,
  short_code text NOT NULL UNIQUE,
  department text NOT NULL DEFAULT '',
  license_status text NOT NULL DEFAULT 'Active Institutional Pilot',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.learning_paths (
  id text PRIMARY KEY,
  title text NOT NULL,
  subtitle text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  target_audience text NOT NULL DEFAULT '',
  estimated_weeks integer NOT NULL DEFAULT 8 CHECK (estimated_weeks > 0),
  required_topic_ids text[] NOT NULL DEFAULT '{}',
  academy_ids text[] NOT NULL DEFAULT '{}',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cohorts (
  id text PRIMARY KEY,
  institution_id text NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
  name text NOT NULL,
  academic_year text NOT NULL,
  assigned_path_id text NOT NULL REFERENCES public.learning_paths(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (institution_id, name, academic_year)
);

CREATE TABLE IF NOT EXISTS public.educators (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id uuid UNIQUE,
  institution_id text NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
  email text NOT NULL UNIQUE,
  full_name text NOT NULL,
  role_title text NOT NULL DEFAULT 'Faculty Coordinator',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.students (
  id text PRIMARY KEY,
  auth_user_id uuid UNIQUE,
  institution_id text NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
  cohort_id text NOT NULL REFERENCES public.cohorts(id) ON DELETE RESTRICT,
  student_code text NOT NULL,
  full_name text NOT NULL,
  first_name text NOT NULL,
  email text NOT NULL UNIQUE,
  program text NOT NULL DEFAULT '',
  semester text NOT NULL DEFAULT '',
  year_label text NOT NULL DEFAULT '',
  avatar_initials text NOT NULL DEFAULT 'ST',
  xp integer NOT NULL DEFAULT 0 CHECK (xp >= 0),
  streak_days integer NOT NULL DEFAULT 0 CHECK (streak_days >= 0),
  joined_label text NOT NULL DEFAULT '',
  last_active_label text NOT NULL DEFAULT 'Today',
  status_label text NOT NULL DEFAULT 'On Track'
    CHECK (status_label IN ('Strong Progress', 'On Track', 'Needs Attention')),
  weak_topics text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (institution_id, student_code)
);

CREATE TABLE IF NOT EXISTS public.student_topic_progress (
  student_id text NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  topic_id text NOT NULL,
  lesson_started boolean NOT NULL DEFAULT false,
  current_step_index integer NOT NULL DEFAULT 0 CHECK (current_step_index >= 0),
  lesson_completed boolean NOT NULL DEFAULT false,
  best_score_percent integer CHECK (best_score_percent IS NULL OR best_score_percent BETWEEN 0 AND 100),
  last_score_percent integer CHECK (last_score_percent IS NULL OR last_score_percent BETWEEN 0 AND 100),
  attempts_count integer NOT NULL DEFAULT 0 CHECK (attempts_count >= 0),
  last_attempt_at timestamptz,
  mastery text NOT NULL DEFAULT 'not_started'
    CHECK (mastery IN ('not_started', 'introduced', 'learning', 'proficient', 'mastered')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (student_id, topic_id)
);

CREATE TABLE IF NOT EXISTS public.assessment_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id text NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  topic_id text NOT NULL,
  correct_count integer NOT NULL CHECK (correct_count >= 0),
  total_questions integer NOT NULL CHECK (total_questions > 0),
  score_percent integer NOT NULL CHECK (score_percent BETWEEN 0 AND 100),
  mastery_after text NOT NULL
    CHECK (mastery_after IN ('learning', 'proficient', 'mastered')),
  xp_awarded integer NOT NULL DEFAULT 0 CHECK (xp_awarded >= 0),
  submitted_at timestamptz NOT NULL DEFAULT now(),
  CHECK (correct_count <= total_questions)
);

CREATE TABLE IF NOT EXISTS public.decision_practice_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id text NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  scenario_id text NOT NULL,
  chosen_option_id text NOT NULL,
  is_recommended boolean NOT NULL,
  xp_awarded integer NOT NULL DEFAULT 0 CHECK (xp_awarded >= 0),
  submitted_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Indexes for RLS & Dashboard Queries
CREATE INDEX IF NOT EXISTS idx_cohorts_institution_id ON public.cohorts(institution_id);
CREATE INDEX IF NOT EXISTS idx_cohorts_assigned_path_id ON public.cohorts(assigned_path_id);
CREATE INDEX IF NOT EXISTS idx_educators_institution_id ON public.educators(institution_id);
CREATE INDEX IF NOT EXISTS idx_students_institution_id ON public.students(institution_id);
CREATE INDEX IF NOT EXISTS idx_students_cohort_id ON public.students(cohort_id);
CREATE INDEX IF NOT EXISTS idx_progress_student_id ON public.student_topic_progress(student_id);
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_student ON public.assessment_attempts(student_id, submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_decision_attempts_student ON public.decision_practice_attempts(student_id, submitted_at DESC);

-- 5. Automatic updated_at Trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_student_topic_progress_updated_at ON public.student_topic_progress;
CREATE TRIGGER trg_student_topic_progress_updated_at
  BEFORE UPDATE ON public.student_topic_progress
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 6. Strict Row Level Security (RLS) on Every Table
ALTER TABLE public.curriculum_topic_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.decision_scenario_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.decision_scenario_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.institutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_paths ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cohorts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.educators ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_topic_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.decision_practice_attempts ENABLE ROW LEVEL SECURITY;

-- Static rule metadata & learning paths are readable by authenticated campus members only (zero public anon access to user data)
DROP POLICY IF EXISTS "Authenticated users view curriculum topic rules" ON public.curriculum_topic_rules;
CREATE POLICY "Authenticated users view curriculum topic rules"
  ON public.curriculum_topic_rules FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Authenticated users view decision scenario rules" ON public.decision_scenario_rules;
CREATE POLICY "Authenticated users view decision scenario rules"
  ON public.decision_scenario_rules FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Authenticated users view decision scenario options" ON public.decision_scenario_options;
CREATE POLICY "Authenticated users view decision scenario options"
  ON public.decision_scenario_options FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Authenticated users can view learning paths" ON public.learning_paths;
CREATE POLICY "Authenticated users can view learning paths"
  ON public.learning_paths FOR SELECT TO authenticated USING (true);

-- Institutions: strictly scoped to enrolled student or educator of that institution
DROP POLICY IF EXISTS "Campus members can view their institution" ON public.institutions;
CREATE POLICY "Campus members can view their institution"
  ON public.institutions FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.students s
      WHERE s.institution_id = institutions.id AND s.auth_user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.educators e
      WHERE e.institution_id = institutions.id AND e.auth_user_id = auth.uid()
    )
  );

-- Cohorts: students view own cohort; educators view & update cohorts in their institution
DROP POLICY IF EXISTS "Campus members can view cohorts" ON public.cohorts;
CREATE POLICY "Campus members can view cohorts"
  ON public.cohorts FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.students s
      WHERE s.cohort_id = cohorts.id AND s.auth_user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.educators e
      WHERE e.institution_id = cohorts.institution_id AND e.auth_user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Educators can update cohort learning path" ON public.cohorts;
CREATE POLICY "Educators can update cohort learning path"
  ON public.cohorts FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.educators e
      WHERE e.institution_id = cohorts.institution_id AND e.auth_user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.educators e
      WHERE e.institution_id = cohorts.institution_id AND e.auth_user_id = auth.uid()
    )
  );

-- Educators: view own record only
DROP POLICY IF EXISTS "Educators can view own record" ON public.educators;
CREATE POLICY "Educators can view own record"
  ON public.educators FOR SELECT TO authenticated
  USING (auth_user_id = auth.uid());

-- Students: student views ONLY self; institution educators view students in their institution
DROP POLICY IF EXISTS "Students view self or educators view institution students" ON public.students;
CREATE POLICY "Students view self or educators view institution students"
  ON public.students FOR SELECT TO authenticated
  USING (
    auth_user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.educators e
      WHERE e.institution_id = students.institution_id AND e.auth_user_id = auth.uid()
    )
  );

-- Student Topic Progress: owning student OR owning institution's educator
DROP POLICY IF EXISTS "View own or institution student topic progress" ON public.student_topic_progress;
CREATE POLICY "View own or institution student topic progress"
  ON public.student_topic_progress FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.students s
      WHERE s.id = student_topic_progress.student_id
        AND (
          s.auth_user_id = auth.uid()
          OR EXISTS (
            SELECT 1 FROM public.educators e
            WHERE e.institution_id = s.institution_id AND e.auth_user_id = auth.uid()
          )
        )
    )
  );

-- Assessment Attempts: owning student OR owning institution's educator
DROP POLICY IF EXISTS "View own or institution assessment attempts" ON public.assessment_attempts;
CREATE POLICY "View own or institution assessment attempts"
  ON public.assessment_attempts FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.students s
      WHERE s.id = assessment_attempts.student_id
        AND (
          s.auth_user_id = auth.uid()
          OR EXISTS (
            SELECT 1 FROM public.educators e
            WHERE e.institution_id = s.institution_id AND e.auth_user_id = auth.uid()
          )
        )
    )
  );

-- Decision Practice Attempts: owning student OR owning institution's educator
DROP POLICY IF EXISTS "View own or institution decision attempts" ON public.decision_practice_attempts;
CREATE POLICY "View own or institution decision attempts"
  ON public.decision_practice_attempts FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.students s
      WHERE s.id = decision_practice_attempts.student_id
        AND (
          s.auth_user_id = auth.uid()
          OR EXISTS (
            SELECT 1 FROM public.educators e
            WHERE e.institution_id = s.institution_id AND e.auth_user_id = auth.uid()
          )
        )
    )
  );

COMMIT;

-- ============================================================================
-- Finacate MVP (Vercel + Supabase Only) â€” Migration 2026121002
-- PostgreSQL Business-Logic & Auth-Resolution Functions (RPCs)
-- Security Model:
--   * Never accepts student_id, role, or institution_id from the client.
--   * Derives caller identity strictly from Supabase Auth JWT (auth.uid()).
--   * Uses SET search_path = public on all SECURITY DEFINER functions.
--   * Enforces exact 1-to-1 parity with frontend/src/domain/learningRules.ts.
-- ============================================================================

BEGIN;

-- 1. Safe Public Health & Schema Readiness Check (zero private student data exposed)
CREATE OR REPLACE FUNCTION public.finacate_health_status()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_rules_count integer := 0;
  v_inst_count integer := 0;
BEGIN
  SELECT count(*) INTO v_rules_count FROM public.curriculum_topic_rules;
  SELECT count(*) INTO v_inst_count FROM public.institutions;

  RETURN jsonb_build_object(
    'status', 'ok',
    'schema_ready', true,
    'topic_rules_seeded', (v_rules_count >= 14),
    'demo_institution_seeded', (v_inst_count >= 1)
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.finacate_health_status() TO anon, authenticated;

-- 2. Authenticated Campus Member Resolution & First-Login Email Binding
CREATE OR REPLACE FUNCTION public.resolve_authenticated_member()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_email text := lower(trim(coalesce(auth.jwt() ->> 'email', '')));
  v_student public.students%ROWTYPE;
  v_educator public.educators%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  -- Check pre-linked student first, then pre-enrolled campus email
  SELECT * INTO v_student
  FROM public.students
  WHERE auth_user_id = v_uid
  LIMIT 1;

  IF NOT FOUND AND v_email <> '' THEN
    UPDATE public.students
    SET auth_user_id = v_uid
    WHERE auth_user_id IS NULL AND lower(email) = v_email
    RETURNING * INTO v_student;
  END IF;

  IF v_student.id IS NOT NULL THEN
    RETURN jsonb_build_object(
      'authorized', true,
      'role', 'student',
      'member_id', v_student.id,
      'institution_id', v_student.institution_id,
      'cohort_id', v_student.cohort_id,
      'display_name', v_student.full_name
    );
  END IF;

  -- Check pre-linked educator first, then pre-enrolled faculty email
  SELECT * INTO v_educator
  FROM public.educators
  WHERE auth_user_id = v_uid
  LIMIT 1;

  IF NOT FOUND AND v_email <> '' THEN
    UPDATE public.educators
    SET auth_user_id = v_uid
    WHERE auth_user_id IS NULL AND lower(email) = v_email
    RETURNING * INTO v_educator;
  END IF;

  IF v_educator.id IS NOT NULL THEN
    RETURN jsonb_build_object(
      'authorized', true,
      'role', 'educator',
      'member_id', v_educator.id::text,
      'institution_id', v_educator.institution_id,
      'cohort_id', (
        SELECT c.id FROM public.cohorts c
        WHERE c.institution_id = v_educator.institution_id
        ORDER BY c.created_at ASC
        LIMIT 1
      ),
      'display_name', v_educator.full_name
    );
  END IF;

  -- Reject unlisted accounts (enforces B2B campus enrollment policy)
  RETURN jsonb_build_object(
    'authorized', false,
    'role', NULL,
    'detail', 'This account is not enrolled in an active Finacate partner institution.'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.resolve_authenticated_member() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.resolve_authenticated_member() TO authenticated;

-- 3. Internal Helpers: Comprehension & Recursive Prerequisite DAG Evaluation
CREATE OR REPLACE FUNCTION public.has_student_passed_topic(
  p_student_id text,
  p_topic_id text
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.student_topic_progress p
    WHERE p.student_id = p_student_id
      AND p.topic_id = p_topic_id
      AND p.lesson_completed = true
      AND (
        coalesce(p.best_score_percent, 0) >= 60
        OR p.mastery IN ('proficient', 'mastered')
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.is_topic_unlocked_for_student(
  p_student_id text,
  p_topic_id text,
  p_depth integer DEFAULT 0
)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prereqs text[];
  v_req text;
BEGIN
  IF p_depth > 15 THEN
    RETURN false;
  END IF;

  SELECT prerequisite_topic_ids INTO v_prereqs
  FROM public.curriculum_topic_rules
  WHERE topic_id = p_topic_id;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  IF v_prereqs IS NULL OR coalesce(array_length(v_prereqs, 1), 0) = 0 THEN
    RETURN true;
  END IF;

  FOREACH v_req IN ARRAY v_prereqs LOOP
    IF NOT public.is_topic_unlocked_for_student(p_student_id, v_req, p_depth + 1) THEN
      RETURN false;
    END IF;
    IF NOT public.has_student_passed_topic(p_student_id, v_req) THEN
      RETURN false;
    END IF;
  END LOOP;

  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.has_topic_chain_comprehension(
  p_student_id text,
  p_topic_id text
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    public.is_topic_unlocked_for_student(p_student_id, p_topic_id, 0)
    AND public.has_student_passed_topic(p_student_id, p_topic_id);
$$;

CREATE OR REPLACE FUNCTION public.resolve_non_downgrading_mastery(
  p_prev_mastery text,
  p_score_percent integer
)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_attempt text := 'learning';
  v_prev_rank integer := 0;
  v_new_rank integer := 2;
BEGIN
  IF p_score_percent >= 85 THEN
    v_attempt := 'mastered';
    v_new_rank := 4;
  ELSIF p_score_percent >= 60 THEN
    v_attempt := 'proficient';
    v_new_rank := 3;
  END IF;

  v_prev_rank := CASE p_prev_mastery
    WHEN 'mastered' THEN 4
    WHEN 'proficient' THEN 3
    WHEN 'learning' THEN 2
    WHEN 'introduced' THEN 1
    ELSE 0
  END;

  IF v_new_rank >= v_prev_rank THEN
    RETURN v_attempt;
  END IF;
  RETURN coalesce(p_prev_mastery, 'learning');
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_student_cohort_summary(
  p_student_id text,
  p_xp_delta integer DEFAULT 0
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_completed_count integer := 0;
  v_avg_score integer := 0;
  v_weak_topics text[] := '{}';
  v_status text := 'On Track';
  v_new_xp integer := 0;
BEGIN
  SELECT
    count(*) FILTER (WHERE p.lesson_completed),
    coalesce(round(avg(p.best_score_percent) FILTER (WHERE p.best_score_percent IS NOT NULL)), 0)::integer,
    coalesce(
      array_agg(r.short_title || ' (' || p.best_score_percent || '%)' ORDER BY r.topic_order)
        FILTER (WHERE p.best_score_percent IS NOT NULL AND p.best_score_percent < 85),
      '{}'::text[]
    )
  INTO v_completed_count, v_avg_score, v_weak_topics
  FROM public.student_topic_progress p
  JOIN public.curriculum_topic_rules r ON r.topic_id = p.topic_id
  WHERE p.student_id = p_student_id;

  IF v_completed_count >= 8 AND v_avg_score >= 85 THEN
    v_status := 'Strong Progress';
  ELSIF v_avg_score >= 65 THEN
    v_status := 'On Track';
  ELSE
    v_status := 'Needs Attention';
  END IF;

  UPDATE public.students
  SET
    xp = GREATEST(0, xp + coalesce(p_xp_delta, 0)),
    last_active_label = 'Just now',
    status_label = v_status,
    weak_topics = v_weak_topics
  WHERE id = p_student_id
  RETURNING xp INTO v_new_xp;

  RETURN v_new_xp;
END;
$$;

-- Revoke direct public execution on internal helpers that take p_student_id
REVOKE ALL ON FUNCTION public.has_student_passed_topic(text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.is_topic_unlocked_for_student(text, text, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.has_topic_chain_comprehension(text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.sync_student_cohort_summary(text, integer) FROM PUBLIC, anon, authenticated;

-- 4. Student Action RPC: Record Lesson Step Progress
CREATE OR REPLACE FUNCTION public.record_lesson_step(
  p_topic_id text,
  p_step_index integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_student_id text;
  v_max_steps integer;
  v_prev public.student_topic_progress%ROWTYPE;
  v_next_mastery text;
  v_next_step integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT id INTO v_student_id FROM public.students WHERE auth_user_id = v_uid;
  IF v_student_id IS NULL THEN
    RAISE EXCEPTION 'Authorized student account required.';
  END IF;

  SELECT lesson_step_count INTO v_max_steps
  FROM public.curriculum_topic_rules
  WHERE topic_id = p_topic_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unknown topic %.', p_topic_id;
  END IF;

  IF NOT public.is_topic_unlocked_for_student(v_student_id, p_topic_id, 0) THEN
    RAISE EXCEPTION 'Prerequisite topics must be passed (60%%+) before starting this lesson.';
  END IF;

  SELECT * INTO v_prev
  FROM public.student_topic_progress
  WHERE student_id = v_student_id AND topic_id = p_topic_id;

  v_next_mastery := CASE
    WHEN v_prev.mastery IS NULL OR v_prev.mastery = 'not_started' THEN 'introduced'
    ELSE v_prev.mastery
  END;
  v_next_step := LEAST(
    v_max_steps - 1,
    GREATEST(0, coalesce(v_prev.current_step_index, 0), coalesce(p_step_index, 0))
  );

  INSERT INTO public.student_topic_progress (
    student_id, topic_id, lesson_started, current_step_index, lesson_completed,
    best_score_percent, last_score_percent, attempts_count, last_attempt_at, mastery
  )
  VALUES (
    v_student_id, p_topic_id, true, v_next_step, coalesce(v_prev.lesson_completed, false),
    v_prev.best_score_percent, v_prev.last_score_percent, coalesce(v_prev.attempts_count, 0),
    v_prev.last_attempt_at, v_next_mastery
  )
  ON CONFLICT (student_id, topic_id) DO UPDATE SET
    lesson_started = true,
    current_step_index = EXCLUDED.current_step_index,
    mastery = EXCLUDED.mastery,
    updated_at = now();

  RETURN jsonb_build_object(
    'topic_id', p_topic_id,
    'lesson_started', true,
    'current_step_index', v_next_step,
    'mastery', v_next_mastery
  );
END;
$$;

REVOKE ALL ON FUNCTION public.record_lesson_step(text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_lesson_step(text, integer) TO authenticated;

-- 5. Student Action RPC: Complete Lesson
CREATE OR REPLACE FUNCTION public.complete_student_lesson(
  p_topic_id text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_student_id text;
  v_rule public.curriculum_topic_rules%ROWTYPE;
  v_prev public.student_topic_progress%ROWTYPE;
  v_xp_earned integer := 0;
  v_next_mastery text;
  v_total_xp integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT id INTO v_student_id FROM public.students WHERE auth_user_id = v_uid;
  IF v_student_id IS NULL THEN
    RAISE EXCEPTION 'Authorized student account required.';
  END IF;

  SELECT * INTO v_rule FROM public.curriculum_topic_rules WHERE topic_id = p_topic_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unknown topic %.', p_topic_id;
  END IF;

  IF NOT public.is_topic_unlocked_for_student(v_student_id, p_topic_id, 0) THEN
    RAISE EXCEPTION 'Cannot complete a locked lesson before passing prerequisites.';
  END IF;

  SELECT * INTO v_prev
  FROM public.student_topic_progress
  WHERE student_id = v_student_id AND topic_id = p_topic_id;

  IF NOT coalesce(v_prev.lesson_completed, false) THEN
    v_xp_earned := v_rule.xp_lesson;
  END IF;

  v_next_mastery := CASE
    WHEN v_prev.mastery IS NULL OR v_prev.mastery IN ('not_started', 'introduced') THEN 'learning'
    ELSE v_prev.mastery
  END;

  INSERT INTO public.student_topic_progress (
    student_id, topic_id, lesson_started, current_step_index, lesson_completed,
    best_score_percent, last_score_percent, attempts_count, last_attempt_at, mastery
  )
  VALUES (
    v_student_id, p_topic_id, true, v_rule.lesson_step_count - 1, true,
    v_prev.best_score_percent, v_prev.last_score_percent, coalesce(v_prev.attempts_count, 0),
    v_prev.last_attempt_at, v_next_mastery
  )
  ON CONFLICT (student_id, topic_id) DO UPDATE SET
    lesson_started = true,
    current_step_index = EXCLUDED.current_step_index,
    lesson_completed = true,
    mastery = EXCLUDED.mastery,
    updated_at = now();

  v_total_xp := public.sync_student_cohort_summary(v_student_id, v_xp_earned);

  RETURN jsonb_build_object(
    'topic_id', p_topic_id,
    'lesson_completed', true,
    'mastery', v_next_mastery,
    'xp_earned', v_xp_earned,
    'total_xp', v_total_xp
  );
END;
$$;

REVOKE ALL ON FUNCTION public.complete_student_lesson(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_student_lesson(text) TO authenticated;

-- 6. Student Action RPC: Submit Topic Assessment
CREATE OR REPLACE FUNCTION public.submit_topic_assessment(
  p_topic_id text,
  p_correct_count integer,
  p_total_questions integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_student_id text;
  v_rule public.curriculum_topic_rules%ROWTYPE;
  v_prev public.student_topic_progress%ROWTYPE;
  v_previously_unlocked text[];
  v_score_percent integer;
  v_new_mastery text;
  v_xp_earned integer := 0;
  v_total_xp integer := 0;
  v_newly_unlocked_titles text[] := '{}';
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT id INTO v_student_id FROM public.students WHERE auth_user_id = v_uid;
  IF v_student_id IS NULL THEN
    RAISE EXCEPTION 'Authorized student account required.';
  END IF;

  IF p_total_questions <= 0 OR p_correct_count < 0 OR p_correct_count > p_total_questions THEN
    RAISE EXCEPTION 'Invalid question counts.';
  END IF;

  SELECT * INTO v_rule FROM public.curriculum_topic_rules WHERE topic_id = p_topic_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unknown topic %.', p_topic_id;
  END IF;

  SELECT * INTO v_prev
  FROM public.student_topic_progress
  WHERE student_id = v_student_id AND topic_id = p_topic_id;

  IF NOT public.is_topic_unlocked_for_student(v_student_id, p_topic_id, 0)
     OR NOT coalesce(v_prev.lesson_completed, false) THEN
    RAISE EXCEPTION 'Lesson must be unlocked and completed before submitting its assessment.';
  END IF;

  -- Snapshot unlocked topic IDs BEFORE applying assessment result
  SELECT coalesce(array_agg(r.topic_id), '{}'::text[]) INTO v_previously_unlocked
  FROM public.curriculum_topic_rules r
  WHERE public.is_topic_unlocked_for_student(v_student_id, r.topic_id, 0);

  v_score_percent := round((p_correct_count::numeric / p_total_questions::numeric) * 100)::integer;
  v_new_mastery := public.resolve_non_downgrading_mastery(v_prev.mastery, v_score_percent);

  IF v_score_percent >= 60 AND coalesce(v_prev.best_score_percent, 0) < 60 THEN
    v_xp_earned := v_xp_earned + v_rule.xp_assessment;
  END IF;
  IF v_score_percent >= 85 AND coalesce(v_prev.mastery, 'learning') <> 'mastered' THEN
    v_xp_earned := v_xp_earned + v_rule.xp_mastery_bonus;
  END IF;

  UPDATE public.student_topic_progress
  SET
    best_score_percent = GREATEST(coalesce(v_prev.best_score_percent, 0), v_score_percent),
    last_score_percent = v_score_percent,
    attempts_count = coalesce(v_prev.attempts_count, 0) + 1,
    last_attempt_at = now(),
    mastery = v_new_mastery,
    updated_at = now()
  WHERE student_id = v_student_id AND topic_id = p_topic_id;

  INSERT INTO public.assessment_attempts (
    student_id, topic_id, correct_count, total_questions,
    score_percent, mastery_after, xp_awarded
  )
  VALUES (
    v_student_id, p_topic_id, p_correct_count, p_total_questions,
    v_score_percent, v_new_mastery, v_xp_earned
  );

  SELECT coalesce(array_agg(r.title ORDER BY r.topic_order), '{}'::text[])
  INTO v_newly_unlocked_titles
  FROM public.curriculum_topic_rules r
  WHERE NOT (r.topic_id = ANY(v_previously_unlocked))
    AND public.is_topic_unlocked_for_student(v_student_id, r.topic_id, 0);

  v_total_xp := public.sync_student_cohort_summary(v_student_id, v_xp_earned);

  RETURN jsonb_build_object(
    'topic_id', p_topic_id,
    'score_percent', v_score_percent,
    'new_mastery', v_new_mastery,
    'xp_earned', v_xp_earned,
    'total_xp', v_total_xp,
    'unlocked_topic_titles', to_jsonb(v_newly_unlocked_titles)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.submit_topic_assessment(text, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_topic_assessment(text, integer, integer) TO authenticated;

-- 7. Student Action RPC: Submit Guided Financial Decision Scenario
CREATE OR REPLACE FUNCTION public.submit_decision_scenario(
  p_scenario_id text,
  p_chosen_option_id text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_student_id text;
  v_scenario public.decision_scenario_rules%ROWTYPE;
  v_is_recommended boolean;
  v_already_rewarded boolean := false;
  v_xp_earned integer := 0;
  v_total_xp integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT id INTO v_student_id FROM public.students WHERE auth_user_id = v_uid;
  IF v_student_id IS NULL THEN
    RAISE EXCEPTION 'Authorized student account required.';
  END IF;

  SELECT * INTO v_scenario
  FROM public.decision_scenario_rules
  WHERE scenario_id = p_scenario_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unknown decision scenario %.', p_scenario_id;
  END IF;

  SELECT is_recommended INTO v_is_recommended
  FROM public.decision_scenario_options
  WHERE scenario_id = p_scenario_id AND option_id = p_chosen_option_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unknown scenario option %.', p_chosen_option_id;
  END IF;

  IF NOT public.has_topic_chain_comprehension(v_student_id, v_scenario.required_topic_id) THEN
    RAISE EXCEPTION 'Complete and pass prerequisite topic % (60%%+) before practising this scenario.', v_scenario.required_topic_id;
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.decision_practice_attempts
    WHERE student_id = v_student_id
      AND scenario_id = p_scenario_id
      AND is_recommended = true
  ) INTO v_already_rewarded;

  IF v_is_recommended AND NOT v_already_rewarded THEN
    v_xp_earned := v_scenario.xp_reward;
  END IF;

  INSERT INTO public.decision_practice_attempts (
    student_id, scenario_id, chosen_option_id, is_recommended, xp_awarded
  )
  VALUES (
    v_student_id, p_scenario_id, p_chosen_option_id, v_is_recommended, v_xp_earned
  );

  v_total_xp := public.sync_student_cohort_summary(v_student_id, v_xp_earned);

  RETURN jsonb_build_object(
    'ok', true,
    'scenario_id', p_scenario_id,
    'chosen_option_id', p_chosen_option_id,
    'is_recommended', v_is_recommended,
    'xp_earned', v_xp_earned,
    'total_xp', v_total_xp
  );
END;
$$;

REVOKE ALL ON FUNCTION public.submit_decision_scenario(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_decision_scenario(text, text) TO authenticated;

-- 8. Educator Action RPC: Assign Learning Path to Institution Cohort
CREATE OR REPLACE FUNCTION public.assign_cohort_learning_path(
  p_cohort_id text,
  p_learning_path_id text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_educator_inst text;
  v_cohort public.cohorts%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT institution_id INTO v_educator_inst
  FROM public.educators
  WHERE auth_user_id = v_uid;

  IF v_educator_inst IS NULL THEN
    RAISE EXCEPTION 'Authorized educator account required.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.learning_paths WHERE id = p_learning_path_id AND is_active = true
  ) THEN
    RAISE EXCEPTION 'Unknown or inactive learning path %.', p_learning_path_id;
  END IF;

  SELECT * INTO v_cohort FROM public.cohorts WHERE id = p_cohort_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Cohort % not found.', p_cohort_id;
  END IF;

  IF v_cohort.institution_id <> v_educator_inst THEN
    RAISE EXCEPTION 'Cross-institution cohort modification is forbidden.';
  END IF;

  UPDATE public.cohorts
  SET assigned_path_id = p_learning_path_id
  WHERE id = p_cohort_id;

  RETURN jsonb_build_object(
    'cohort_id', p_cohort_id,
    'assigned_path_id', p_learning_path_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.assign_cohort_learning_path(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.assign_cohort_learning_path(text, text) TO authenticated;

COMMIT;

-- ============================================================================
-- Finacate MVP (Vercel + Supabase Only) â€” Migration 2026121003
-- Idempotent Seed Data: Rule Metadata + Finacate Demo College + Cohort 2026
-- Safety: Never overwrites existing student progress rows (ON CONFLICT DO NOTHING).
-- ============================================================================

BEGIN;

-- 1. Seed 14 Curriculum Topic Rule Rows (Matches frontend/src/data/curriculum*.ts)
INSERT INTO public.curriculum_topic_rules (
  topic_id, topic_order, title, short_title, lesson_step_count,
  xp_lesson, xp_assessment, xp_mastery_bonus, prerequisite_topic_ids
)
VALUES
  ('t-money',        1,  'Understanding Money & Purchasing Power',         'Understanding Money',      7, 40, 60, 30, '{}'),
  ('t-cashflow',     2,  'Income, Expenses & Net Cash Flow',               'Income & Cash Flow',       7, 40, 60, 30, ARRAY['t-money']),
  ('t-budgeting',    3,  'Practical Budgeting & Spending Trade-offs',      'Budgeting Systems',        7, 45, 65, 30, ARRAY['t-cashflow']),
  ('t-saving',       4,  'Disciplined Saving & Goal Buckets',              'Saving & Goal Buckets',    7, 45, 65, 30, ARRAY['t-budgeting']),
  ('t-emergency',    5,  'Building an Emergency Fund',                     'Emergency Funds',          7, 50, 70, 35, ARRAY['t-saving']),
  ('t-banking',      6,  'Everyday Banking & Deposit Accounts',            'Banking & Deposits',       7, 45, 65, 30, ARRAY['t-cashflow']),
  ('t-interest',     7,  'Interest, Compounding & Borrowing Costs',        'Interest & Borrowing',     7, 50, 75, 35, ARRAY['t-banking']),
  ('t-inv-basics',   8,  'Investing Fundamentals: Risk, Return & Horizon', 'Investing Fundamentals',   7, 55, 75, 40, ARRAY['t-saving','t-banking']),
  ('t-stocks',       9,  'How Equities & Stocks Work',                     'Stocks & Equities',        7, 55, 75, 40, ARRAY['t-inv-basics']),
  ('t-mutual-funds', 10, 'Mutual Funds: Pooled Diversification',           'Mutual Funds',             7, 55, 75, 40, ARRAY['t-inv-basics']),
  ('t-sips',         11, 'Systematic Investment Plans (SIPs)',             'SIPs & Averaging',         7, 60, 80, 40, ARRAY['t-mutual-funds','t-interest']),
  ('t-risk-div',     12, 'Risk Management & Diversification',              'Risk & Diversification',   7, 60, 80, 45, ARRAY['t-stocks','t-mutual-funds']),
  ('t-trading',      13, 'Trading Fundamentals vs. Long-Term Investing',   'Trading Fundamentals',     7, 65, 85, 50, ARRAY['t-risk-div']),
  ('t-digital',      14, 'Digital Finance, UPI Safety & Scam Defence',     'Digital Finance & Safety', 7, 45, 65, 30, ARRAY['t-banking'])
ON CONFLICT (topic_id) DO UPDATE SET
  topic_order = EXCLUDED.topic_order,
  title = EXCLUDED.title,
  short_title = EXCLUDED.short_title,
  lesson_step_count = EXCLUDED.lesson_step_count,
  xp_lesson = EXCLUDED.xp_lesson,
  xp_assessment = EXCLUDED.xp_assessment,
  xp_mastery_bonus = EXCLUDED.xp_mastery_bonus,
  prerequisite_topic_ids = EXCLUDED.prerequisite_topic_ids;

-- 2. Seed 4 Guided Decision Scenarios & 12 Options (Matches frontend/src/data/decisionScenarios.ts)
INSERT INTO public.decision_scenario_rules (
  scenario_id, scenario_order, title, required_topic_id, xp_reward
)
VALUES
  ('sc-stipend-budget',   1, 'Allocating Your First â‚¹20,000 Monthly Internship Stipend',                  't-budgeting',  40),
  ('sc-laptop-emergency', 2, 'Handling a Sudden â‚¹14,000 Laptop Failure Before Semester Exams',            't-saving',     40),
  ('sc-credit-card-due',  3, 'Evaluating a â‚¹12,000 Credit Card Bill & the "Minimum Due" Option',          't-interest',   45),
  ('sc-goal-horizon',     4, 'Matching â‚¹30,000 to a 9-Month Post-Graduation Relocation Goal',             't-inv-basics', 45)
ON CONFLICT (scenario_id) DO UPDATE SET
  scenario_order = EXCLUDED.scenario_order,
  title = EXCLUDED.title,
  required_topic_id = EXCLUDED.required_topic_id,
  xp_reward = EXCLUDED.xp_reward;

INSERT INTO public.decision_scenario_options (scenario_id, option_id, is_recommended)
VALUES
  ('sc-stipend-budget',   'opt-untracked',       false),
  ('sc-stipend-budget',   'opt-balanced-system', true),
  ('sc-stipend-budget',   'opt-illiquid-lock',   false),
  ('sc-laptop-emergency', 'opt-use-buffer',      true),
  ('sc-laptop-emergency', 'opt-instant-loan',    false),
  ('sc-laptop-emergency', 'opt-skip-essentials', false),
  ('sc-credit-card-due',  'opt-min-due',         false),
  ('sc-credit-card-due',  'opt-pay-full',        true),
  ('sc-credit-card-due',  'opt-cash-advance',    false),
  ('sc-goal-horizon',     'opt-social-tip',      false),
  ('sc-goal-horizon',     'opt-horizon-split',   true),
  ('sc-goal-horizon',     'opt-idle-checking',   false)
ON CONFLICT (scenario_id, option_id) DO UPDATE SET
  is_recommended = EXCLUDED.is_recommended;

-- 3. Attach Referential Integrity Foreign Keys to Rule Catalog (Idempotent)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_progress_topic_rules'
  ) THEN
    ALTER TABLE public.student_topic_progress
      ADD CONSTRAINT fk_progress_topic_rules
      FOREIGN KEY (topic_id) REFERENCES public.curriculum_topic_rules(topic_id) ON DELETE RESTRICT;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_assessment_topic_rules'
  ) THEN
    ALTER TABLE public.assessment_attempts
      ADD CONSTRAINT fk_assessment_topic_rules
      FOREIGN KEY (topic_id) REFERENCES public.curriculum_topic_rules(topic_id) ON DELETE RESTRICT;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_decision_attempt_option_rules'
  ) THEN
    ALTER TABLE public.decision_practice_attempts
      ADD CONSTRAINT fk_decision_attempt_option_rules
      FOREIGN KEY (scenario_id, chosen_option_id)
      REFERENCES public.decision_scenario_options(scenario_id, option_id) ON DELETE RESTRICT;
  END IF;
END $$;

-- 4. Seed B2B Demo Institution, 3 Learning Paths, Cohort 2026, Faculty & 8 Students
INSERT INTO public.institutions (id, name, short_code, department, license_status)
VALUES (
  'inst-fdc-01',
  'Finacate Demo College',
  'FDC',
  'School of Commerce, Economics & Technology',
  'Active Institutional Pilot'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.learning_paths (
  id, title, subtitle, description, target_audience, estimated_weeks, required_topic_ids, academy_ids, is_active
)
VALUES
  (
    'path-core',
    'Campus Financial Capability Core',
    'Foundations â†’ Personal Finance â†’ Banking â†’ Investing',
    'Recommended flagship curriculum for college cohorts. Guides learners from cash-flow habits and emergency funds into diversified long-term investing and digital safety.',
    'All Undergraduate Students (Semesters 1â€“6)',
    8,
    ARRAY['t-money','t-cashflow','t-budgeting','t-saving','t-emergency','t-banking','t-interest','t-inv-basics','t-stocks','t-mutual-funds','t-sips','t-risk-div','t-digital'],
    ARRAY['acad-foundations','acad-personal-finance','acad-banking','acad-investing','acad-digital'],
    true
  ),
  (
    'path-markets',
    'Foundations to Market & Trading Readiness',
    'Complete 6-Academy Progression including Trading Discipline',
    'Comprehensive pathway for commerce, economics, and finance clubs. Enforces strict saving, risk, and diversification prerequisites before unlocking Trading Fundamentals.',
    'Commerce, Economics & Finance Electives',
    10,
    ARRAY['t-money','t-cashflow','t-budgeting','t-saving','t-emergency','t-banking','t-interest','t-inv-basics','t-stocks','t-mutual-funds','t-sips','t-risk-div','t-trading','t-digital'],
    ARRAY['acad-foundations','acad-personal-finance','acad-banking','acad-investing','acad-trading','acad-digital'],
    true
  ),
  (
    'path-essentials',
    'First-Year Money, Banking & Digital Safety',
    'Foundations â†’ Budgeting â†’ Emergency Buffer â†’ Scam Defence',
    'Focused starter programme for incoming first-year students managing allowances, UPI payments, bank accounts, and starter savings.',
    'First-Year Orientation Cohorts',
    5,
    ARRAY['t-money','t-cashflow','t-budgeting','t-saving','t-emergency','t-banking','t-interest','t-digital'],
    ARRAY['acad-foundations','acad-personal-finance','acad-banking','acad-digital'],
    true
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.cohorts (id, institution_id, name, academic_year, assigned_path_id)
VALUES (
  'cohort-fdc-2026',
  'inst-fdc-01',
  'Cohort 2026 â€” Undergraduate Financial Capability',
  '2026â€“27',
  'path-core'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.educators (institution_id, email, full_name, role_title)
VALUES (
  'inst-fdc-01',
  'faculty@demo.finacate.edu',
  'Dr. Meera Krishnan',
  'Faculty Coordinator â€” Financial Literacy Cell'
)
ON CONFLICT (email) DO NOTHING;

INSERT INTO public.students (
  id, institution_id, cohort_id, student_code, full_name, first_name, email,
  program, semester, year_label, avatar_initials, xp, streak_days,
  joined_label, last_active_label, status_label, weak_topics
)
VALUES
  ('stu-alex', 'inst-fdc-01', 'cohort-fdc-2026', 'FDC-2026-104', 'Alex Mathew', 'Alex', 'alex.mathew@demo.finacate.edu', 'B.Com (Hons.) â€” Finance & Analytics', 'Semester 4 Â· Year 2', 'Year 2', 'AM', 685, 6, 'Oct 2026', 'Today', 'On Track', ARRAY['Budgeting Systems (75%)', 'Banking & Deposits (75%)']),
  ('stu-2', 'inst-fdc-01', 'cohort-fdc-2026', 'FDC-2026-108', 'Priya Nair', 'Priya', 'priya.nair@demo.finacate.edu', 'B.Sc. Economics', 'Semester 4 Â· Year 2', 'Year 2', 'PN', 1140, 12, 'Oct 2026', 'Today', 'Strong Progress', ARRAY[]::text[]),
  ('stu-3', 'inst-fdc-01', 'cohort-fdc-2026', 'FDC-2026-112', 'Rohan Deshmukh', 'Rohan', 'rohan.deshmukh@demo.finacate.edu', 'BBA Management', 'Semester 2 Â· Year 1', 'Year 1', 'RD', 210, 0, 'Oct 2026', '6 days ago', 'Needs Attention', ARRAY['Income vs Expenses (50%)', 'Budgeting Systems']),
  ('stu-4', 'inst-fdc-01', 'cohort-fdc-2026', 'FDC-2026-119', 'Ananya Iyer', 'Ananya', 'ananya.iyer@demo.finacate.edu', 'B.Tech CS', 'Semester 6 Â· Year 3', 'Year 3', 'AI', 960, 9, 'Oct 2026', 'Yesterday', 'Strong Progress', ARRAY['Interest & Borrowing (75%)']),
  ('stu-5', 'inst-fdc-01', 'cohort-fdc-2026', 'FDC-2026-125', 'Kabir Mehta', 'Kabir', 'kabir.mehta@demo.finacate.edu', 'B.Com (Hons.)', 'Semester 4 Â· Year 2', 'Year 2', 'KM', 340, 1, 'Oct 2026', '4 days ago', 'Needs Attention', ARRAY['Budgeting Systems (50%)', 'Emergency Funds']),
  ('stu-6', 'inst-fdc-01', 'cohort-fdc-2026', 'FDC-2026-131', 'Sneha Kulkarni', 'Sneha', 'sneha.kulkarni@demo.finacate.edu', 'B.A. Economics', 'Semester 4 Â· Year 2', 'Year 2', 'SK', 740, 4, 'Oct 2026', 'Today', 'On Track', ARRAY['Interest & Borrowing (75%)']),
  ('stu-7', 'inst-fdc-01', 'cohort-fdc-2026', 'FDC-2026-138', 'Vikram Rao', 'Vikram', 'vikram.rao@demo.finacate.edu', 'BBA Finance', 'Semester 6 Â· Year 3', 'Year 3', 'VR', 1420, 15, 'Oct 2026', 'Today', 'Strong Progress', ARRAY[]::text[]),
  ('stu-8', 'inst-fdc-01', 'cohort-fdc-2026', 'FDC-2026-144', 'Divya Menon', 'Divya', 'divya.menon@demo.finacate.edu', 'B.Sc. Data Science', 'Semester 2 Â· Year 1', 'Year 1', 'DM', 255, 0, 'Oct 2026', '5 days ago', 'Needs Attention', ARRAY['Understanding Money (50%)', 'Saving Habits'])
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_topic_progress (
  student_id, topic_id, lesson_started, current_step_index, lesson_completed,
  best_score_percent, last_score_percent, attempts_count, mastery
)
VALUES
  ('stu-alex', 't-money',        true,  6, true,  100, 100, 1, 'mastered'),
  ('stu-alex', 't-cashflow',     true,  6, true,  100, 100, 1, 'mastered'),
  ('stu-alex', 't-budgeting',    true,  6, true,   75,  75, 1, 'proficient'),
  ('stu-alex', 't-saving',       true,  6, true,  100, 100, 1, 'mastered'),
  ('stu-alex', 't-emergency',    true,  3, false, NULL, NULL, 0, 'introduced'),
  ('stu-alex', 't-banking',      true,  6, true,   75,  75, 1, 'proficient'),
  ('stu-alex', 't-interest',     false, 0, false, NULL, NULL, 0, 'not_started'),
  ('stu-alex', 't-inv-basics',   false, 0, false, NULL, NULL, 0, 'not_started'),
  ('stu-alex', 't-stocks',       false, 0, false, NULL, NULL, 0, 'not_started'),
  ('stu-alex', 't-mutual-funds', false, 0, false, NULL, NULL, 0, 'not_started'),
  ('stu-alex', 't-sips',         false, 0, false, NULL, NULL, 0, 'not_started'),
  ('stu-alex', 't-risk-div',     false, 0, false, NULL, NULL, 0, 'not_started'),
  ('stu-alex', 't-trading',      false, 0, false, NULL, NULL, 0, 'not_started'),
  ('stu-alex', 't-digital',      false, 0, false, NULL, NULL, 0, 'not_started'),
  ('stu-2',    't-money',        true,  6, true,   95,  95, 1, 'mastered'),
  ('stu-2',    't-cashflow',     true,  6, true,   90,  90, 1, 'mastered'),
  ('stu-2',    't-budgeting',    true,  6, true,   92,  92, 1, 'mastered'),
  ('stu-2',    't-saving',       true,  6, true,   90,  90, 1, 'mastered'),
  ('stu-2',    't-emergency',    true,  6, true,   94,  94, 1, 'mastered'),
  ('stu-2',    't-banking',      true,  6, true,   88,  88, 1, 'mastered'),
  ('stu-2',    't-interest',     true,  6, true,   92,  92, 1, 'mastered'),
  ('stu-2',    't-inv-basics',   true,  6, true,   95,  95, 1, 'mastered'),
  ('stu-2',    't-digital',      true,  6, true,   82,  82, 1, 'proficient'),
  ('stu-3',    't-money',        true,  6, true,   60,  60, 1, 'proficient'),
  ('stu-3',    't-cashflow',     true,  6, true,   50,  50, 1, 'learning'),
  ('stu-4',    't-money',        true,  6, true,   90,  90, 1, 'mastered'),
  ('stu-4',    't-cashflow',     true,  6, true,   92,  92, 1, 'mastered'),
  ('stu-4',    't-budgeting',    true,  6, true,   88,  88, 1, 'mastered'),
  ('stu-4',    't-saving',       true,  6, true,   90,  90, 1, 'mastered'),
  ('stu-4',    't-emergency',    true,  6, true,   88,  88, 1, 'mastered'),
  ('stu-4',    't-banking',      true,  6, true,   90,  90, 1, 'mastered'),
  ('stu-4',    't-interest',     true,  6, true,   75,  75, 1, 'proficient'),
  ('stu-4',    't-digital',      true,  6, true,   91,  91, 1, 'mastered'),
  ('stu-5',    't-money',        true,  6, true,   65,  65, 1, 'proficient'),
  ('stu-5',    't-cashflow',     true,  6, true,   60,  60, 1, 'proficient'),
  ('stu-5',    't-budgeting',    true,  6, true,   50,  50, 1, 'learning'),
  ('stu-6',    't-money',        true,  6, true,   88,  88, 1, 'mastered'),
  ('stu-6',    't-cashflow',     true,  6, true,   86,  86, 1, 'mastered'),
  ('stu-6',    't-budgeting',    true,  6, true,   80,  80, 1, 'proficient'),
  ('stu-6',    't-saving',       true,  6, true,   88,  88, 1, 'mastered'),
  ('stu-6',    't-banking',      true,  6, true,   82,  82, 1, 'proficient'),
  ('stu-6',    't-interest',     true,  6, true,   75,  75, 1, 'proficient'),
  ('stu-7',    't-money',        true,  6, true,   96,  96, 1, 'mastered'),
  ('stu-7',    't-cashflow',     true,  6, true,   94,  94, 1, 'mastered'),
  ('stu-7',    't-budgeting',    true,  6, true,   95,  95, 1, 'mastered'),
  ('stu-7',    't-saving',       true,  6, true,   92,  92, 1, 'mastered'),
  ('stu-7',    't-emergency',    true,  6, true,   94,  94, 1, 'mastered'),
  ('stu-7',    't-banking',      true,  6, true,   96,  96, 1, 'mastered'),
  ('stu-7',    't-interest',     true,  6, true,   92,  92, 1, 'mastered'),
  ('stu-7',    't-inv-basics',   true,  6, true,   95,  95, 1, 'mastered'),
  ('stu-7',    't-stocks',       true,  6, true,   90,  90, 1, 'mastered'),
  ('stu-7',    't-mutual-funds', true,  6, true,   92,  92, 1, 'mastered'),
  ('stu-7',    't-digital',      true,  6, true,   96,  96, 1, 'mastered'),
  ('stu-8',    't-money',        true,  6, true,   50,  50, 1, 'learning'),
  ('stu-8',    't-cashflow',     true,  6, true,   72,  72, 1, 'proficient')
ON CONFLICT (student_id, topic_id) DO NOTHING;

COMMIT;

