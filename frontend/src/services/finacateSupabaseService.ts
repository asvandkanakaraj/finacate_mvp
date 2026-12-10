import type {
  AppState,
  CohortStudentRecord,
  DecisionScenarioRecord,
  MasteryState,
  TopicProgress,
  UserRole,
} from '../types/finacate';
import { ALL_TOPICS, LEARNING_PATHS } from '../data/curriculum';
import {
  getSupabaseClient,
  hasFrontendKeySecurityViolation,
  isSupabaseConfigured,
} from '../lib/supabaseClient';

export type SupabaseConnectionState =
  | 'unconfigured'
  | 'security_error'
  | 'connected_needs_migration'
  | 'connected_ready'
  | 'authenticated_cloud'
  | 'connection_error';

export interface SupabaseConnectionStatus {
  configured: boolean;
  schemaReady: boolean;
  authenticated: boolean;
  authEmail: string | null;
  state: SupabaseConnectionState;
  detail: string;
}

export interface ResolvedCampusMember {
  authorized: boolean;
  role: Exclude<UserRole, null> | null;
  member_id?: string;
  institution_id?: string;
  cohort_id?: string;
  display_name?: string;
  detail?: string;
}

export interface HydratedStudentCloudData {
  profile: AppState['studentProfile'];
  institutionId: string;
  cohortId: string;
  assignedPathId: string;
  xp: number;
  streakDays: number;
  topicProgress: Record<string, TopicProgress>;
  completedScenarios: Record<string, DecisionScenarioRecord>;
}

export interface HydratedEducatorCloudData {
  institutionId: string;
  cohortId: string;
  assignedPathId: string;
  cohortStudents: CohortStudentRecord[];
}

/**
 * Probes Supabase connectivity and verifies that the Finacate SQL migrations
 * (`2026121001..2026121003`) have been executed in the project.
 */
export async function probeSupabaseHealth(): Promise<
  Omit<SupabaseConnectionStatus, 'authenticated' | 'authEmail'>
> {
  if (hasFrontendKeySecurityViolation()) {
    return {
      configured: false,
      schemaReady: false,
      state: 'security_error',
      detail:
        'Blocked privileged secret/service_role key in VITE_SUPABASE_PUBLISHABLE_KEY. Use only your public publishable key in frontend/.env.',
    };
  }

  const supabase = getSupabaseClient();
  if (!supabase || !isSupabaseConfigured()) {
    return {
      configured: false,
      schemaReady: false,
      state: 'unconfigured',
      detail:
        'Running in Local Demo Mode. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to frontend/.env for Supabase Cloud sync.',
    };
  }

  try {
    const { data, error } = await supabase.rpc('finacate_health_status');
    if (error) {
      const msg = error.message || '';
      const isMissingRpc =
        error.code === 'PGRST202' ||
        error.code === '42883' ||
        /finacate_health_status|Could not find the function|relation .* does not exist/i.test(
          msg
        );

      if (isMissingRpc) {
        return {
          configured: true,
          schemaReady: false,
          state: 'connected_needs_migration',
          detail:
            'Reached Supabase project, but Finacate SQL migrations are not applied yet. Run supabase/migrations/ALL_IN_ONE_SUPABASE_MIGRATION.sql in Supabase SQL Editor.',
        };
      }

      return {
        configured: true,
        schemaReady: false,
        state: 'connection_error',
        detail: `Supabase error: ${msg}`,
      };
    }

    const payload = (data ?? {}) as {
      schema_ready?: boolean;
      topic_rules_seeded?: boolean;
    };

    if (payload.schema_ready && payload.topic_rules_seeded) {
      return {
        configured: true,
        schemaReady: true,
        state: 'connected_ready',
        detail:
          'Connected to Supabase Cloud (RLS & PostgreSQL progression functions active). Sign in with a campus account to persist progress.',
      };
    }

    return {
      configured: true,
      schemaReady: false,
      state: 'connected_needs_migration',
      detail:
        'Supabase schema exists, but seed rules are incomplete. Run 2026121003_seed_catalog_and_demo_cohort.sql.',
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Network failure';
    return {
      configured: true,
      schemaReady: false,
      state: 'connection_error',
      detail: `Unable to reach Supabase: ${msg}`,
    };
  }
}

/**
 * Signs in via Supabase Auth and resolves the user's institutional role
 * (`student` or `educator`) strictly on the database side via `auth.uid()`.
 * Never trusts a client-supplied role or institution ID.
 */
export async function signInCampusMemberWithPassword(
  email: string,
  password: string
): Promise<{
  ok: boolean;
  role: Exclude<UserRole, null> | null;
  authEmail: string | null;
  cohortId: string | null;
  errorMessage?: string;
}> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      role: null,
      authEmail: null,
      cohortId: null,
      errorMessage:
        'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY first.',
    };
  }

  const { data: authData, error: authError } =
    await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

  if (authError || !authData.user) {
    return {
      ok: false,
      role: null,
      authEmail: null,
      cohortId: null,
      errorMessage:
        authError?.message ?? 'Invalid institutional email or password.',
    };
  }

  const resolved = await resolveCurrentSessionMember();
  if (!resolved.ok || !resolved.role) {
    await supabase.auth.signOut();
    return {
      ok: false,
      role: null,
      authEmail: null,
      cohortId: null,
      errorMessage:
        resolved.errorMessage ??
        'This account is not enrolled in an active Finacate partner institution.',
    };
  }

  return {
    ok: true,
    role: resolved.role,
    authEmail: authData.user.email ?? email.trim(),
    cohortId: resolved.cohortId,
  };
}

