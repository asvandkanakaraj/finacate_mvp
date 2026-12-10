-- ============================================================================
-- Finacate MVP (Vercel + Supabase Only) — Migration 2026121002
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
