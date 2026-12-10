import type {
  CohortStudentRecord,
  DecisionScenarioRecord,
  MasteryState,
  TopicProgress,
} from '../types/finacate';

/**
 * Centralized Finacate API Client.
 * All backend communication flows through this module using VITE_API_BASE_URL.
 * Components must never hardcode localhost URLs or call Supabase service-role endpoints directly.
 */
export const API_BASE_URL = (
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ||
  'http://localhost:8000'
).replace(/\/+$/, '');

export interface BackendHealthStatus {
  status: 'ok';
  service: string;
  environment: string;
  supabase_configured: boolean;
  supabase_connected: boolean;
  supabase_state:
    | 'unconfigured'
    | 'connected_needs_migration'
    | 'connected_ready'
    | 'connection_error';
  missing_tables: string[];
  detail: string;
}

export interface ApiStudentProgressBundle {
  student: {
    id: string;
    student_code: string;
    full_name: string;
    first_name: string;
    email: string;
    institution_id: string;
    cohort_id: string;
    assigned_path_id: string;
    program: string;
    semester: string;
    avatar_initials: string;
    xp: number;
    streak_days: number;
    joined_label: string;
  };
  topic_progress: Record<
    string,
    {
      topic_id: string;
      lesson_started: boolean;
      current_step_index: number;
      lesson_completed: boolean;
      best_score_percent: number | null;
      last_score_percent: number | null;
      attempts_count: number;
      mastery: MasteryState;
      unlocked: boolean;
    }
  >;
  completed_scenarios: Record<
    string,
    {
      scenario_id: string;
      chosen_option_id: string;
      is_recommended: boolean;
      xp_awarded: number;
    }
  >;
}

export interface ApiCohortDashboard {
  cohort_id: string;
  cohort_name: string;
  academic_year: string;
  institution_id: string;
  institution_name: string;
  assigned_path_id: string;
  students: {
    id: string;
    name: string;
    student_code: string;
    program: string;
    year_label: string;
    assigned_path_id: string;
    lessons_completed: number;
    total_lessons: number;
    topics_mastered: number;
    avg_assessment_score: number;
    xp: number;
    streak_days: number;
    last_active: string;
    status: 'Strong Progress' | 'On Track' | 'Needs Attention';
    weak_topics: string[];
  }[];
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    throw new Error(`API ${response.status} on ${path}`);
  }
  return (await response.json()) as T;
}

export function fetchBackendHealth(): Promise<BackendHealthStatus> {
  return requestJson<BackendHealthStatus>('/health');
}

export function fetchStudentProgressBundle(
  studentId: string
): Promise<ApiStudentProgressBundle> {
  return requestJson<ApiStudentProgressBundle>(
    `/api/students/${encodeURIComponent(studentId)}/progress`
  );
}

export function postLessonStep(
  studentId: string,
  topicId: string,
  stepIndex: number
): Promise<unknown> {
  return requestJson(
    `/api/students/${encodeURIComponent(studentId)}/lessons/${encodeURIComponent(topicId)}/step`,
    {
      method: 'POST',
      body: JSON.stringify({ step_index: stepIndex }),
    }
  );
}

export function postLessonCompletion(
  studentId: string,
  topicId: string
): Promise<unknown> {
  return requestJson(
    `/api/students/${encodeURIComponent(studentId)}/lessons/${encodeURIComponent(topicId)}/complete`,
    { method: 'POST' }
  );
}

export function postAssessmentAttempt(
  studentId: string,
  payload: {
    topic_id: string;
    correct_count: number;
    total_questions: number;
  }
): Promise<unknown> {
  return requestJson(
    `/api/students/${encodeURIComponent(studentId)}/assessments`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export function postDecisionScenarioAttempt(
  studentId: string,
  payload: {
    scenario_id: string;
    chosen_option_id: string;
  }
): Promise<unknown> {
  return requestJson(
    `/api/students/${encodeURIComponent(studentId)}/decision-practice`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export function fetchCohortDashboard(
  cohortId = 'cohort-fdc-2026'
): Promise<ApiCohortDashboard> {
  return requestJson<ApiCohortDashboard>(
    `/api/educator/cohorts/${encodeURIComponent(cohortId)}`
  );
}

export function patchCohortLearningPath(
  cohortId: string,
  learningPathId: string
): Promise<ApiCohortDashboard> {
  return requestJson<ApiCohortDashboard>(
    `/api/educator/cohorts/${encodeURIComponent(cohortId)}/learning-path`,
    {
      method: 'PATCH',
      body: JSON.stringify({ learning_path_id: learningPathId }),
    }
  );
}

export function mapApiBundleToFrontendFields(
  bundle: ApiStudentProgressBundle,
  existingTopicProgress: Record<string, TopicProgress>
): {
  topicProgress: Record<string, TopicProgress>;
  completedScenarios: Record<string, DecisionScenarioRecord>;
} {
  const nextProgress: Record<string, TopicProgress> = {
    ...existingTopicProgress,
  };
  for (const [tid, item] of Object.entries(bundle.topic_progress)) {
    nextProgress[tid] = {
      topicId: item.topic_id,
      lessonStarted: item.lesson_started,
      currentStepIndex: item.current_step_index,
      lessonCompleted: item.lesson_completed,
      bestScorePercent: item.best_score_percent,
      lastScorePercent: item.last_score_percent,
      attemptsCount: item.attempts_count,
      lastAttemptDate: existingTopicProgress[tid]?.lastAttemptDate ?? null,
      mastery: item.mastery,
    };
  }

  const nextScenarios: Record<string, DecisionScenarioRecord> = {};
  for (const [sid, sc] of Object.entries(bundle.completed_scenarios)) {
    nextScenarios[sid] = {
      scenarioId: sc.scenario_id,
      chosenOptionId: sc.chosen_option_id,
      isRecommended: sc.is_recommended,
      completedAt: 'Synced',
    };
  }

  return {
    topicProgress: nextProgress,
    completedScenarios: nextScenarios,
  };
}

export function mapApiCohortStudents(
  dashboard: ApiCohortDashboard
): CohortStudentRecord[] {
  return dashboard.students.map((s) => ({
    id: s.id,
    name: s.name,
    studentCode: s.student_code,
    program: s.program,
    yearLabel: s.year_label,
    assignedPathId: s.assigned_path_id,
    lessonsCompleted: s.lessons_completed,
    totalLessons: s.total_lessons,
    topicsMastered: s.topics_mastered,
    avgAssessmentScore: s.avg_assessment_score,
    xp: s.xp,
    streakDays: s.streak_days,
    lastActive: s.last_active,
    status: s.status,
    weakTopics: s.weak_topics,
  }));
}
