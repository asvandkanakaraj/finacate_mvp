-- ============================================================================
-- Finacate MVP — Migration 001: Core 8-Table Financial Literacy Schema + RLS
-- Target Database: Supabase PostgreSQL (public schema)
-- Safety: Uses CREATE TABLE IF NOT EXISTS (never DROP TABLE or TRUNCATE).
-- Static Curriculum Policy: The 6 Academies, 14 Topics, 98 Lesson Steps, and
-- 56 Assessment Questions remain static application content in code rather
-- than duplicating static curriculum copy across extra database tables.
-- ============================================================================

-- 1. Institutions (B2B College / University Customers)
CREATE TABLE IF NOT EXISTS public.institutions (
  id text PRIMARY KEY,
  name text NOT NULL,
  short_code text NOT NULL UNIQUE,
  department text NOT NULL DEFAULT '',
  license_status text NOT NULL DEFAULT 'Active Institutional Pilot',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Learning Paths (Assignable Cohort Pathways referencing static Topic IDs)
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

-- 3. Cohorts (Student batches within an Institution)
CREATE TABLE IF NOT EXISTS public.cohorts (
  id text PRIMARY KEY,
  institution_id text NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
  name text NOT NULL,
  academic_year text NOT NULL,
  assigned_path_id text NOT NULL REFERENCES public.learning_paths(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (institution_id, name, academic_year)
);

-- 4. Educators (Institutional Faculty & Cohort Coordinators)
CREATE TABLE IF NOT EXISTS public.educators (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id uuid UNIQUE,
  institution_id text NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
  email text NOT NULL UNIQUE,
  full_name text NOT NULL,
  role_title text NOT NULL DEFAULT 'Faculty Coordinator',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Students (Enrolled Campus Learners)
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

-- 6. Student Topic Progress (Per-topic lesson & non-downgrading mastery record)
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

-- 7. Assessment Attempts (Immutable comprehension quiz submission history)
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

-- 8. Decision Practice Attempts (Guided Financial Decision Scenario evaluations)
CREATE TABLE IF NOT EXISTS public.decision_practice_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id text NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  scenario_id text NOT NULL,
  chosen_option_id text NOT NULL,
  is_recommended boolean NOT NULL,
  xp_awarded integer NOT NULL DEFAULT 0 CHECK (xp_awarded >= 0),
  submitted_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes for common dashboard & profile lookups
CREATE INDEX IF NOT EXISTS idx_students_cohort_id ON public.students(cohort_id);
CREATE INDEX IF NOT EXISTS idx_progress_student_id ON public.student_topic_progress(student_id);
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_student ON public.assessment_attempts(student_id, submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_decision_attempts_student ON public.decision_practice_attempts(student_id, submitted_at DESC);

-- ============================================================================
-- Row Level Security (RLS)
-- Enabling RLS blocks all anonymous (anon) public reads/writes by default.
-- FastAPI uses SUPABASE_SERVICE_ROLE_KEY server-side for validated writes.
-- ============================================================================

ALTER TABLE public.institutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_paths ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cohorts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.educators ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_topic_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.decision_practice_attempts ENABLE ROW LEVEL SECURITY;

-- Learning paths are readable by signed-in campus users (never anonymous public)
DROP POLICY IF EXISTS "Authenticated users can view learning paths" ON public.learning_paths;
CREATE POLICY "Authenticated users can view learning paths"
  ON public.learning_paths
  FOR SELECT
  TO authenticated
  USING (true);

-- Institutions: readable by enrolled students or educators of that institution
DROP POLICY IF EXISTS "Campus members can view their institution" ON public.institutions;
CREATE POLICY "Campus members can view their institution"
  ON public.institutions
  FOR SELECT
  TO authenticated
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

-- Cohorts: readable by enrolled students or institution educators; updatable by institution educators
DROP POLICY IF EXISTS "Campus members can view cohorts" ON public.cohorts;
CREATE POLICY "Campus members can view cohorts"
  ON public.cohorts
  FOR SELECT
  TO authenticated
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
  ON public.cohorts
  FOR UPDATE
  TO authenticated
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

-- Educators: can view own profile
DROP POLICY IF EXISTS "Educators can view own record" ON public.educators;
CREATE POLICY "Educators can view own record"
  ON public.educators
  FOR SELECT
  TO authenticated
  USING (auth_user_id = auth.uid());

-- Students: student can view own profile; institution educators can view cohort students
DROP POLICY IF EXISTS "Students view self or educators view institution students" ON public.students;
CREATE POLICY "Students view self or educators view institution students"
  ON public.students
  FOR SELECT
  TO authenticated
  USING (
    auth_user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.educators e
      WHERE e.institution_id = students.institution_id AND e.auth_user_id = auth.uid()
    )
  );

-- Student Topic Progress: readable by the owning student or their institution's educators
DROP POLICY IF EXISTS "View own or institution student topic progress" ON public.student_topic_progress;
CREATE POLICY "View own or institution student topic progress"
  ON public.student_topic_progress
  FOR SELECT
  TO authenticated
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

-- Assessment Attempts: readable by the owning student or their institution's educators
DROP POLICY IF EXISTS "View own or institution assessment attempts" ON public.assessment_attempts;
CREATE POLICY "View own or institution assessment attempts"
  ON public.assessment_attempts
  FOR SELECT
  TO authenticated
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

-- Decision Practice Attempts: readable by the owning student or their institution's educators
DROP POLICY IF EXISTS "View own or institution decision attempts" ON public.decision_practice_attempts;
CREATE POLICY "View own or institution decision attempts"
  ON public.decision_practice_attempts
  FOR SELECT
  TO authenticated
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
