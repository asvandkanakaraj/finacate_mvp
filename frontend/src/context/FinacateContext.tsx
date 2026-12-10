import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AppState,
  MasteryState,
  Topic,
  TopicProgress,
  TopicStatus,
  UserRole,
} from '../types/finacate';
import { ALL_TOPICS, LEARNING_PATHS, TOPIC_MAP } from '../data/curriculum';
import { DECISION_SCENARIOS } from '../data/decisionScenarios';
import { buildInitialDemoState } from '../data/initialState';
import {
  checkTopicChainComprehension,
  collectMissingPrerequisiteChain,
  computeStudentLevelInfo,
  computeUnlockedMap,
  getTopicStatusFromProgress,
  isProficientReviewEligible,
  resolveNonDowngradingMastery,
  resolveReviewCandidateTopic,
} from '../domain/learningRules';
import {
  fetchBackendHealth,
  fetchCohortDashboard,
  fetchStudentProgressBundle,
  mapApiBundleToFrontendFields,
  mapApiCohortStudents,
  patchCohortLearningPath,
  postAssessmentAttempt,
  postDecisionScenarioAttempt,
  postLessonCompletion,
  postLessonStep,
} from '../services/apiClient';

const STORAGE_KEY = 'finacate_mvp_state_v2';

export interface BackendConnectionInfo {
  apiReachable: boolean;
  supabaseConfigured: boolean;
  supabaseConnected: boolean;
  mode: 'local_demo' | 'api_demo_mode' | 'supabase_live';
  detail: string;
}

