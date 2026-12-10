-- ============================================================================
-- Finacate MVP (Vercel + Supabase Only) — Migration 2026121001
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