export async function resolveCurrentSessionMember(): Promise<{
  ok: boolean;
  role: Exclude<UserRole, null> | null;
  authEmail: string | null;
  cohortId: string | null;
  errorMessage?: string;
}> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { ok: false, role: null, authEmail: null, cohortId: null };
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.user) {
    return { ok: false, role: null, authEmail: null, cohortId: null };
  }

  const { data, error } = await supabase.rpc('resolve_authenticated_member');
  if (error) {
    return {
      ok: false,
      role: null,
      authEmail: session.user.email ?? null,
      cohortId: null,
      errorMessage: error.message,
    };
  }

  const member = (data ?? {}) as ResolvedCampusMember;
  if (!member.authorized || (member.role !== 'student' && member.role !== 'educator')) {
    return {
      ok: false,
      role: null,
      authEmail: session.user.email ?? null,
      cohortId: null,
      errorMessage:
        member.detail ??
        'This account is not enrolled in an active Finacate partner institution.',
    };
  }

  return {
    ok: true,
    role: member.role,
    authEmail: session.user.email ?? null,
    cohortId: member.cohort_id ?? 'cohort-fdc-2026',
  };
}

export async function signOutSupabaseSession(): Promise<void> {
  const supabase = getSupabaseClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
}

/**
 * Loads the authenticated student's own profile, cohort pathway, 14-topic progress,
 * and decision practice history directly via RLS-enforced Supabase queries.
 */
