import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Bell,
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  Compass,
  Flame,
  Landmark,
  Layers,
  LineChart,
  Play,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useFinacate } from '../../context/FinacateContext';
import { ACADEMIES, ALL_TOPICS, DEMO_INSTITUTION, LEARNING_PATHS } from '../../data/curriculum';
import { Sparkline } from '../ui/Charts';
import {
  Badge,
  Button,
  Card,
  DisclosureBanner,
  MasteryBadge,
  ProgressBar,
  formatSignedPercent,
} from '../ui/DesignSystem';

interface StudentHomeProps {
  onOpenTopicLesson: (topicId: string) => void;
  onOpenTopicQuiz: (topicId: string) => void;
  onNavigateTab: (
    tab: 'learn' | 'markets' | 'simulation' | 'profile',
    subSection?: string
  ) => void;
}

export const StudentHome: React.FC<StudentHomeProps> = ({
  onOpenTopicLesson,
  onOpenTopicQuiz,
  onNavigateTab,
}) => {
  const {
    state,
    unfinishedTopic,
    recommendedNextTopic,
    studentLevelInfo,
    activeIndices,
    markAllNotificationsRead,
  } = useFinacate();

  const [notifOpen, setNotifOpen] = useState(false);

  const activePath =
    LEARNING_PATHS.find((lp) => lp.id === state.assignedPathId) ??
    LEARNING_PATHS[0];

  const pathTopics = ALL_TOPICS.filter((t) =>
    activePath.requiredTopicIds.includes(t.id)
  );
  const completedInPath = pathTopics.filter((t) => {
    const p = state.topicProgress[t.id];
    return p && (p.lessonCompleted || p.mastery === 'proficient' || p.mastery === 'mastered');
  }).length;
  const remainingInPath = Math.max(0, pathTopics.length - completedInPath);
  const overallProgressPct =
    pathTopics.length > 0
      ? Math.round((completedInPath / pathTopics.length) * 100)
      : 0;

  const allProgress = Object.values(state.topicProgress);
  const totalLessonsCompleted = allProgress.filter((p) => p.lessonCompleted).length;
  const totalMastered = allProgress.filter((p) => p.mastery === 'mastered').length;

  const continueTarget = unfinishedTopic ?? recommendedNextTopic;
  const continueProg = state.topicProgress[continueTarget.id];
  const continueAcademy = ACADEMIES.find((a) => a.id === continueTarget.academyId);
  const continuePct = continueProg?.lessonCompleted
    ? 100
    : continueProg?.lessonStarted
    ? Math.round(
        ((continueProg.currentStepIndex + 1) / continueTarget.lessonSteps.length) *
          100
      )
    : 0;

  const unreadCount = state.notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6 sm:space-y-8 animate-page-enter">
      {/* SECTION A: Welcome Section */}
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
            Good morning, {state.studentProfile.firstName}.
          </h1>
          <p className="text-sm text-[#364152] mt-0.5">
            Your financial learning journey continues—know what comes next.
          </p>
        </div>

        <div className="flex items-center gap-3 relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen(!notifOpen);
              if (!notifOpen && unreadCount > 0) markAllNotificationsRead();
            }}
            className="relative p-2.5 rounded-xl bg-white border border-[#D9E2E1] text-[#364152] hover:text-[#111827] hover:border-[#9CC5C2] transition cursor-pointer"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#078A84] text-white text-[10px] font-bold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('profile')}
            className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl bg-white border border-[#D9E2E1] hover:border-[#9CC5C2] transition cursor-pointer"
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

          {/* Notification Popover */}
          {notifOpen && (
            <div className="absolute right-0 top-12 z-30 w-80 bg-white border border-[#D9E2E1] rounded-2xl shadow-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-[#111827]">Campus & Learning Updates</p>
                <button
                  onClick={() => setNotifOpen(false)}
                  className="text-xs text-[#667085] hover:text-[#111827] cursor-pointer"
                >
                  Close
                </button>
              </div>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {state.notifications.map((n) => (
                  <div
                    key={n.id}
                    className="p-2.5 rounded-xl bg-[#F7FAF9] border border-[#E6ECEB] text-xs"
                  >
                    <div className="flex justify-between gap-2 font-semibold text-[#111827]">
                      <span>{n.title}</span>
                      <span className="text-[10px] text-[#667085] shrink-0">
                        {n.timestamp}
                      </span>
                    </div>
                    <p className="text-[#364152] mt-0.5 leading-relaxed">{n.body}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* SECTION G: Unified Progress Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          {
            label: 'Capability XP',
            value: `${state.xp.toLocaleString('en-IN')} XP`,
            sub: studentLevelInfo.title,
            icon: <Award className="w-4 h-4 text-[#078A84]" />,
          },
          {
            label: 'Learning Streak',
            value: `${state.streakDays} days`,
            sub: 'Steady weekly momentum',
            icon: <Flame className="w-4 h-4 text-[#D97706]" />,
          },
          {
            label: 'Lessons Completed',
            value: `${totalLessonsCompleted} / ${ALL_TOPICS.length}`,
            sub: 'Across 6 academies',
            icon: <BookOpen className="w-4 h-4 text-[#078A84]" />,
          },
          {
            label: 'Topics Mastered',
            value: `${totalMastered}`,
            sub: '85%+ assessment verified',
            icon: <Sparkles className="w-4 h-4 text-[#047857]" />,
          },
        ].map((stat) => (
          <Card key={stat.label} padding="sm" className="flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#667085]">{stat.label}</span>
              <div className="p-1.5 rounded-lg bg-[#F7FAF9] border border-[#E6ECEB]">
                {stat.icon}
              </div>
            </div>
            <div className="mt-2">
              <p className="text-xl font-extrabold text-[#111827] tabular-nums">
                {stat.value}
              </p>
              <p className="text-[11px] text-[#667085] mt-0.5 truncate">{stat.sub}</p>
            </div>
          </Card>
        ))}
      </div>

      {/* SECTION B (Learning Overview) + SECTION C (Continue Learning) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* B. Learning Overview */}
        <Card className="lg:col-span-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <Badge tone="teal">Assigned Cohort Path</Badge>
              <span className="text-xs font-semibold text-[#667085]">
                {studentLevelInfo.title}
              </span>
            </div>

            <div>
              <h2 className="text-lg font-bold text-[#111827]">{activePath.title}</h2>
              <p className="text-xs text-[#667085] mt-0.5">{activePath.subtitle}</p>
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

        {/* C. Continue Learning */}
        <Card className="lg:col-span-7 bg-gradient-to-br from-white to-[#F2FAF9] flex flex-col justify-between space-y-5">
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
              <span>Estimated duration: {continueTarget.estimatedMinutes} mins</span>
              <span>•</span>
              <span>
                Reward: +{continueTarget.xpLesson} XP lesson · +{continueTarget.xpAssessment} XP quiz
              </span>
            </div>

            <ProgressBar
              value={continuePct}
              label={
                continueProg?.lessonCompleted
                  ? 'Lesson finished — ready for comprehension assessment'
                  : continueProg?.lessonStarted
                  ? `In progress · Step ${continueProg.currentStepIndex + 1} of ${
                      continueTarget.lessonSteps.length
                    }`
                  : 'Ready to begin · Step 1'
              }
              valueLabel={`${continuePct}%`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {continueProg?.lessonCompleted ? (
              <Button
                variant="primary"
                onClick={() => onOpenTopicQuiz(continueTarget.id)}
                leftIcon={<Play className="w-4 h-4" />}
              >
                Take Topic Assessment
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
        </Card>
      </div>

      {/* SECTION D (Markets Today) + SECTION E (Explore Financial Activities) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[#111827]">
              Markets & Financial Practice
            </h2>
            <p className="text-xs text-[#667085]">
              Connect classroom concepts to Indian market benchmarks and virtual simulations.
            </p>
          </div>
          <DisclosureBanner label="Demo market data — not live." />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* D. Markets Today (NIFTY 50 & SENSEX) */}
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {activeIndices.slice(0, 2).map((idx) => {
              const up = idx.changePercent >= 0;
              return (
                <Card
                  key={idx.id}
                  hoverable
                  onClick={() => onNavigateTab('markets', 'overview')}
                  className="flex flex-col justify-between space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[11px] font-semibold text-[#667085]">
                        {idx.exchange}
                      </span>
                      <h3 className="text-base font-extrabold text-[#111827]">
                        {idx.name}
                      </h3>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold tabular-nums ${
                        up
                          ? 'bg-[#ECFDF5] text-[#047857]'
                          : 'bg-[#FEF2F2] text-[#B91C1C]'
                      }`}
                    >
                      {up ? (
                        <TrendingUp className="w-3 h-3" />
                      ) : (
                        <TrendingDown className="w-3 h-3" />
                      )}
                      {formatSignedPercent(idx.changePercent)}
                    </span>
                  </div>

                  <div className="flex items-end justify-between gap-2 pt-1">
                    <div>
                      <p className="text-xl font-extrabold text-[#111827] tabular-nums">
                        {idx.value.toLocaleString('en-IN', {
                          minimumFractionDigits: 2,
                        })}
                      </p>
                      <p className="text-[11px] text-[#667085] tabular-nums">
                        {up ? '+' : ''}
                        {idx.change.toFixed(2)} pts (Demo)
                      </p>
                    </div>
                    <Sparkline data={idx.history1M} positive={up} width={96} height={34} />
                  </div>
                </Card>
              );
            })}
          </div>

          {/* E. Four Prominent Financial Activity Shortcuts */}
          <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              {
                title: 'Stocks',
                desc: 'Indian equities & fundamentals',
                icon: <TrendingUp className="w-5 h-5 text-[#078A84]" />,
                action: () => onNavigateTab('markets', 'stocks'),
              },
              {
                title: 'Mutual Funds',
                desc: 'Index, Equity, Debt & Hybrid',
                icon: <Layers className="w-5 h-5 text-[#078A84]" />,
                action: () => onNavigateTab('markets', 'funds'),
              },
              {
                title: 'SIP',
                desc: 'Calculator & virtual monthly plans',
                icon: <CalendarCheck2 className="w-5 h-5 text-[#078A84]" />,
                action: () => onNavigateTab('markets', 'sip'),
              },
              {
                title: 'Trading',
                desc: 'Virtual order desk & risk sizing',
                icon: <LineChart className="w-5 h-5 text-[#111827]" />,
                action: () => onNavigateTab('simulation', 'trading'),
              },
            ].map((item) => (
              <Card
                key={item.title}
                padding="sm"
                hoverable
                onClick={item.action}
                className="flex flex-col justify-between group"
              >
                <div className="flex items-center justify-between">
                  <div className="p-2 rounded-xl bg-[#F7FAF9] border border-[#E6ECEB] group-hover:bg-[#DDF4F1] transition">
                    {item.icon}
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[#667085] group-hover:text-[#078A84] transition" />
                </div>
                <div className="mt-4">
                  <p className="text-sm font-bold text-[#111827]">{item.title}</p>
                  <p className="text-[11px] text-[#667085] mt-0.5 leading-snug">
                    {item.desc}
                  </p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* SECTION F (Today's Learning Tasks) + SECTION H (Recommended Next Step) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* F. Today's Learning Tasks */}
        <Card className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#111827]">
                Today’s Learning Tasks
              </h2>
              <p className="text-xs text-[#667085]">
                Completing real lessons and assessments updates these automatically.
              </p>
            </div>
            <Badge tone="neutral">
              {state.dailyTasks.filter((d) => d.completed).length}/
              {state.dailyTasks.length} Done
            </Badge>
          </div>

          <div className="space-y-2.5">
            {state.dailyTasks.map((task) => {
              const handleTaskAction = () => {
                if (task.actionType === 'lesson') {
                  onOpenTopicLesson(continueTarget.id);
                } else if (task.actionType === 'quiz') {
                  onOpenTopicQuiz(continueTarget.id);
                } else {
                  onOpenTopicQuiz('t-budgeting');
                }
              };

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
                      <p className="text-xs text-[#667085]">{task.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 ml-8 sm:ml-0">
                    <Badge tone={task.completed ? 'success' : 'teal'}>
                      +{task.xpReward} XP
                    </Badge>
                    {!task.completed && (
                      <Button variant="outline" size="sm" onClick={handleTaskAction}>
                        Start
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* H. Recommended Next Step */}
        <Card className="lg:col-span-5 flex flex-col justify-between space-y-4 bg-[#111827] text-white border-[#111827]">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#078A84] text-white">
                <Compass className="w-3.5 h-3.5" />
                Recommended Next Step
              </span>
              <span className="text-xs text-[#94A3B8]">Prerequisite-verified</span>
            </div>

            <div>
              <h3 className="text-lg font-extrabold text-white">
                {recommendedNextTopic.title}
              </h3>
              <p className="text-xs text-[#CBD5E1] mt-1.5 leading-relaxed">
                {recommendedNextTopic.whyItMatters}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs text-[#E2E8F0] space-y-1">
              <p className="font-semibold text-[#5EEAD4]">Why this comes next:</p>
              <p className="leading-relaxed">
                {recommendedNextTopic.id === 't-emergency'
                  ? 'You mastered Saving & Goal Buckets. Completing Emergency Funds finishes Personal Finance and prepares you for Investing.'
                  : `Selected from your "${activePath.title}" roadmap based on your completed prerequisites.`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <Button
              variant="primary"
              className="w-full"
              onClick={() => onOpenTopicLesson(recommendedNextTopic.id)}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Open Recommended Topic
            </Button>
          </div>
        </Card>
      </div>

      {/* Subtle Campus Connection Footer Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-white border border-[#D9E2E1] text-xs text-[#364152]">
        <div className="flex items-center gap-2.5">
          <Landmark className="w-4 h-4 text-[#078A84] shrink-0" />
          <span>
            Want to apply what you’ve learned without risking real money? Your virtual
            practice balance currently holds{' '}
            <strong className="text-[#111827] tabular-nums">
              ₹{state.virtualCash.toLocaleString('en-IN')}
            </strong>{' '}
            available cash.
          </span>
        </div>
        <button
          type="button"
          onClick={() => onNavigateTab('simulation')}
          className="font-bold text-[#078A84] hover:underline cursor-pointer"
        >
          Go to Virtual Simulation →
        </button>
      </div>
    </div>
  );
};
