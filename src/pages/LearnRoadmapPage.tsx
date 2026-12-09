import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  Coins,
  FileCheck2,
  Landmark,
  Lock,
  Play,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useFinacate } from '../context/FinacateContext';
import { ACADEMIES, ALL_TOPICS, LEARNING_PATHS, TOPIC_MAP } from '../data/curriculum';
import type { Topic } from '../types/finacate';
import {
  Badge,
  Button,
  Card,
  MasteryBadge,
  Modal,
  ProgressBar,
  TopicStatusBadge,
} from '../components/ui/DesignSystem';

interface LearnRoadmapPageProps {
  onOpenLesson: (topicId: string) => void;
  onOpenQuiz: (topicId: string) => void;
}

const iconForAcademy = (name: string) => {
  switch (name) {
    case 'Coins':
      return <Coins className="w-5 h-5 text-[#078A84]" />;
    case 'Wallet':
      return <Wallet className="w-5 h-5 text-[#078A84]" />;
    case 'Landmark':
      return <Landmark className="w-5 h-5 text-[#078A84]" />;
    case 'TrendingUp':
      return <TrendingUp className="w-5 h-5 text-[#078A84]" />;
    case 'BarChart3':
      return <BarChart3 className="w-5 h-5 text-[#078A84]" />;
    default:
      return <ShieldCheck className="w-5 h-5 text-[#078A84]" />;
  }
};

