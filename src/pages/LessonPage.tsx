import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  HelpCircle,
  Lightbulb,
  Sparkles,
  X,
} from 'lucide-react';
import { useFinacate } from '../context/FinacateContext';
import { ACADEMIES, TOPIC_MAP } from '../data/curriculum';
import {
  Badge,
  Button,
  Card,
  MasteryBadge,
  ProgressBar,
} from '../components/ui/DesignSystem';
import { InteractivePracticeWidget } from '../components/learning/InteractivePracticeWidget';

interface LessonPageProps {
  topicId: string;
  onExit: () => void;
  onProceedToQuiz: (topicId: string) => void;
}

export const LessonPage: React.FC<LessonPageProps> = ({
  topicId,
  onExit,
  onProceedToQuiz,
}) => {
  const { state, startOrUpdateLessonStep, completeLesson } = useFinacate();
  const topic = TOPIC_MAP[topicId];
  const prog = state.topicProgress[topicId];

  const totalSteps = (topic?.lessonSteps.length ?? 7) + 1; // +1 for Step 8: Continue to Assessment
  const [stepIdx, setStepIdx] = useState<number>(() => {
    if (!prog) return 0;
    if (prog.lessonCompleted) return 0; // Let user review from Step 1 cleanly
    return Math.min(prog.currentStepIndex, (topic?.lessonSteps.length ?? 1) - 1);
  });

  const [selectedInlineOption, setSelectedInlineOption] = useState<number | null>(null);
  const [inlineSubmitted, setInlineSubmitted] = useState(false);
  const [completionXpEarned, setCompletionXpEarned] = useState<number | null>(null);

  const changeStep = (nextIdx: number) => {
    setSelectedInlineOption(null);
    setInlineSubmitted(false);
    setStepIdx(nextIdx);
  };

  useEffect(() => {
    if (topic && stepIdx < topic.lessonSteps.length) {
      startOrUpdateLessonStep(topicId, stepIdx);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIdx, topicId]);

  if (!topic) return null;
  const academy = ACADEMIES.find((a) => a.id === topic.academyId);
  const isFinalAssessmentGate = stepIdx >= topic.lessonSteps.length;
  const currentStep = !isFinalAssessmentGate ? topic.lessonSteps[stepIdx] : null;
  const maxReachedStepIdx = prog?.lessonCompleted
    ? topic.lessonSteps.length - 1
    : Math.max(stepIdx, prog?.currentStepIndex ?? 0);
  const canOpenAssessmentGate = Boolean(prog?.lessonCompleted);

  const handleNext = () => {
    if (stepIdx < topic.lessonSteps.length - 1) {
      changeStep(stepIdx + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (stepIdx === topic.lessonSteps.length - 1) {
      const res = completeLesson(topic.id);
      setCompletionXpEarned(res.xpEarned);
      changeStep(topic.lessonSteps.length);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePrev = () => {
    if (stepIdx > 0) {
      changeStep(stepIdx - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-page-enter">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#364152] hover:text-[#111827] px-3 py-1.5 rounded-lg bg-white border border-[#D9E2E1] cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
          Exit Lesson
        </button>

        <div className="flex items-center gap-2">
          <Badge tone="teal">{academy?.title}</Badge>
          <MasteryBadge mastery={prog?.mastery ?? 'introduced'} />
        </div>
      </div>

      {/* Title & Step Progress */}
      <Card padding="sm" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-lg sm:text-xl font-extrabold text-[#111827]">
            {topic.title}
          </h1>
          <span className="text-xs font-bold text-[#056C69] tabular-nums">
            Step {stepIdx + 1} of {totalSteps}
          </span>
        </div>

        <ProgressBar
          size="sm"
          value={((stepIdx + 1) / totalSteps) * 100}
        />

        {/* Clickable Step Breadcrumbs (forward unread steps & assessment gate locked until earned) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {topic.lessonSteps.map((s, idx) => {
            const stepReachable = idx <= maxReachedStepIdx;
            return (
              <button
                key={s.id}
                type="button"
                disabled={!stepReachable}
                onClick={() => {
                  if (stepReachable) changeStep(idx);
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition ${
                  idx === stepIdx
                    ? 'bg-[#111827] text-white cursor-pointer'
                    : stepReachable
                    ? 'bg-[#EEF8F7] text-[#056C69] cursor-pointer'
                    : 'bg-[#F7FAF9] text-[#94A3B8] opacity-65 cursor-not-allowed'
                }`}
              >
                {s.label}
              </button>
            );
          })}
          <button
            type="button"
            disabled={!canOpenAssessmentGate}
            title={
              canOpenAssessmentGate
                ? 'Proceed to Assessment Gate'
                : 'Complete all lesson steps first to unlock the assessment'
            }
            onClick={() => {
              if (canOpenAssessmentGate) {
                changeStep(topic.lessonSteps.length);
              }
            }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition ${
              isFinalAssessmentGate
                ? 'bg-[#078A84] text-white cursor-pointer'
                : canOpenAssessmentGate
                ? 'bg-[#EEF8F7] text-[#056C69] cursor-pointer'
                : 'bg-[#F7FAF9] text-[#94A3B8] opacity-65 cursor-not-allowed'
            }`}
          >
            8. Assessment
          </button>
        </div>
      </Card>

      {/* Main Lesson Content Area */}
      {!isFinalAssessmentGate && currentStep ? (
        <Card padding="lg" className="space-y-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#078A84]">
              {currentStep.label}
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#111827] mt-1">
              {currentStep.heading}
            </h2>
          </div>

          <div className="space-y-3.5 text-sm sm:text-base text-[#364152] leading-relaxed">
            {currentStep.body.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>

          {/* Key Bullet Points */}
          {currentStep.keyPoints && (
            <div className="space-y-2.5 p-4 rounded-2xl bg-[#F7FAF9] border border-[#E6ECEB]">
              {currentStep.keyPoints.map((kp, i) => (
                <div key={i} className="flex items-start gap-2.5 text-sm text-[#111827]">
                  <CheckCircle2 className="w-4 h-4 text-[#078A84] mt-0.5 shrink-0" />
                  <span>{kp}</span>
                </div>
              ))}
            </div>
          )}

          {/* Connected Diagram Nodes */}
          {currentStep.diagramNodes && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {currentStep.diagramNodes.map((node, i) => (
                <div
                  key={node.title}
                  className="p-4 rounded-xl bg-[#EEF8F7] border border-[#B6E6E0] relative"
                >
                  <span className="text-[11px] font-bold text-[#078A84]">
                    0{i + 1}
                  </span>
                  <p className="text-sm font-bold text-[#111827] mt-0.5">
                    {node.title}
                  </p>
                  <p className="text-xs text-[#364152] mt-1 leading-snug">
                    {node.subtitle}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Comparison Table */}
          {currentStep.comparisonTable && (
            <div className="overflow-x-auto rounded-xl border border-[#D9E2E1]">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-[#111827] text-white">
                    {currentStep.comparisonTable.headers.map((h) => (
                      <th key={h} className="py-2.5 px-3.5 font-semibold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6ECEB]">
                  {currentStep.comparisonTable.rows.map((row, ri) => (
                    <tr key={ri} className="odd:bg-white even:bg-[#F7FAF9]">
                      {row.map((cell, ci) => (
                        <td
                          key={ci}
                          className={`py-2.5 px-3.5 ${
                            ci === 0
                              ? 'font-bold text-[#111827]'
                              : 'text-[#364152]'
                          }`}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Callout Box */}
          {currentStep.callout && (
            <div
              className={`p-4 rounded-2xl border flex items-start gap-3 ${
                currentStep.callout.tone === 'amber'
                  ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                  : 'bg-[#EEF8F7] border-[#B6E6E0] text-[#056C69]'
              }`}
            >
              <Lightbulb className="w-5 h-5 mt-0.5 shrink-0" />
              <div className="text-xs sm:text-sm">
                <p className="font-bold">{currentStep.callout.title}</p>
                <p className="mt-1 leading-relaxed">{currentStep.callout.text}</p>
              </div>
            </div>
          )}

          {/* Interactive Practice Widget */}
          {currentStep.practice && (
            <InteractivePracticeWidget config={currentStep.practice} />
          )}

          {/* Inline Knowledge Check */}
          {currentStep.inlineCheck && (
            <div className="p-5 rounded-2xl bg-[#F7FAF9] border border-[#D9E2E1] space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold text-[#056C69]">
                <HelpCircle className="w-4 h-4" />
                Inline Check for Understanding
              </div>
              <p className="text-sm font-bold text-[#111827]">
                {currentStep.inlineCheck.question}
              </p>
              <div className="space-y-2">
                {currentStep.inlineCheck.options.map((opt, idx) => {
                  const isSelected = selectedInlineOption === idx;
                  const isRight = idx === currentStep.inlineCheck!.correctIndex;

                  let cls =
                    'bg-white border-[#D9E2E1] text-[#364152] hover:border-[#078A84]';
                  if (inlineSubmitted) {
                    if (isRight) {
                      cls = 'bg-[#ECFDF5] border-[#047857] text-[#065F46] font-semibold';
                    } else if (isSelected && !isRight) {
                      cls = 'bg-[#FEF2F2] border-[#DC2626] text-[#991B1B]';
                    }
                  } else if (isSelected) {
                    cls = 'bg-[#EEF8F7] border-[#078A84] text-[#056C69] font-semibold';
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={inlineSubmitted}
                      onClick={() => setSelectedInlineOption(idx)}
                      className={`w-full text-left p-3.5 rounded-xl border text-xs sm:text-sm transition cursor-pointer ${cls}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {!inlineSubmitted ? (
                <Button
                  size="sm"
                  disabled={selectedInlineOption === null}
                  onClick={() => setInlineSubmitted(true)}
                >
                  Check Answer
                </Button>
              ) : (
                <div className="p-3.5 rounded-xl bg-white border border-[#D9E2E1] text-xs space-y-1">
                  <p className="font-bold text-[#111827]">
                    {selectedInlineOption === currentStep.inlineCheck.correctIndex
                      ? 'Spot on! You’ve got the core distinction.'
                      : 'Not quite yet — review the key idea below:'}
                  </p>
                  <p className="text-[#364152] leading-relaxed">
                    {currentStep.inlineCheck.explanation}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Navigation Controls */}
          <div className="pt-4 border-t border-[#E6ECEB] flex items-center justify-between gap-3">
            <Button
              variant="outline"
              onClick={handlePrev}
              disabled={stepIdx === 0}
              leftIcon={<ArrowLeft className="w-4 h-4" />}
            >
              Previous
            </Button>

            <Button
              variant="primary"
              onClick={handleNext}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              {stepIdx === topic.lessonSteps.length - 1
                ? 'Complete Lesson'
                : 'Next Step'}
            </Button>
          </div>
        </Card>
      ) : (
        /* Step 8: Continue to Assessment Gate */
        <Card padding="lg" className="text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#DDF4F1] text-[#056C69] flex items-center justify-center">
            <Sparkles className="w-7 h-7" />
          </div>

          <div className="space-y-2 max-w-lg mx-auto">
            <Badge tone="success">8. Lesson Complete</Badge>
            <h2 className="text-2xl font-extrabold text-[#111827]">
              Ready to check your understanding?
            </h2>
            <p className="text-sm text-[#364152] leading-relaxed">
              In Finacate, completing reading material sets your status to{' '}
              <strong>Learning</strong>. Pass the short {topic.assessmentQuestions.length}
              -question assessment to earn <strong>Proficient (60%+)</strong> or{' '}
              <strong>Mastered (85%+)</strong> status and unlock downstream topics.
            </p>
            {completionXpEarned !== null && completionXpEarned > 0 && (
              <p className="text-xs font-bold text-[#056C69]">
                +{completionXpEarned} XP earned for completing this lesson!
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button
              variant="outline"
              onClick={handlePrev}
              leftIcon={<ArrowLeft className="w-4 h-4" />}
            >
              Back to Summary
            </Button>
            <Button
              variant="primary"
              size="lg"
              onClick={() => onProceedToQuiz(topic.id)}
              leftIcon={<FileCheck2 className="w-4 h-4" />}
            >
              Continue to Assessment ({topic.assessmentQuestions.length} Questions)
            </Button>
            <Button variant="ghost" onClick={onExit}>
              Return to Roadmap
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
};