export async function loadAuthenticatedStudentData(
  baselineProgress: Record<string, TopicProgress>
): Promise<HydratedStudentCloudData> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }

  const { data: studentRow, error: stuErr } = await supabase
    .from('students')
    .select(
      'id, institution_id, cohort_id, student_code, full_name, first_name, email, program, semester, avatar_initials, xp, streak_days, joined_label'
    )
    .maybeSingle();

  if (stuErr || !studentRow) {
    throw new Error(stuErr?.message ?? 'Authenticated student profile not found.');
  }

  const { data: cohortRow } = await supabase
    .from('cohorts')
    .select('id, assigned_path_id')
    .eq('id', studentRow.cohort_id)
    .maybeSingle();

  const { data: progressRows, error: progErr } = await supabase
    .from('student_topic_progress')
    .select(
      'topic_id, lesson_started, current_step_index, lesson_completed, best_score_percent, last_score_percent, attempts_count, last_attempt_at, mastery'
    );

  if (progErr) {
    throw new Error(progErr.message);
  }

  const mergedProgress: Record<string, TopicProgress> = {};
  for (const topic of ALL_TOPICS) {
    mergedProgress[topic.id] = {
      topicId: topic.id,
      lessonStarted: false,
      currentStepIndex: 0,
      lessonCompleted: false,
      bestScorePercent: null,
      lastScorePercent: null,
      attemptsCount: 0,
      lastAttemptDate: baselineProgress[topic.id]?.lastAttemptDate ?? null,
      mastery: 'not_started',
    };
  }

  for (const row of progressRows ?? []) {
    mergedProgress[row.topic_id] = {
      topicId: row.topic_id,
      lessonStarted: Boolean(row.lesson_started),
      currentStepIndex: Number(row.current_step_index ?? 0),
      lessonCompleted: Boolean(row.lesson_completed),
      bestScorePercent:
        row.best_score_percent !== null && row.best_score_percent !== undefined
          ? Number(row.best_score_percent)
          : null,
      lastScorePercent:
        row.last_score_percent !== null && row.last_score_percent !== undefined
          ? Number(row.last_score_percent)
          : null,
      attemptsCount: Number(row.attempts_count ?? 0),
      lastAttemptDate: row.last_attempt_at
        ? new Date(row.last_attempt_at as string).toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })
        : null,
      mastery: (row.mastery as MasteryState) ?? 'not_started',
    };
  }

  const { data: decisionRows, error: decErr } = await supabase
    .from('decision_practice_attempts')
    .select('scenario_id, chosen_option_id, is_recommended, submitted_at')
    .order('submitted_at', { ascending: true });

  if (decErr) {
    throw new Error(decErr.message);
  }

  const completedScenarios: Record<string, DecisionScenarioRecord> = {};
  for (const row of decisionRows ?? []) {
    const sid = row.scenario_id as string;
    const prior = completedScenarios[sid];
    completedScenarios[sid] = {
      scenarioId: sid,
      chosenOptionId: row.chosen_option_id as string,
      isRecommended: Boolean(prior?.isRecommended || row.is_recommended),
      completedAt: row.submitted_at
        ? new Date(row.submitted_at as string).toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })
        : 'Synced',
    };
  }

  return {
    profile: {
      id: studentRow.id as string,
      name: studentRow.full_name as string,
      firstName: studentRow.first_name as string,
      email: studentRow.email as string,
      studentCode: studentRow.student_code as string,
      program: (studentRow.program as string) ?? '',
      semester: (studentRow.semester as string) ?? '',
      avatarInitials: (studentRow.avatar_initials as string) ?? 'ST',
      joinedDate: (studentRow.joined_label as string) ?? '',
    },
    institutionId: studentRow.institution_id as string,
    cohortId: studentRow.cohort_id as string,
    assignedPathId: (cohortRow?.assigned_path_id as string) ?? 'path-core',
    xp: Number(studentRow.xp ?? 0),
    streakDays: Number(studentRow.streak_days ?? 0),
    topicProgress: mergedProgress,
    completedScenarios,
  };
}

/**
 * Loads the authenticated educator's institution cohort & student roster via RLS.
 */
