import React, { useState } from 'react';
import {
  Award,
  Building2,
  CheckCircle2,
  Flame,
  GraduationCap,
  Lock,
  LogOut,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useFinacate } from '../context/FinacateContext';
import { ALL_TOPICS, DEMO_INSTITUTION, LEARNING_PATHS } from '../data/curriculum';
import {
  Badge,
  Button,
  Card,
  MasteryBadge,
  Modal,
  ProgressBar,
} from '../components/ui/DesignSystem';

export const ProfilePage: React.FC = () => {
  const {
    state,
    supabaseStatus,
    cloudSyncError,
    studentLevelInfo,
    loginAs,
    logout,
    resetDemoData,
  } = useFinacate();
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [resetBanner, setResetBanner] = useState(false);

  const activePath =
    LEARNING_PATHS.find((lp) => lp.id === state.assignedPathId) ??
    LEARNING_PATHS[0];

  const progressValues = Object.values(state.topicProgress);
  const completedLessons = progressValues.filter((p) => p.lessonCompleted).length;
  const masteredCount = progressValues.filter((p) => p.mastery === 'mastered').length;
  const assessedTopics = ALL_TOPICS.filter(
    (t) => state.topicProgress[t.id]?.bestScorePercent !== null
  );
  const avgQuizScore =
    assessedTopics.length > 0
      ? Math.round(
          assessedTopics.reduce(
            (sum, t) => sum + (state.topicProgress[t.id]?.bestScorePercent ?? 0),
            0
          ) / assessedTopics.length
        )
      : 0;

  return (
    <div className="space-y-6 sm:space-y-8 animate-page-enter">
      {/* Profile Identity Header */}
      <Card padding="lg" className="flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-[#111827] text-white text-xl font-extrabold flex items-center justify-center shrink-0">
            {state.studentProfile.avatarInitials}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold text-[#111827]">
                {state.studentProfile.name}
              </h1>
              <Badge tone="teal">{state.studentProfile.studentCode}</Badge>
            </div>
            <p className="text-sm text-[#364152] mt-0.5">
              {state.studentProfile.program} · {state.studentProfile.semester}
            </p>
            <p className="text-xs text-[#667085] mt-1 flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-[#078A84]" />
              {DEMO_INSTITUTION.name} ({DEMO_INSTITUTION.cohortName})
            </p>
          </div>
        </div>

        <div className="w-full sm:w-72 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#111827]">{studentLevelInfo.title}</span>
            <span className="text-[#056C69] font-bold tabular-nums">
              {state.xp} / {studentLevelInfo.nextLevelXp} XP
            </span>
          </div>
          <ProgressBar value={studentLevelInfo.progressPercent} size="sm" />
          <p className="text-[11px] text-[#667085]">
            Assigned Path: <strong>{activePath.title}</strong>
          </p>
        </div>
      </Card>

      {resetBanner && (
        <div className="p-3.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-bold text-[#065F46]">
          Demonstration data has been restored to its clean starting state.
        </div>
      )}

      {/* Unified Capability Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        <Card padding="sm">
          <p className="text-xs text-[#667085]">Total XP Earned</p>
          <p className="text-2xl font-extrabold text-[#111827] mt-1 flex items-center gap-2">
            {state.xp}
            <Award className="w-4 h-4 text-[#078A84]" />
          </p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-[#667085]">Learning Streak</p>
          <p className="text-2xl font-extrabold text-[#111827] mt-1 flex items-center gap-2">
            {state.streakDays} days
            <Flame className="w-4 h-4 text-[#D97706]" />
          </p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-[#667085]">Completed Lessons</p>
          <p className="text-2xl font-extrabold text-[#111827] mt-1">
            {completedLessons} / {ALL_TOPICS.length}
          </p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-[#667085]">Avg Assessment Score</p>
          <p className="text-2xl font-extrabold text-[#056C69] mt-1">
            {avgQuizScore}% ({masteredCount} mastered)
          </p>
        </Card>
      </div>

      {/* Achievements Grid */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-[#111827]">
              Capability Milestones &amp; Achievements
            </h2>
            <p className="text-xs text-[#667085]">
              Milestones unlock directly from real lessons, comprehension scores, and guided decision practice.
            </p>
          </div>
          <Badge tone="teal">
            {state.achievements.filter((a) => a.unlocked).length} /{' '}
            {state.achievements.length} Unlocked
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {state.achievements.map((ach) => (
            <div
              key={ach.id}
              className={`p-4 rounded-2xl border flex flex-col justify-between space-y-3 ${
                ach.unlocked
                  ? 'bg-white border-[#B6E6E0]'
                  : 'bg-[#F7FAF9] border-[#E6ECEB] opacity-75'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Badge tone={ach.unlocked ? 'teal' : 'neutral'}>
                    {ach.category}
                  </Badge>
                  {ach.unlocked ? (
                    <Sparkles className="w-4 h-4 text-[#078A84]" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-[#667085]" />
                  )}
                </div>
                <p className="text-sm font-bold text-[#111827]">{ach.title}</p>
                <p className="text-xs text-[#667085] leading-relaxed">
                  {ach.description}
                </p>
              </div>
              <p className="text-[11px] font-semibold text-[#056C69]">
                {ach.unlocked ? `Unlocked · ${ach.unlockedAt}` : 'Complete action to unlock'}
              </p>
            </div>
          ))}
        </div>
      </Card>

      {/* Assessment & Mastery Record */}
      <Card padding="none" className="overflow-hidden">
        <div className="p-5 border-b border-[#E6ECEB]">
          <h2 className="text-base font-bold text-[#111827]">
            Assessment &amp; Topic Mastery Transcript
          </h2>
          <p className="text-xs text-[#667085]">
            Distinguishes passive lesson completion from verified comprehension
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#F7FAF9] text-[#667085] border-b border-[#E6ECEB]">
                <th className="py-3 px-4 font-semibold">Topic</th>
                <th className="py-3 px-4 font-semibold">Lesson</th>
                <th className="py-3 px-4 font-semibold">Best Quiz Score</th>
                <th className="py-3 px-4 font-semibold">Attempts</th>
                <th className="py-3 px-4 font-semibold">Mastery State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6ECEB] tabular-nums">
              {ALL_TOPICS.map((t) => {
                const p = state.topicProgress[t.id];
                return (
                  <tr key={t.id} className="hover:bg-[#F7FAF9]">
                    <td className="py-3 px-4 font-semibold text-[#111827]">
                      {t.title}
                    </td>
                    <td className="py-3 px-4">
                      {p?.lessonCompleted ? (
                        <span className="inline-flex items-center gap-1 text-[#047857] font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Done
                        </span>
                      ) : p?.lessonStarted ? (
                        <span className="text-[#B45309] font-semibold">In progress</span>
                      ) : (
                        <span className="text-[#667085]">Not started</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-bold">
                      {p?.bestScorePercent !== null && p?.bestScorePercent !== undefined
                        ? `${p.bestScorePercent}%`
                        : '—'}
                    </td>
                    <td className="py-3 px-4 text-[#667085]">
                      {p?.attemptsCount ?? 0}
                    </td>
                    <td className="py-3 px-4">
                      <MasteryBadge mastery={p?.mastery ?? 'not_started'} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Demonstration & Session Settings */}
      <Card className="flex flex-wrap items-center justify-between gap-4 bg-[#F7FAF9]">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-[#111827]">
              Demonstration &amp; Session Controls
            </h3>
            <Badge
              tone={
                supabaseStatus.authenticated
                  ? 'success'
                  : supabaseStatus.schemaReady
                  ? 'teal'
                  : supabaseStatus.configured
                  ? 'warning'
                  : 'neutral'
              }
            >
              {supabaseStatus.authenticated
                ? 'Supabase Cloud · Authenticated'
                : supabaseStatus.schemaReady
                ? 'Supabase Ready · Local Demo Preview'
                : supabaseStatus.configured
                ? 'Supabase Reached · Pending SQL Migration'
                : 'Local Demo Mode'}
            </Badge>
          </div>
          <p className="text-xs text-[#667085]">
            {cloudSyncError
              ? `Cloud sync warning: ${cloudSyncError}`
              : supabaseStatus.detail}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => loginAs('educator')}
            leftIcon={<Building2 className="w-3.5 h-3.5" />}
          >
            Switch to Educator Demo
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => setConfirmResetOpen(true)}
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
          >
            Reset Demo Data
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={logout}
            leftIcon={<LogOut className="w-3.5 h-3.5" />}
          >
            Sign Out
          </Button>
        </div>
      </Card>

      <Modal
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="Restore Initial Demonstration Data?"
        subtitle="Resets lessons, quiz scores, XP, decision scenarios, and cohort pathway assignments back to baseline"
      >
        <div className="space-y-4 text-sm text-[#364152]">
          <p>
            This will restore Alex Mathew’s Stage 2 learning progress, mastery
            transcript, guided decision practice history, and cohort pathway
            assignment to the clean demonstration baseline.
          </p>
          <div className="flex justify-end gap-2.5">
            <Button variant="outline" onClick={() => setConfirmResetOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                resetDemoData();
                setConfirmResetOpen(false);
                setResetBanner(true);
                setTimeout(() => setResetBanner(false), 3500);
              }}
            >
              Confirm Reset
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