export const LearnRoadmapPage: React.FC<LearnRoadmapPageProps> = ({
  onOpenLesson,
  onOpenQuiz,
}) => {
  const { state, getTopicStatus, isTopicUnlocked, hasTopicComprehension } =
    useFinacate();
  const [selectedPreviewTopic, setSelectedPreviewTopic] = useState<Topic | null>(null);
  const [filterMode, setFilterMode] = useState<'all' | 'assigned' | 'review'>('all');

  const activePath =
    LEARNING_PATHS.find((lp) => lp.id === state.assignedPathId) ??
    LEARNING_PATHS[0];

  const progressValues = Object.values(state.topicProgress);
  const masteryCounts = {
    mastered: progressValues.filter((p) => p.mastery === 'mastered').length,
    proficient: progressValues.filter((p) => p.mastery === 'proficient').length,
    learning: progressValues.filter((p) => p.mastery === 'learning').length,
    introduced: progressValues.filter((p) => p.mastery === 'introduced').length,
  };

  // Weak / Recommended Review topics: unlocked, lesson completed, assessed < 85%
  const reviewTopics = ALL_TOPICS.filter((t) => {
    const p = state.topicProgress[t.id];
    return (
      isTopicUnlocked(t.id) &&
      p &&
      p.lessonCompleted &&
      p.bestScorePercent !== null &&
      p.bestScorePercent < 85
    );
  });

  // Align assigned pathway progress 1:1 with StudentHomePage (e.g. 5/13 = 38%)
  const completedInPath = activePath.requiredTopicIds.filter((tid) => {
    const p = state.topicProgress[tid];
    return (
      p &&
      (p.lessonCompleted ||
        p.mastery === 'proficient' ||
        p.mastery === 'mastered')
    );
  }).length;
  const pathTotal = activePath.requiredTopicIds.length;
  const pathPct = pathTotal > 0 ? Math.round((completedInPath / pathTotal) * 100) : 0;

  return (
    <div className="space-y-6 sm:space-y-8 animate-page-enter">
      {/* Header & Path Banner */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge tone="teal">Structured Curriculum Roadmap</Badge>
            <span className="text-xs text-[#667085]">
              Learn → Understand → Practise → Assess → Master
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
            Financial Capability Roadmap
          </h1>
          <p className="text-sm text-[#364152] mt-1 max-w-2xl">
            Topics connect progressively. Foundational money, saving, and risk concepts
            unlock advanced investing and trading-discipline modules.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 p-1 bg-white rounded-xl border border-[#D9E2E1]">
          {[
            { id: 'all' as const, label: `All Academies (${ALL_TOPICS.length})` },
            {
              id: 'assigned' as const,
              label: `Cohort Path (${pathTotal})`,
            },
            { id: 'review' as const, label: `Review (${reviewTopics.length})` },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterMode(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                filterMode === f.id
                  ? 'bg-[#111827] text-white'
                  : 'text-[#667085] hover:text-[#111827]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Mastery & Progress Overview Card */}
      <Card className="space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-6 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#056C69]">
                Assigned Path: {activePath.title}
              </span>
              <span className="text-xs text-[#667085] tabular-nums">
                {completedInPath} of {pathTotal} path topics done
              </span>
            </div>
            <ProgressBar
              value={pathPct}
              label="Assigned Pathway Completion"
              valueLabel={`${pathPct}%`}
            />
            <p className="text-xs text-[#667085]">
              Mastery rules: <strong>Introduced</strong> (started) →{' '}
              <strong>Learning</strong> (lesson finished) → <strong>Proficient</strong>{' '}
              (60–84% quiz) → <strong>Mastered</strong> (85%+ quiz).
            </p>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              {
                label: 'Mastered',
                count: masteryCounts.mastered,
                sub: '85%+ score',
                cls: 'bg-[#ECFDF5] border-[#A7F3D0] text-[#047857]',
              },
              {
                label: 'Proficient',
                count: masteryCounts.proficient,
                sub: '60–84% score',
                cls: 'bg-[#DDF4F1] border-[#B6E6E0] text-[#056C69]',
              },
              {
                label: 'Learning',
                count: masteryCounts.learning,
                sub: 'Needs quiz',
                cls: 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]',
              },
              {
                label: 'Introduced',
                count: masteryCounts.introduced,
                sub: 'In lesson',
                cls: 'bg-[#F7FAF9] border-[#D9E2E1] text-[#364152]',
              },
            ].map((m) => (
              <div key={m.label} className={`p-3 rounded-xl border ${m.cls}`}>
                <p className="text-xl font-extrabold tabular-nums">{m.count}</p>
                <p className="text-xs font-bold mt-0.5">{m.label}</p>
                <p className="text-[10px] opacity-80">{m.sub}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Recommended Review Strip if weak/proficient topics exist */}
        {reviewTopics.length > 0 && (
          <div className="pt-4 border-t border-[#E6ECEB] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs">
              <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0" />
              <span className="text-[#364152]">
                <strong className="text-[#111827]">Recommended Review:</strong>{' '}
                {reviewTopics
                  .map(
                    (rt) =>
                      `${rt.shortTitle} (${state.topicProgress[rt.id]?.bestScorePercent}%)`
                  )
                  .join(', ')}{' '}
                — score 85%+ to reach Mastered status.
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onOpenQuiz(reviewTopics[0].id)}
            >
              Retake {reviewTopics[0].shortTitle} Quiz
            </Button>
          </div>
        )}
      </Card>

      {/* Connected Visual Roadmap by Academy */}
      <div className="relative space-y-6">
        {ACADEMIES.map((academy, acadIdx) => {
          const rawTopics = academy.topicIds
            .map((tid) => TOPIC_MAP[tid])
            .filter(Boolean);

          const filteredTopics = rawTopics.filter((t) => {
            if (filterMode === 'assigned') {
              return activePath.requiredTopicIds.includes(t.id);
            }
            if (filterMode === 'review') {
              const p = state.topicProgress[t.id];
              return (
                isTopicUnlocked(t.id) &&
                p &&
                p.lessonCompleted &&
                p.bestScorePercent !== null &&
                p.bestScorePercent < 85
              );
            }
            return true;
          });

          if (filteredTopics.length === 0) return null;

          const acadDone = rawTopics.filter(
            (t) => state.topicProgress[t.id]?.lessonCompleted
          ).length;

          return (
            <div key={academy.id} className="relative">
              {acadIdx < ACADEMIES.length - 1 && (
                <div
                  className="hidden sm:block absolute left-7 top-16 -bottom-6 w-0.5 bg-[#D9E2E1] z-0"
                  aria-hidden="true"
                />
              )}

              <Card className="relative z-10 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E6ECEB]">
                  <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-2xl bg-[#EEF8F7] border border-[#B6E6E0] flex items-center justify-center shrink-0">
                      {iconForAcademy(academy.iconName)}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-[#056C69]">
                          Academy {academy.number} · {academy.levelLabel}
                        </span>
                        {activePath.academyIds.includes(academy.id) && (
                          <Badge tone="neutral">In Assigned Path</Badge>
                        )}
                      </div>
                      <h2 className="text-xl font-extrabold text-[#111827] mt-0.5">
                        {academy.title}
                      </h2>
                      <p className="text-xs text-[#364152] mt-0.5 max-w-2xl">
                        {academy.description}
                      </p>
                    </div>
                  </div>

                  <div className="w-full sm:w-44">
                    <ProgressBar
                      size="sm"
                      value={(acadDone / rawTopics.length) * 100}
                      label="Academy progress"
                      valueLabel={`${acadDone}/${rawTopics.length}`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredTopics.map((topic) => {
                    const status = getTopicStatus(topic.id);
                    const prog = state.topicProgress[topic.id];
                    const locked = !isTopicUnlocked(topic.id);

                    return (
                      <div
                        key={topic.id}
                        onClick={() => {
                          if (locked) {
                            setSelectedPreviewTopic(topic);
                          }
                        }}
                        className={`rounded-2xl border p-4 sm:p-5 flex flex-col justify-between transition ${
                          locked
                            ? 'bg-[#F7FAF9] border-[#E2E8E7] cursor-pointer hover:border-[#CBD5E1]'
                            : status === 'mastered'
                            ? 'bg-white border-[#A7F3D0] shadow-2xs'
                            : 'bg-white border-[#D9E2E1] hover:border-[#078A84]/50'
                        }`}
                      >
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-bold text-[#667085] tabular-nums">
                                Topic {topic.order} · Level {topic.level}
                              </span>
                              <TopicStatusBadge status={status} />
                            </div>
                            {!locked && (
                              <MasteryBadge mastery={prog?.mastery ?? 'not_started'} />
                            )}
                          </div>

                          <h3
                            className={`text-base font-bold ${
                              locked ? 'text-[#364152]' : 'text-[#111827]'
                            }`}
                          >
                            {topic.title}
                          </h3>

                          <p className="text-xs text-[#667085] leading-relaxed">
                            {topic.summary}
                          </p>

                          {locked && (
                            <div className="p-2.5 rounded-xl bg-white border border-[#E2E8E7] flex items-start gap-2 text-xs text-[#364152]">
                              <Lock className="w-3.5 h-3.5 text-[#667085] mt-0.5 shrink-0" />
                              <span>
                                <strong>Prerequisite:</strong>{' '}
                                {topic.prerequisiteExplanation}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="pt-4 mt-4 border-t border-[#E6ECEB] flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-3 text-xs text-[#667085] tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              {topic.estimatedMinutes}m
                            </span>
                            {prog?.bestScorePercent !== null &&
                              prog?.bestScorePercent !== undefined && (
                                <span className="inline-flex items-center gap-1 font-semibold text-[#111827]">
                                  <FileCheck2 className="w-3.5 h-3.5 text-[#078A84]" />
                                  Best Quiz: {prog.bestScorePercent}%
                                </span>
                              )}
                          </div>

                          {locked ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedPreviewTopic(topic);
                              }}
                              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                            >
                              View Prerequisites
                            </Button>
                          ) : (
                            <div className="flex items-center gap-2">
                              <Button
                                variant={prog?.lessonCompleted ? 'outline' : 'primary'}
                                size="sm"
                                onClick={() => onOpenLesson(topic.id)}
                                leftIcon={
                                  prog?.lessonCompleted ? (
                                    <BookOpen className="w-3.5 h-3.5" />
                                  ) : (
                                    <Play className="w-3.5 h-3.5" />
                                  )
                                }
                              >
                                {prog?.lessonCompleted
                                  ? 'Lesson'
                                  : prog?.lessonStarted
                                  ? 'Continue'
                                  : 'Start'}
                              </Button>
                              <Button
                                variant={
                                  prog?.lessonCompleted && prog.mastery !== 'mastered'
                                    ? 'primary'
                                    : 'outline'
                                }
                                size="sm"
                                disabled={!prog?.lessonCompleted}
                                title={
                                  prog?.lessonCompleted
                                    ? 'Open topic comprehension assessment'
                                    : 'Complete the lesson steps first to unlock this assessment'
                                }
                                onClick={() => {
                                  if (prog?.lessonCompleted) {
                                    onOpenQuiz(topic.id);
                                  }
                                }}
                                leftIcon={
                                  !prog?.lessonCompleted ? (
                                    <Lock className="w-3.5 h-3.5" />
                                  ) : prog.mastery === 'mastered' ? (
                                    <Sparkles className="w-3.5 h-3.5" />
                                  ) : (
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                  )
                                }
                              >
                                {!prog?.lessonCompleted
                                  ? 'Assess after lesson'
                                  : prog.attemptsCount
                                  ? 'Retake Quiz'
                                  : 'Assess'}
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>
          );
        })}
      </div>

      {/* Locked Topic Exploration & Prerequisite Modal */}
      <Modal
        open={Boolean(selectedPreviewTopic)}
        onClose={() => setSelectedPreviewTopic(null)}
        title={selectedPreviewTopic?.title ?? 'Topic Preview'}
        subtitle="Prerequisite-gated progression — build foundations before advancing"
      >
        {selectedPreviewTopic && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] flex items-start gap-2.5 text-xs text-[#92400E]">
              <Lock className="w-4 h-4 mt-0.5 shrink-0" />
              <div>
                <p className="font-bold">Why this topic is currently locked</p>
                <p className="mt-0.5 leading-relaxed">
                  {selectedPreviewTopic.prerequisiteExplanation}
                </p>
              </div>
            </div>

            <div className="space-y-2 text-sm text-[#364152]">
              <p className="font-bold text-[#111827]">What you will learn here</p>
              <p className="text-xs leading-relaxed">{selectedPreviewTopic.summary}</p>
              <p className="text-xs leading-relaxed text-[#056C69] font-medium">
                Why it matters: {selectedPreviewTopic.whyItMatters}
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold text-[#111827]">
                Required Foundation Topics:
              </p>
              <div className="space-y-2">
                {selectedPreviewTopic.prerequisiteTopicIds.map((preId) => {
                  const preTopic = TOPIC_MAP[preId];
                  if (!preTopic) return null;
                  const preUnlocked = isTopicUnlocked(preId);
                  const preProg = state.topicProgress[preId];
                  const preDone = hasTopicComprehension(preId);
                  const preLessonCompleted = Boolean(preProg?.lessonCompleted);

                  return (
                    <div
                      key={preId}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F7FAF9] border border-[#D9E2E1] text-xs"
                    >
                      <div>
                        <p className="font-bold text-[#111827]">{preTopic.title}</p>
                        <p className="text-[#667085]">
                          Status:{' '}
                          {preDone
                            ? 'Comprehension verified (60%+) ✓'
                            : preUnlocked && preLessonCompleted
                            ? 'Lesson complete — pass quiz (60%+) to unlock'
                            : preUnlocked
                            ? 'Available now'
                            : 'Complete earlier foundations first'}
                        </p>
                      </div>
                      {preUnlocked && !preDone && (
                        <Button
                          size="sm"
                          onClick={() => {
                            setSelectedPreviewTopic(null);
                            if (preLessonCompleted) {
                              onOpenQuiz(preId);
                            } else {
                              onOpenLesson(preId);
                            }
                          }}
                        >
                          {preLessonCompleted
                            ? 'Take Foundation Quiz'
                            : 'Start Foundation'}
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button variant="outline" onClick={() => setSelectedPreviewTopic(null)}>
                Return to Roadmap
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
