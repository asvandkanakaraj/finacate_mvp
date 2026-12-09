import React, { useMemo } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Flame,
  Lock,
  Play,
  Sparkles,
} from 'lucide-react';
import { useFinacate } from '../context/FinacateContext';
import {
  ACADEMIES,
  ALL_TOPICS,
  DEMO_INSTITUTION,
  LEARNING_PATHS,
} from '../data/curriculum';
import { DECISION_SCENARIOS } from '../data/decisionScenarios';
import {
  Badge,
  Button,
  Card,
  MasteryBadge,
  ProgressBar,
} from '../components/ui/DesignSystem';

interface StudentHomePageProps {
  onOpenTopicLesson: (topicId: string) => void;
  onOpenTopicQuiz: (topicId: string) => void;
  onNavigateTab: (tab: 'learn' | 'practice' | 'profile') => void;
}

function getTimeOfDayGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export const StudentHomePage: React.FC<StudentHomePageProps> = ({
  onOpenTopicLesson,
  onOpenTopicQuiz,
  onNavigateTab,
}) => {
  const {
    state,
    unfinishedTopic,
    recommendedNextTopic,
    reviewCandidateTopic,
    studentLevelInfo,
    isTopicUnlocked,
    getTopicStatus,
  } = useFinacate();

  const activePath =
    LEARNING_PATHS.find((lp) => lp.id === state.assignedPathId) ??
    LEARNING_PATHS[0];

  const pathTopics = useMemo(
    () =>
      activePath.requiredTopicIds
        .map((tid) => ALL_TOPICS.find((t) => t.id === tid))
        .filter((t): t is (typeof ALL_TOPICS)[number] => Boolean(t)),
    [activePath.requiredTopicIds]
  );

  const completedInPath = pathTopics.filter((t) => {
    const p = state.topicProgress[t.id];
    return (
      p &&
      (p.lessonCompleted ||
        p.mastery === 'proficient' ||
        p.mastery === 'mastered')
    );
  }).length;
  const masteredInPath = pathTopics.filter(
    (t) => state.topicProgress[t.id]?.mastery === 'mastered'
  ).length;
  const isPathwayFullyMastered =
    pathTopics.length > 0 && masteredInPath === pathTopics.length;

  const remainingInPath = Math.max(0, pathTopics.length - completedInPath);
  const overallProgressPct =
    pathTopics.length > 0
      ? Math.round((completedInPath / pathTopics.length) * 100)
      : 0;

  const allProgress = Object.values(state.topicProgress);
  const totalLessonsCompleted = allProgress.filter(
    (p) => p.lessonCompleted
  ).length;
  const totalMastered = allProgress.filter(
    (p) => p.mastery === 'mastered'
  ).length;
  const assessedTopics = allProgress.filter(
    (p) => p.bestScorePercent !== null
  );
  const allAssessedTopicsMastered =
    assessedTopics.length > 0 &&
    assessedTopics.every((p) => p.mastery === 'mastered');

  // Hard guard: never open a topic assessment unless the topic is unlocked AND its lesson is completed
  const safeOpenTopicQuiz = (topicId: string) => {
    const prog = state.topicProgress[topicId];
    if (!isTopicUnlocked(topicId)) {
      onNavigateTab('learn');
      return;
    }
    if (!prog?.lessonCompleted) {
      onOpenTopicLesson(topicId);
      return;
    }
    onOpenTopicQuiz(topicId);
  };

  // Primary immediate focus for "Continue Learning"
  const showPathwayMasteredHero = isPathwayFullyMastered && !unfinishedTopic;
  const continueTarget = unfinishedTopic ?? recommendedNextTopic;
  const continueProg = state.topicProgress[continueTarget.id];
  const continueAcademy = ACADEMIES.find(
    (a) => a.id === continueTarget.academyId
  );

  // Align step count 1:1 with LessonPage: lessonSteps (7) + Step 8 Final Assessment Gate = 8 steps
  const continueTotalSteps = continueTarget.lessonSteps.length + 1;
  const activeStepNumber = continueProg?.lessonCompleted
    ? continueTotalSteps
    : continueProg?.lessonStarted
    ? Math.min(
        continueProg.currentStepIndex + 1,
        continueTarget.lessonSteps.length
      )
    : 1;
  const continuePct = continueProg?.lessonCompleted
    ? 100
    : continueProg?.lessonStarted
    ? Math.round((activeStepNumber / continueTotalSteps) * 100)
    : 0;

  // Active incomplete lesson topic for Daily Task 1
  const activeLessonTaskTopic = useMemo(() => {
    if (
      isTopicUnlocked(continueTarget.id) &&
      !state.topicProgress[continueTarget.id]?.lessonCompleted
    ) {
      return continueTarget;
    }
    const nextInPath = pathTopics.find(
      (t) => isTopicUnlocked(t.id) && !state.topicProgress[t.id]?.lessonCompleted
    );
    if (nextInPath) return nextInPath;

    return (
      ALL_TOPICS.find(
        (t) =>
          isTopicUnlocked(t.id) && !state.topicProgress[t.id]?.lessonCompleted
      ) ?? null
    );
  }, [continueTarget, isTopicUnlocked, pathTopics, state.topicProgress]);

  // Assessment-ready topic for Daily Task 2: must be unlocked AND lessonCompleted, needing a 60%+ pass
  const unassessedCompletedTopic = useMemo(() => {
    const needsInitialPass = (tid: string) => {
      const p = state.topicProgress[tid];
      return (
        isTopicUnlocked(tid) &&
        Boolean(p?.lessonCompleted) &&
        p?.mastery !== 'proficient' &&
        p?.mastery !== 'mastered'
      );
    };

    if (needsInitialPass(continueTarget.id)) return continueTarget;

    const inPath = pathTopics.find((t) => needsInitialPass(t.id));
    if (inPath) return inPath;

    return ALL_TOPICS.find((t) => needsInitialPass(t.id)) ?? null;
  }, [continueTarget, isTopicUnlocked, pathTopics, state.topicProgress]);

  // Distinct "Up Next on Your Path" topic derived strictly from curriculum order, prerequisites & mastery
  const upNextTopic = useMemo(() => {
    if (showPathwayMasteredHero) return null;

    const nextUnlocked = pathTopics.find((t) => {
      if (t.id === continueTarget.id) return false;
      const status = getTopicStatus(t.id);
      return status === 'available' || status === 'in_progress';
    });
    if (nextUnlocked) return nextUnlocked;

    const directDependentLocked = pathTopics.find(
      (t) =>
        t.id !== continueTarget.id &&
        getTopicStatus(t.id) === 'locked' &&
        t.prerequisiteTopicIds.includes(continueTarget.id)
    );
    if (directDependentLocked) return directDependentLocked;

    const nextLockedInPath = pathTopics.find(
      (t) => t.id !== continueTarget.id && getTopicStatus(t.id) === 'locked'
    );
    if (nextLockedInPath) return nextLockedInPath;

    const remainingReview = pathTopics.find((t) => {
      if (t.id === continueTarget.id || !isTopicUnlocked(t.id)) return false;
      const p = state.topicProgress[t.id];
      return (
        Boolean(p?.lessonCompleted) &&
        p?.mastery === 'proficient' &&
        p.bestScorePercent !== null &&
        p.bestScorePercent >= 60 &&
        p.bestScorePercent < 85
      );
    });
    return remainingReview ?? null;
  }, [
    showPathwayMasteredHero,
    pathTopics,
    continueTarget.id,
    getTopicStatus,
    isTopicUnlocked,
    state.topicProgress,
  ]);

  const upNextUnlocked = upNextTopic ? isTopicUnlocked(upNextTopic.id) : false;
  const upNextProg = upNextTopic ? state.topicProgress[upNextTopic.id] : null;
  const upNextIsReviewAssessment = Boolean(
    upNextTopic &&
      upNextUnlocked &&
      upNextProg?.lessonCompleted &&
      upNextProg.mastery === 'proficient'
  );
  const upNextIsInitialAssessment = Boolean(
    upNextTopic &&
      upNextUnlocked &&
      upNextProg?.lessonCompleted &&
      upNextProg.mastery !== 'proficient' &&
      upNextProg.mastery !== 'mastered'
  );
  const upNextAcademy = upNextTopic
    ? ACADEMIES.find((a) => a.id === upNextTopic.academyId)
    : null;

  const completedPracticeCount = DECISION_SCENARIOS.filter(
    (s) => state.completedScenarios[s.id]?.isRecommended
  ).length;
  const greeting = getTimeOfDayGreeting();

  return (
    <div className="space-y-6 sm:space-y-8 animate-page-enter">
      {/* ZONE 1: Welcome & Campus Context Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs font-semibold text-[#056C69] bg-[#DDF4F1] px-2.5 py-0.5 rounded-full">
              {DEMO_INSTITUTION.name}
            </span>
            <span className="text-xs text-[#667085]">
              {state.studentProfile.program} · {state.studentProfile.semester}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
            {greeting}, {state.studentProfile.firstName}.
          </h1>
          <p className="text-sm text-[#364152] mt-0.5">
            Build your understanding of money one step at a time—know what comes next.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab('profile')}
          className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl bg-white border border-[#D9E2E1] hover:border-[#9CC5C2] transition cursor-pointer ml-auto sm:ml-0"
        >
          <div className="w-8 h-8 rounded-lg bg-[#111827] text-white text-xs font-bold flex items-center justify-center">
            {state.studentProfile.avatarInitials}
          </div>
          <div className="text-left hidden sm:block">
            <p className="text-xs font-bold text-[#111827] leading-tight">
              {state.studentProfile.name}
            </p>
            <p className="text-[11px] text-[#667085] leading-tight">
              {state.studentProfile.studentCode}
            </p>
          </div>
        </button>
      </div>

      {/* ZONE 2: Primary Learning Hero Row (Continue Learning / Pathway Mastered + Assigned Cohort Path) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7 bg-gradient-to-br from-white to-[#F2FAF9] flex flex-col justify-between space-y-5">
          {showPathwayMasteredHero ? (
            <>
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge tone="success">Pathway Mastered</Badge>
                    <span className="text-xs font-semibold text-[#056C69]">
                      {activePath.title}
                    </span>
                  </div>
                  <MasteryBadge mastery="mastered" />
                </div>

                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#111827]">
                    All {pathTopics.length} Assigned Pathway Topics Mastered
                  </h2>
                  <p className="text-sm text-[#364152] mt-1 leading-relaxed">
                    You have completed every structured lesson and achieved the
                    85%+ Mastery standard across {activePath.title}. Explore the
                    curriculum roadmap anytime to review concepts or practise
                    real-world decision scenarios.
                  </p>
                </div>

                <ProgressBar
                  value={100}
                  label="Assigned pathway mastery verified (85%+ standard)"
                  valueLabel="100%"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  variant="primary"
                  onClick={() => onNavigateTab('learn')}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Explore Learning Roadmap
                </Button>
                <Button
                  variant="outline"
                  onClick={() => onNavigateTab('practice')}
                >
                  Practise Decision Scenarios
                </Button>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge tone="charcoal">Continue Learning</Badge>
                    <span className="text-xs font-semibold text-[#056C69]">
                      {continueAcademy?.title ?? 'Core Academy'}
                    </span>
                  </div>
                  <MasteryBadge mastery={continueProg?.mastery ?? 'not_started'} />
                </div>

                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#111827]">
                    {continueTarget.title}
                  </h2>
                  <p className="text-sm text-[#364152] mt-1 leading-relaxed">
                    {continueTarget.summary}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-[#667085]">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    Estimated duration: {continueTarget.estimatedMinutes} mins
                  </span>
                  <span>•</span>
                  <span>
                    +{continueTarget.xpLesson} XP lesson · +{continueTarget.xpAssessment} XP
                    assessment
                  </span>
                </div>

                <ProgressBar
                  value={continuePct}
                  label={
                    continueProg?.mastery === 'proficient'
                      ? `Proficient (${continueProg.bestScorePercent ?? 75}%) — retake assessment to reach 85%+ Mastery`
                      : continueProg?.lessonCompleted
                      ? `Step ${continueTotalSteps} of ${continueTotalSteps} · Lesson finished — ready for comprehension assessment`
                      : continueProg?.lessonStarted
                      ? `In progress · Step ${activeStepNumber} of ${continueTotalSteps}`
                      : `Ready to begin · Step 1 of ${continueTotalSteps}`
                  }
                  valueLabel={`${continuePct}%`}
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {continueProg?.lessonCompleted ? (
                  <Button
                    variant="primary"
                    onClick={() => safeOpenTopicQuiz(continueTarget.id)}
                    leftIcon={<Play className="w-4 h-4" />}
                  >
                    {continueProg.mastery === 'proficient'
                      ? 'Retake for 85%+ Mastery'
                      : 'Take Topic Assessment'}
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    onClick={() => onOpenTopicLesson(continueTarget.id)}
                    leftIcon={<Play className="w-4 h-4" />}
                  >
                    {continueProg?.lessonStarted ? 'Continue Lesson' : 'Start Lesson'}
                  </Button>
                )}
                <Button
                  variant="outline"
                  onClick={() => onOpenTopicLesson(continueTarget.id)}
                >
                  Review Material
                </Button>
              </div>
            </>
          )}
        </Card>

        {/* Assigned Cohort Pathway Overview */}
        <Card className="lg:col-span-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <Badge tone="teal">Assigned Cohort Path</Badge>
              <span className="text-xs font-semibold text-[#667085]">
                {studentLevelInfo.title}
              </span>
            </div>

            <div>
              <h2 className="text-lg font-bold text-[#111827]">
                {activePath.title}
              </h2>
              <p className="text-xs text-[#667085] mt-0.5">
                {activePath.subtitle}
              </p>
            </div>

            <ProgressBar
              value={overallProgressPct}
              label="Assigned pathway completion"
              valueLabel={`${overallProgressPct}% (${completedInPath}/${pathTopics.length} topics)`}
            />

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <div className="p-3 rounded-xl bg-[#F7FAF9] border border-[#E6ECEB]">
                <p className="text-[11px] text-[#667085]">Completed topics</p>
                <p className="text-base font-bold text-[#111827] tabular-nums">
                  {completedInPath} topics
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#F7FAF9] border border-[#E6ECEB]">
                <p className="text-[11px] text-[#667085]">Topics remaining</p>
                <p className="text-base font-bold text-[#111827] tabular-nums">
                  {remainingInPath} topics
                </p>
              </div>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => onNavigateTab('learn')}
            rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
            className="w-full"
          >
            Open visual learning roadmap
          </Button>
        </Card>
      </div>

      {/* ZONE 3: Today's Learning Tasks + Up Next on Your Path */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Today's Learning Tasks */}
        <Card className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#111827]">
                Today’s Learning Tasks
              </h2>
              <p className="text-xs text-[#667085]">
                Completing lessons and comprehension checks updates your daily progress.
              </p>
            </div>
            <Badge tone="neutral">
              {state.dailyTasks.filter((d) => d.completed).length}/
              {state.dailyTasks.length} Done
            </Badge>
          </div>

          <div className="space-y-2.5">
            {state.dailyTasks.map((task) => {
              let dynamicDescription = task.description;
              let actionLabel: string | null = null;
              let handleTaskAction: (() => void) | null = null;

              if (task.actionType === 'lesson') {
                if (activeLessonTaskTopic) {
                  const lessonAcademy = ACADEMIES.find(
                    (a) => a.id === activeLessonTaskTopic.academyId
                  );
                  dynamicDescription = `Complete ${activeLessonTaskTopic.title}${
                    lessonAcademy ? ` (${lessonAcademy.title})` : ''
                  }`;
                  actionLabel = 'Start';
                  handleTaskAction = () =>
                    onOpenTopicLesson(activeLessonTaskTopic.id);
                } else {
                  dynamicDescription =
                    'All unlocked lessons in your pathway are currently completed';
                  actionLabel = null;
                }
              } else if (task.actionType === 'quiz') {
                if (unassessedCompletedTopic) {
                  dynamicDescription = `Pass the ${unassessedCompletedTopic.title} comprehension quiz (60%+)`;
                  actionLabel = 'Take Quiz';
                  handleTaskAction = () =>
                    safeOpenTopicQuiz(unassessedCompletedTopic.id);
                } else if (activeLessonTaskTopic) {
                  dynamicDescription = `Finish ${activeLessonTaskTopic.title} lesson first to unlock its assessment`;
                  actionLabel = 'Finish Lesson First';
                  handleTaskAction = () =>
                    onOpenTopicLesson(activeLessonTaskTopic.id);
                } else if (reviewCandidateTopic) {
                  dynamicDescription = `Retake ${reviewCandidateTopic.title} assessment to strengthen comprehension`;
                  actionLabel = 'Take Quiz';
                  handleTaskAction = () =>
                    safeOpenTopicQuiz(reviewCandidateTopic.id);
                } else {
                  dynamicDescription =
                    'All completed topic assessments have been passed at 85%+ Mastery';
                  actionLabel = null;
                }
              } else if (task.actionType === 'review') {
                if (reviewCandidateTopic) {
                  const score =
                    state.topicProgress[reviewCandidateTopic.id]?.bestScorePercent;
                  dynamicDescription = `Reach 85%+ Mastery on ${reviewCandidateTopic.title}${
                    score !== null && score !== undefined
                      ? ` (currently ${score}%)`
                      : ''
                  }`;
                  actionLabel = 'Start';
                  handleTaskAction = () =>
                    safeOpenTopicQuiz(reviewCandidateTopic.id);
                } else if (allAssessedTopicsMastered) {
                  dynamicDescription =
                    'All assessed topics currently meet the 85%+ Mastery standard';
                  actionLabel = null;
                } else {
                  dynamicDescription =
                    'No Proficient (60%–84%) topics ready for review yet — pass a topic quiz first';
                  actionLabel = null;
                }
              }

              return (
                <div
                  key={task.id}
                  className={`flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border transition ${
                    task.completed
                      ? 'bg-[#F7FAF9] border-[#D9E2E1]'
                      : 'bg-white border-[#D9E2E1] hover:border-[#9CC5C2]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                        task.completed
                          ? 'bg-[#047857] text-white'
                          : 'border-2 border-[#CBD5E1]'
                      }`}
                    >
                      {task.completed && <CheckCircle2 className="w-3.5 h-3.5" />}
                    </div>
                    <div>
                      <p
                        className={`text-sm font-bold ${
                          task.completed
                            ? 'line-through text-[#667085]'
                            : 'text-[#111827]'
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="text-xs text-[#667085]">
                        {dynamicDescription}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 ml-8 sm:ml-0">
                    <Badge tone={task.completed ? 'success' : 'teal'}>
                      +{task.xpReward} XP
                    </Badge>
                    {!task.completed && actionLabel && handleTaskAction && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleTaskAction}
                      >
                        {actionLabel}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Up Next on Your Path + Connected Guided Financial Decision Practice CTA */}
        <Card
          tone="dark"
          className="lg:col-span-5 flex flex-col justify-between space-y-4"
        >
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#078A84] text-white">
                <Compass className="w-3.5 h-3.5" />
                Up Next on Your Path
              </span>
              <span className="text-xs text-[#94A3B8]">
                {upNextTopic
                  ? upNextIsReviewAssessment
                    ? 'Mastery review'
                    : upNextUnlocked
                    ? 'Prerequisites met'
                    : 'Prerequisite-gated'
                  : 'Pathway milestone'}
              </span>
            </div>

            {upNextTopic ? (
              <>
                <div>
                  {upNextAcademy && (
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5EEAD4] mb-1">
                      {upNextAcademy.title} · Topic {upNextTopic.order}
                    </p>
                  )}
                  <h3 className="text-lg font-extrabold text-white">
                    {upNextTopic.title}
                  </h3>
                  <p className="text-xs text-[#CBD5E1] mt-1.5 leading-relaxed">
                    {upNextTopic.whyItMatters}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs text-[#E2E8F0] space-y-1">
                  <p className="font-semibold text-[#5EEAD4] flex items-center gap-1.5">
                    {!upNextUnlocked && <Lock className="w-3.5 h-3.5" />}
                    {upNextIsReviewAssessment
                      ? 'Ready to upgrade from Proficient to Mastered:'
                      : upNextUnlocked
                      ? 'Ready when you finish your current step:'
                      : 'How to unlock this topic:'}
                  </p>
                  <p className="leading-relaxed">
                    {upNextIsReviewAssessment
                      ? `Currently scored at ${upNextProg?.bestScorePercent ?? 75}% Proficient. Retake the comprehension assessment for 85%+ to verify full Mastery.`
                      : upNextUnlocked
                      ? `Follows cleanly in your "${activePath.title}" sequence because your required foundations are already in place.`
                      : upNextTopic.prerequisiteExplanation}
                  </p>
                </div>
              </>
            ) : (
              <div className="space-y-2">
                <h3 className="text-lg font-extrabold text-white">
                  Assigned Pathway Topics Completed
                </h3>
                <p className="text-xs text-[#CBD5E1] leading-relaxed">
                  You have worked through every topic in {activePath.title}. Explore the
                  roadmap to review concepts or strengthen mastery scores.
                </p>
              </div>
            )}

            {/* Active Guided Financial Decision Practice Card -> Navigates to Practice Screen */}
            <div className="p-3.5 rounded-xl bg-white/[0.06] border border-white/15 text-xs space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-white">
                  Guided Financial Decision Practice
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#078A84]/30 text-[#5EEAD4]">
                  {completedPracticeCount}/{DECISION_SCENARIOS.length} Practised
                </span>
              </div>
              <p className="text-[#CBD5E1] leading-relaxed">
                Evaluate realistic student stipend budgeting, emergency repair, and
                credit-card trade-off scenarios safely.
              </p>
              <button
                type="button"
                onClick={() => onNavigateTab('practice')}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5EEAD4] hover:text-white transition cursor-pointer pt-0.5"
              >
                Open Decision Scenarios
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="pt-1">
            {upNextTopic && upNextIsReviewAssessment ? (
              <Button
                variant="primary"
                className="w-full"
                onClick={() => safeOpenTopicQuiz(upNextTopic.id)}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Retake Assessment for Mastery
              </Button>
            ) : upNextTopic && upNextIsInitialAssessment ? (
              <Button
                variant="primary"
                className="w-full"
                onClick={() => safeOpenTopicQuiz(upNextTopic.id)}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Take Next Topic Assessment
              </Button>
            ) : upNextTopic && upNextUnlocked ? (
              <Button
                variant="primary"
                className="w-full"
                onClick={() => onOpenTopicLesson(upNextTopic.id)}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                {upNextProg?.lessonStarted ? 'Continue Next Topic' : 'Start Next Topic'}
              </Button>
            ) : (
              <Button
                variant="primary"
                className="w-full"
                onClick={() => onNavigateTab('learn')}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                View Full Roadmap &amp; Prerequisites
              </Button>
            )}
          </div>
        </Card>
      </div>

      {/* ZONE 4: Supportive Capability Progress Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          {
            label: 'Topics Mastered',
            value: `${totalMastered}`,
            sub: '85%+ assessment verified',
            icon: <Sparkles className="w-4 h-4 text-[#047857]" />,
          },
          {
            label: 'Lessons Completed',
            value: `${totalLessonsCompleted} / ${ALL_TOPICS.length}`,
            sub: 'Across 6 academies',
            icon: <BookOpen className="w-4 h-4 text-[#078A84]" />,
          },
          {
            label: 'Learning Streak',
            value: `${state.streakDays} days`,
            sub: 'Steady weekly momentum',
            icon: <Flame className="w-4 h-4 text-[#D97706]" />,
          },
          {
            label: 'Capability XP',
            value: `${state.xp.toLocaleString('en-IN')} XP`,
            sub: studentLevelInfo.title,
            icon: <Award className="w-4 h-4 text-[#078A84]" />,
          },
        ].map((stat) => (
          <Card
            key={stat.label}
            padding="sm"
            className="flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#667085]">
                {stat.label}
              </span>
              <div className="p-1.5 rounded-lg bg-[#F7FAF9] border border-[#E6ECEB]">
                {stat.icon}
              </div>
            </div>
            <div className="mt-2">
              <p className="text-xl font-extrabold text-[#111827] tabular-nums">
                {stat.value}
              </p>
              <p className="text-[11px] text-[#667085] mt-0.5 truncate">
                {stat.sub}
              </p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