function formatTodayLabel(): string {
  return new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export interface FinacateContextValue {
  state: AppState;
  backendConnection: BackendConnectionInfo;
  loginAs: (role: Exclude<UserRole, null>) => void;
  logout: () => void;
  resetDemoData: () => void;

  // Derived curriculum & progression helpers
  getTopicStatus: (topicId: string) => TopicStatus;
  isTopicUnlocked: (topicId: string) => boolean;
  hasTopicComprehension: (topicId: string) => boolean;
  getMissingPrerequisiteTopics: (topicId: string) => Topic[];
  recommendedNextTopic: Topic;
  unfinishedTopic: Topic | null;
  reviewCandidateTopic: Topic | null;
  studentLevelInfo: {
    level: number;
    title: string;
    nextLevelXp: number;
    progressPercent: number;
  };

  // Learning & assessment actions
  startOrUpdateLessonStep: (topicId: string, stepIndex: number) => void;
  completeLesson: (topicId: string) => { xpEarned: number };
  submitAssessment: (
    topicId: string,
    correctCount: number,
    totalQuestions: number
  ) => {
    scorePercent: number;
    newMastery: MasteryState;
    xpEarned: number;
    unlockedTopicTitles: string[];
  };

  // Guided financial decision practice action
  submitDecisionScenario: (
    scenarioId: string,
    optionId: string
  ) => { ok: boolean; xpEarned: number; isRecommended: boolean };

  // Educator cohort action
  assignLearningPathToCohort: (pathId: string) => void;
}

const FinacateContext = createContext<FinacateContextValue | null>(null);

function syncAlexIntoCohort(next: AppState): AppState {
  const path =
    LEARNING_PATHS.find((p) => p.id === next.assignedPathId) ?? LEARNING_PATHS[0];
  const progressList = Object.values(next.topicProgress);
  const completedLessonsCount = progressList.filter((p) => p.lessonCompleted).length;
  const masteredCount = progressList.filter((p) => p.mastery === 'mastered').length;
  const scored = progressList.filter((p) => p.bestScorePercent !== null);
  const avgScore =
    scored.length > 0
      ? Math.round(
          scored.reduce((acc, p) => acc + (p.bestScorePercent ?? 0), 0) /
            scored.length
        )
      : 0;
  const weakList = progressList
    .filter((p) => p.bestScorePercent !== null && (p.bestScorePercent ?? 0) < 85)
    .map(
      (p) => `${TOPIC_MAP[p.topicId]?.shortTitle ?? p.topicId} (${p.bestScorePercent}%)`
    );

  const status: 'Strong Progress' | 'On Track' | 'Needs Attention' =
    completedLessonsCount >= 8 && avgScore >= 85
      ? 'Strong Progress'
      : avgScore >= 65
      ? 'On Track'
      : 'Needs Attention';

  return {
    ...next,
    cohortStudents: next.cohortStudents.map((stu) =>
      stu.id === 'stu-alex'
        ? {
            ...stu,
            assignedPathId: next.assignedPathId,
            lessonsCompleted: completedLessonsCount,
            totalLessons: path.requiredTopicIds.length,
            topicsMastered: masteredCount,
            avgAssessmentScore: avgScore,
            xp: next.xp,
            streakDays: next.streakDays,
            lastActive: 'Just now',
            status,
            weakTopics: weakList,
          }
        : stu
    ),
  };
}

function evaluateAchievements(state: AppState): AppState {
  const progressValues = Object.values(state.topicProgress);
  const completedLessons = progressValues.filter((p) => p.lessonCompleted).length;
  const passedQuizzes = progressValues.filter(
    (p) => (p.bestScorePercent ?? 0) >= 60
  ).length;
  const masteredCount = progressValues.filter(
    (p) => p.mastery === 'mastered'
  ).length;
  const foundationsMastered =
    state.topicProgress['t-money']?.mastery === 'mastered' &&
    state.topicProgress['t-cashflow']?.mastery === 'mastered';
  const personalFinDone =
    state.topicProgress['t-budgeting']?.lessonCompleted &&
    state.topicProgress['t-saving']?.lessonCompleted &&
    state.topicProgress['t-emergency']?.lessonCompleted;
  const soundScenarioCompleted = Object.values(state.completedScenarios).some(
    (rec) => rec.isRecommended
  );

  const today = formatTodayLabel();

  const updatedAchievements = state.achievements.map((ach) => {
    if (ach.unlocked) return ach;
    let shouldUnlock = false;
    if (ach.id === 'ach-first-lesson' && completedLessons >= 1) shouldUnlock = true;
    if (ach.id === 'ach-first-quiz' && passedQuizzes >= 1) shouldUnlock = true;
    if (ach.id === 'ach-foundations' && foundationsMastered) shouldUnlock = true;
    if (ach.id === 'ach-personal-fin' && personalFinDone) shouldUnlock = true;
    if (ach.id === 'ach-decision-practice' && soundScenarioCompleted) {
      shouldUnlock = true;
    }
    if (ach.id === 'ach-five-mastered' && masteredCount >= 5) shouldUnlock = true;

    return shouldUnlock ? { ...ach, unlocked: true, unlockedAt: today } : ach;
  });

  return { ...state, achievements: updatedAchievements };
}

export const FinacateProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<AppState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AppState>;
        if (parsed && parsed.topicProgress && parsed.studentProfile) {
          const fallback = buildInitialDemoState();
          return {
            ...fallback,
            ...parsed,
            completedScenarios: parsed.completedScenarios ?? {},
          };
        }
      }
    } catch {
      // fallback to clean initial demo state
    }
    return buildInitialDemoState();
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  const [backendConnection, setBackendConnection] =
    useState<BackendConnectionInfo>({
      apiReachable: false,
      supabaseConfigured: false,
      supabaseConnected: false,
      mode: 'local_demo',
      detail: 'Running on local demonstration data.',
    });

  // Probe FastAPI /health on startup and hydrate from Supabase when connected
  useEffect(() => {
    if (import.meta.env.MODE === 'test') return;
    let cancelled = false;

    async function probeAndHydrate() {
      try {
        const health = await fetchBackendHealth();
        if (cancelled) return;

        if (health.supabase_connected) {
          setBackendConnection({
            apiReachable: true,
            supabaseConfigured: true,
            supabaseConnected: true,
            mode: 'supabase_live',
            detail: health.detail,
          });

          const [bundle, cohortDash] = await Promise.all([
            fetchStudentProgressBundle('stu-alex'),
            fetchCohortDashboard('cohort-fdc-2026'),
          ]);
          if (cancelled) return;

          setState((prev) => {
            const mapped = mapApiBundleToFrontendFields(
              bundle,
              prev.topicProgress
            );
            const hydrated: AppState = {
              ...prev,
              assignedPathId: bundle.student.assigned_path_id,
              xp: bundle.student.xp,
              streakDays: bundle.student.streak_days,
              topicProgress: mapped.topicProgress,
              completedScenarios: mapped.completedScenarios,
              cohortStudents: mapApiCohortStudents(cohortDash),
            };
            return syncAlexIntoCohort(evaluateAchievements(hydrated));
          });
        } else {
          setBackendConnection({
            apiReachable: true,
            supabaseConfigured: health.supabase_configured,
            supabaseConnected: false,
            mode: 'api_demo_mode',
            detail: health.detail,
          });
        }
      } catch {
        if (!cancelled) {
          setBackendConnection({
            apiReachable: false,
            supabaseConfigured: false,
            supabaseConnected: false,
            mode: 'local_demo',
            detail: 'FastAPI unreachable — running safely on local demonstration data.',
          });
        }
      }
    }

    void probeAndHydrate();
    return () => {
      cancelled = true;
    };
  }, []);

  const unlockedMap = useMemo(
    () => computeUnlockedMap(state.topicProgress),
    [state.topicProgress]
  );

  const isTopicUnlocked = (topicId: string): boolean => Boolean(unlockedMap[topicId]);

  const hasTopicComprehension = (topicId: string): boolean =>
    checkTopicChainComprehension(topicId, state.topicProgress, unlockedMap);

  const getMissingPrerequisiteTopics = (topicId: string): Topic[] =>
    collectMissingPrerequisiteChain(topicId, state.topicProgress, unlockedMap);

  const getTopicStatus = (topicId: string): TopicStatus =>
    getTopicStatusFromProgress(topicId, state.topicProgress, unlockedMap);

  const unfinishedTopic = useMemo(() => {
    const inProg = ALL_TOPICS.find((t) => {
      const p = state.topicProgress[t.id];
      return unlockedMap[t.id] && p && p.lessonStarted && !p.lessonCompleted;
    });
    if (inProg) return inProg;
    const unassessed = ALL_TOPICS.find((t) => {
      const p = state.topicProgress[t.id];
      return (
        unlockedMap[t.id] &&
        p &&
        p.lessonCompleted &&
        p.mastery !== 'proficient' &&
        p.mastery !== 'mastered'
      );
    });
    return unassessed ?? null;
  }, [state.topicProgress, unlockedMap]);

  const recommendedNextTopic = useMemo(() => {
    const activePath =
      LEARNING_PATHS.find((lp) => lp.id === state.assignedPathId) ??
      LEARNING_PATHS[0];

    for (const tid of activePath.requiredTopicIds) {
      const p = state.topicProgress[tid];
      if (unlockedMap[tid] && p && p.lessonStarted && !p.lessonCompleted) {
        return TOPIC_MAP[tid];
      }
    }
    for (const tid of activePath.requiredTopicIds) {
      const status = getTopicStatusFromProgress(
        tid,
        state.topicProgress,
        unlockedMap
      );
      if (status === 'available' || status === 'in_progress') {
        return TOPIC_MAP[tid];
      }
    }
    for (const tid of activePath.requiredTopicIds) {
      if (state.topicProgress[tid]?.mastery === 'proficient') {
        return TOPIC_MAP[tid];
      }
    }
    return ALL_TOPICS[0];
  }, [state.assignedPathId, state.topicProgress, unlockedMap]);

  const reviewCandidateTopic = useMemo(
    () =>
      resolveReviewCandidateTopic(
        state.assignedPathId,
        state.topicProgress,
        unlockedMap
      ),
    [state.assignedPathId, state.topicProgress, unlockedMap]
  );

  const studentLevelInfo = useMemo(
    () => computeStudentLevelInfo(state.xp),
    [state.xp]
  );

  /* ---------- Actions ---------- */
  const loginAs = (role: Exclude<UserRole, null>) => {
    setState((prev) => ({ ...prev, role }));
  };

  const logout = () => {
    setState((prev) => ({ ...prev, role: null }));
  };

  const resetDemoData = () => {
    const fresh = buildInitialDemoState();
    setState((prev) => ({ ...fresh, role: prev.role }));
  };

  const startOrUpdateLessonStep = (topicId: string, stepIndex: number) => {
    setState((prev) => {
      const curUnlocked = computeUnlockedMap(prev.topicProgress);
      if (!curUnlocked[topicId]) return prev;
      const cur = prev.topicProgress[topicId];
      if (!cur) return prev;
      const nextMastery: MasteryState =
        cur.mastery === 'not_started' ? 'introduced' : cur.mastery;

      return {
        ...prev,
        topicProgress: {
          ...prev.topicProgress,
          [topicId]: {
            ...cur,
            lessonStarted: true,
            currentStepIndex: Math.max(cur.currentStepIndex, stepIndex),
            mastery: nextMastery,
          },
        },
      };
    });

    if (backendConnection.supabaseConnected) {
      void postLessonStep(state.studentProfile.id, topicId, stepIndex).catch(
        () => {}
      );
    }
  };

  const completeLesson = (topicId: string): { xpEarned: number } => {
    const topic = TOPIC_MAP[topicId];
    if (!topic) return { xpEarned: 0 };
    const currentUnlocked = computeUnlockedMap(state.topicProgress);
    if (!currentUnlocked[topicId]) return { xpEarned: 0 };

    let awarded = 0;
    setState((prev) => {
      const prevUnlocked = computeUnlockedMap(prev.topicProgress);
      if (!prevUnlocked[topicId]) return prev;
      const cur = prev.topicProgress[topicId];
      if (!cur) return prev;
      const firstTime = !cur.lessonCompleted;
      awarded = firstTime ? topic.xpLesson : 0;

      let bonusTaskXp = 0;
      const nextTasks = prev.dailyTasks.map((dt) => {
        if (dt.actionType === 'lesson' && !dt.completed) {
          bonusTaskXp += dt.xpReward;
          return { ...dt, completed: true };
        }
        return dt;
      });
      awarded += bonusTaskXp;

      const nextMastery: MasteryState =
        cur.mastery === 'not_started' || cur.mastery === 'introduced'
          ? 'learning'
          : cur.mastery;

      const updated: AppState = {
        ...prev,
        xp: prev.xp + awarded,
        dailyTasks: nextTasks,
        topicProgress: {
          ...prev.topicProgress,
          [topicId]: {
            ...cur,
            lessonStarted: true,
            currentStepIndex: topic.lessonSteps.length - 1,
            lessonCompleted: true,
            mastery: nextMastery,
          },
        },
      };

      return syncAlexIntoCohort(evaluateAchievements(updated));
    });

    if (backendConnection.supabaseConnected) {
      void postLessonCompletion(state.studentProfile.id, topicId).catch(
        () => {}
      );
    }

    return { xpEarned: awarded };
  };

  const submitAssessment = (
    topicId: string,
    correctCount: number,
    totalQuestions: number
  ) => {
    const topic = TOPIC_MAP[topicId];
    const prevProg = state.topicProgress[topicId];
    const prevUnlocked = computeUnlockedMap(state.topicProgress);

    if (!topic || !prevUnlocked[topicId] || !prevProg?.lessonCompleted) {
      return {
        scorePercent: 0,
        newMastery: prevProg?.mastery ?? 'not_started',
        xpEarned: 0,
        unlockedTopicTitles: [],
      };
    }

    const scorePercent = Math.round(
      (correctCount / Math.max(totalQuestions, 1)) * 100
    );
    const newMastery = resolveNonDowngradingMastery(
      prevProg.mastery,
      scorePercent
    );

    let xpEarned = 0;
    if (scorePercent >= 60 && (prevProg.bestScorePercent ?? 0) < 60) {
      xpEarned += topic.xpAssessment;
    }
    if (scorePercent >= 85 && prevProg.mastery !== 'mastered') {
      xpEarned += topic.xpMasteryBonus;
    }

    const today = formatTodayLabel();

    const nextTopicProgress: Record<string, TopicProgress> = {
      ...state.topicProgress,
      [topicId]: {
        topicId,
        lessonStarted: true,
        currentStepIndex: topic.lessonSteps.length - 1,
        lessonCompleted: true,
        bestScorePercent: Math.max(prevProg.bestScorePercent ?? 0, scorePercent),
        lastScorePercent: scorePercent,
        attemptsCount: prevProg.attemptsCount + 1,
        lastAttemptDate: today,
        mastery: newMastery,
      },
    };

    const afterUnlocked = computeUnlockedMap(nextTopicProgress);
    const unlockedTopicTitles = ALL_TOPICS.filter(
      (t) => !prevUnlocked[t.id] && afterUnlocked[t.id]
    ).map((t) => t.title);

    setState((prev) => {
      const prevTopicProg = prev.topicProgress[topicId];
      const prevUnlockedMap = computeUnlockedMap(prev.topicProgress);
      if (!prevUnlockedMap[topicId] || !prevTopicProg?.lessonCompleted) {
        return prev;
      }

      const activeReviewCandidate = resolveReviewCandidateTopic(
        prev.assignedPathId,
        prev.topicProgress,
        prevUnlockedMap
      );

      const effectiveMastery = resolveNonDowngradingMastery(
        prevTopicProg.mastery,
        scorePercent
      );

      const updatedTopicProgress: Record<string, TopicProgress> = {
        ...prev.topicProgress,
        [topicId]: {
          topicId,
          lessonStarted: true,
          currentStepIndex: topic.lessonSteps.length - 1,
          lessonCompleted: true,
          bestScorePercent: Math.max(
            prevTopicProg.bestScorePercent ?? 0,
            scorePercent
          ),
          lastScorePercent: scorePercent,
          attemptsCount: prevTopicProg.attemptsCount + 1,
          lastAttemptDate: today,
          mastery: effectiveMastery,
        },
      };

      let earnedInUpdate = 0;
      if (scorePercent >= 60 && (prevTopicProg.bestScorePercent ?? 0) < 60) {
        earnedInUpdate += topic.xpAssessment;
      }
      if (scorePercent >= 85 && prevTopicProg.mastery !== 'mastered') {
        earnedInUpdate += topic.xpMasteryBonus;
      }

      let taskBonus = 0;
      const nextTasks = prev.dailyTasks.map((dt) => {
        if (dt.actionType === 'quiz' && scorePercent >= 60 && !dt.completed) {
          taskBonus += dt.xpReward;
          return { ...dt, completed: true };
        }
        if (
          dt.actionType === 'review' &&
          !dt.completed &&
          activeReviewCandidate !== null &&
          activeReviewCandidate.id === topicId &&
          isProficientReviewEligible(
            prevTopicProg,
            Boolean(prevUnlockedMap[topicId])
          ) &&
          scorePercent >= 85 &&
          effectiveMastery === 'mastered'
        ) {
          taskBonus += dt.xpReward;
          return { ...dt, completed: true };
        }
        return dt;
      });

      const updated: AppState = {
        ...prev,
        xp: prev.xp + earnedInUpdate + taskBonus,
        dailyTasks: nextTasks,
        topicProgress: updatedTopicProgress,
      };
      return syncAlexIntoCohort(evaluateAchievements(updated));
    });

    if (backendConnection.supabaseConnected) {
      void postAssessmentAttempt(state.studentProfile.id, {
        topic_id: topicId,
        correct_count: correctCount,
        total_questions: totalQuestions,
      }).catch(() => {});
    }

    return {
      scorePercent,
      newMastery,
      xpEarned,
      unlockedTopicTitles,
    };
  };

  const submitDecisionScenario = (scenarioId: string, optionId: string) => {
    const scenario = DECISION_SCENARIOS.find((s) => s.id === scenarioId);
    const chosen = scenario?.options.find((o) => o.id === optionId);
    if (!scenario || !chosen) {
      return { ok: false, xpEarned: 0, isRecommended: false };
    }

    // Enforce curriculum comprehension prerequisite on decision scenarios
    if (
      !checkTopicChainComprehension(
        scenario.requiredTopicId,
        state.topicProgress,
        unlockedMap
      )
    ) {
      return { ok: false, xpEarned: 0, isRecommended: false };
    }

    const prevRecord = state.completedScenarios[scenarioId];
    const alreadyEarnedXp = Boolean(prevRecord?.isRecommended);
    const xpEarned =
      chosen.isRecommended && !alreadyEarnedXp ? scenario.xpReward : 0;

    setState((prev) => {
      const prevUnlocked = computeUnlockedMap(prev.topicProgress);
      if (
        !checkTopicChainComprehension(
          scenario.requiredTopicId,
          prev.topicProgress,
          prevUnlocked
        )
      ) {
        return prev;
      }

      const prior = prev.completedScenarios[scenarioId];
      const grantXp =
        chosen.isRecommended && !prior?.isRecommended ? scenario.xpReward : 0;

      const updated: AppState = {
        ...prev,
        xp: prev.xp + grantXp,
        completedScenarios: {
          ...prev.completedScenarios,
          [scenarioId]: {
            scenarioId,
            chosenOptionId: optionId,
            isRecommended: Boolean(prior?.isRecommended || chosen.isRecommended),
            completedAt: formatTodayLabel(),
          },
        },
      };

      return syncAlexIntoCohort(evaluateAchievements(updated));
    });

    if (backendConnection.supabaseConnected) {
      void postDecisionScenarioAttempt(state.studentProfile.id, {
        scenario_id: scenarioId,
        chosen_option_id: optionId,
      }).catch(() => {});
    }

    return { ok: true, xpEarned, isRecommended: chosen.isRecommended };
  };

  const assignLearningPathToCohort = (pathId: string) => {
    const lp = LEARNING_PATHS.find((p) => p.id === pathId);
    if (!lp) return;

    setState((prev) => {
      const nextStudents = prev.cohortStudents.map((stu) => ({
        ...stu,
        assignedPathId: pathId,
        totalLessons: lp.requiredTopicIds.length,
      }));
      return syncAlexIntoCohort({
        ...prev,
        assignedPathId: pathId,
        cohortStudents: nextStudents,
      });
    });

    if (backendConnection.supabaseConnected) {
      void patchCohortLearningPath('cohort-fdc-2026', pathId).catch(() => {});
    }
  };

  return (
    <FinacateContext.Provider
      value={{
        state,
        backendConnection,
        loginAs,
        logout,
        resetDemoData,
        getTopicStatus,
        isTopicUnlocked,
        hasTopicComprehension,
        getMissingPrerequisiteTopics,
        recommendedNextTopic,
        unfinishedTopic,
        reviewCandidateTopic,
        studentLevelInfo,
        startOrUpdateLessonStep,
        completeLesson,
        submitAssessment,
        submitDecisionScenario,
        assignLearningPathToCohort,
      }}
    >
      {children}
    </FinacateContext.Provider>
  );
};

export function useFinacate() {
  const ctx = useContext(FinacateContext);
  if (!ctx) throw new Error('useFinacate must be used within FinacateProvider');
  return ctx;
}

export { STORAGE_KEY };