export async function loadAuthenticatedEducatorData(
  preferredCohortId?: string | null
): Promise<HydratedEducatorCloudData> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }

  const { data: cohorts, error: cohErr } = await supabase
    .from('cohorts')
    .select('id, institution_id, name, academic_year, assigned_path_id')
    .order('created_at', { ascending: true });

  if (cohErr || !cohorts || cohorts.length === 0) {
    throw new Error(cohErr?.message ?? 'No authorized cohorts found for educator.');
  }

  const activeCohort =
    cohorts.find((c) => c.id === preferredCohortId) ?? cohorts[0];
  const assignedPathId = (activeCohort.assigned_path_id as string) ?? 'path-core';
  const activePath =
    LEARNING_PATHS.find((lp) => lp.id === assignedPathId) ?? LEARNING_PATHS[0];
  const totalLessons = activePath.requiredTopicIds.length;

  const { data: students, error: stuErr } = await supabase
    .from('students')
    .select(
      'id, full_name, student_code, program, year_label, xp, streak_days, last_active_label, status_label, weak_topics'
    )
    .eq('cohort_id', activeCohort.id)
    .order('student_code', { ascending: true });

  if (stuErr) {
    throw new Error(stuErr.message);
  }

  const { data: progressRows, error: progErr } = await supabase
    .from('student_topic_progress')
    .select('student_id, lesson_completed, best_score_percent, mastery');

  if (progErr) {
    throw new Error(progErr.message);
  }

  const progByStudent = new Map<
    string,
    { lesson_completed: boolean; best_score_percent: number | null; mastery: string }[]
  >();
  for (const row of progressRows ?? []) {
    const sid = row.student_id as string;
    const list = progByStudent.get(sid) ?? [];
    list.push({
      lesson_completed: Boolean(row.lesson_completed),
      best_score_percent:
        row.best_score_percent !== null && row.best_score_percent !== undefined
          ? Number(row.best_score_percent)
          : null,
      mastery: (row.mastery as string) ?? 'not_started',
    });
    progByStudent.set(sid, list);
  }

  const cohortStudents: CohortStudentRecord[] = (students ?? []).map((s) => {
    const pList = progByStudent.get(s.id as string) ?? [];
    const lessonsCompleted = pList.filter((p) => p.lesson_completed).length;
    const topicsMastered = pList.filter((p) => p.mastery === 'mastered').length;
    const scored = pList
      .map((p) => p.best_score_percent)
      .filter((v): v is number => v !== null);
    const avgAssessmentScore =
      scored.length > 0
        ? Math.round(scored.reduce((a, b) => a + b, 0) / scored.length)
        : 0;

    return {
      id: s.id as string,
      name: s.full_name as string,
      studentCode: s.student_code as string,
      program: (s.program as string) ?? '',
      yearLabel: (s.year_label as string) ?? '',
      assignedPathId,
      lessonsCompleted,
      totalLessons,
      topicsMastered,
      avgAssessmentScore,
      xp: Number(s.xp ?? 0),
      streakDays: Number(s.streak_days ?? 0),
      lastActive: (s.last_active_label as string) ?? 'Today',
      status:
        (s.status_label as
          | 'Strong Progress'
          | 'On Track'
          | 'Needs Attention') ?? 'On Track',
      weakTopics: Array.isArray(s.weak_topics) ? (s.weak_topics as string[]) : [],
    };
  });

  return {
    institutionId: activeCohort.institution_id as string,
    cohortId: activeCohort.id as string,
    assignedPathId,
    cohortStudents,
  };
}

export async function syncLessonStepToSupabase(
  topicId: string,
  stepIndex: number
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  const { error } = await supabase.rpc('record_lesson_step', {
    p_topic_id: topicId,
    p_step_index: stepIndex,
  });
  if (error) throw new Error(error.message);
}

export async function syncLessonCompletionToSupabase(
  topicId: string
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  const { error } = await supabase.rpc('complete_student_lesson', {
    p_topic_id: topicId,
  });
  if (error) throw new Error(error.message);
}

/**
 * Prefers server-side answer-key grading via the `submit-assessment` Supabase
 * Edge Function when answersMap is supplied and the Edge Function is deployed;
 * gracefully falls back to the `submit_topic_assessment` PostgreSQL RPC if the
 * Edge Function has not been deployed yet.
 */
export async function syncAssessmentToSupabase(params: {
  topicId: string;
  correctCount: number;
  totalQuestions: number;
  answersByQuestionId?: Record<string, number>;
}): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  if (
    params.answersByQuestionId &&
    Object.keys(params.answersByQuestionId).length > 0
  ) {
    try {
      const { error: fnError } = await supabase.functions.invoke(
        'submit-assessment',
        {
          body: {
            topicId: params.topicId,
            answers: params.answersByQuestionId,
          },
        }
      );
      if (!fnError) {
        return;
      }
    } catch {
      // Edge Function not deployed yet -> fall through to transactional Postgres RPC
    }
  }

  const { error } = await supabase.rpc('submit_topic_assessment', {
    p_topic_id: params.topicId,
    p_correct_count: params.correctCount,
    p_total_questions: params.totalQuestions,
  });
  if (error) throw new Error(error.message);
}

export async function syncDecisionScenarioToSupabase(
  scenarioId: string,
  chosenOptionId: string
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  const { error } = await supabase.rpc('submit_decision_scenario', {
    p_scenario_id: scenarioId,
    p_chosen_option_id: chosenOptionId,
  });
  if (error) throw new Error(error.message);
}

export async function syncCohortPathAssignmentToSupabase(
  cohortId: string,
  learningPathId: string
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  const { error } = await supabase.rpc('assign_cohort_learning_path', {
    p_cohort_id: cohortId,
    p_learning_path_id: learningPathId,
  });
  if (error) throw new Error(error.message);
}
