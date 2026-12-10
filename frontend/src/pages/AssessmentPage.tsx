import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Home,
  RotateCcw,
  Sparkles,
  Unlock,
  X,
  XCircle,
} from 'lucide-react';
import { useFinacate } from '../context/FinacateContext';
import { TOPIC_MAP } from '../data/curriculum';
import type { MasteryState } from '../types/finacate';
import {
  Badge,
  Button,
  Card,
  MasteryBadge,
  ProgressBar,
} from '../components/ui/DesignSystem';

interface AssessmentPageProps {
  topicId: string;
  onExitToRoadmap: () => void;
  onOpenLessonReview: (topicId: string) => void;
  onReturnHome?: () => void;
}

export const AssessmentPage: React.FC<AssessmentPageProps> = ({
  topicId,
  onExitToRoadmap,
  onOpenLessonReview,
  onReturnHome,
}) => {
  const { submitAssessment } = useFinacate();
  const topic = TOPIC_MAP[topicId];

  const [qIdx, setQIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answerSubmitted, setAnswerSubmitted] = useState(false);
  const [answersRecord, setAnswersRecord] = useState<
    { questionId: string; chosen: number; correct: boolean }[]
  >([]);

  const [finalResult, setFinalResult] = useState<{
    scorePercent: number;
    correctCount: number;
    totalQuestions: number;
    newMastery: MasteryState;
    xpEarned: number;
    unlockedTopicTitles: string[];
  } | null>(null);

  if (!topic) return null;
  const questions = topic.assessmentQuestions;
  const currentQ = questions[qIdx];

  const handleCheckAnswer = () => {
    if (selectedOption === null) return;
    setAnswerSubmitted(true);
    const isCorrect = selectedOption === currentQ.correctIndex;
    setAnswersRecord((prev) => [
      ...prev,
      { questionId: currentQ.id, chosen: selectedOption, correct: isCorrect },
    ]);
  };

  const handleNextOrFinish = () => {
    if (qIdx < questions.length - 1) {
      setQIdx(qIdx + 1);
      setSelectedOption(null);
      setAnswerSubmitted(false);
    } else {
      const correctCount = answersRecord.filter((a) => a.correct).length;
      const answersMap = Object.fromEntries(
        answersRecord.map((a) => [a.questionId, a.chosen])
      );
      const outcome = submitAssessment(
        topic.id,
        correctCount,
        questions.length,
        answersMap
      );
      setFinalResult({
        scorePercent: outcome.scorePercent,
        correctCount,
        totalQuestions: questions.length,
        newMastery: outcome.newMastery,
        xpEarned: outcome.xpEarned,
        unlockedTopicTitles: outcome.unlockedTopicTitles,
      });
    }
  };

  const handleRetry = () => {
    setQIdx(0);
    setSelectedOption(null);
    setAnswerSubmitted(false);
    setAnswersRecord([]);
    setFinalResult(null);
  };

  if (finalResult) {
    const incorrectCount = finalResult.totalQuestions - finalResult.correctCount;
    const passed = finalResult.scorePercent >= 60;

    return (
      <div className="max-w-3xl mx-auto space-y-6 animate-page-enter">
        <Card padding="lg" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E6ECEB] pb-5">
            <div>
              <Badge tone={passed ? 'success' : 'warning'}>
                {finalResult.scorePercent >= 85
                  ? 'Mastery Achieved (85%+)'
                  : passed
                  ? 'Assessment Passed · Proficient'
                  : 'Keep Building · Review Recommended'}
              </Badge>
              <h1 className="text-2xl font-extrabold text-[#111827] mt-2">
                {topic.title} — Assessment Result
              </h1>
              <p className="text-xs text-[#667085] mt-1">
                Calculated directly from your responses in this attempt.
              </p>
            </div>
            <MasteryBadge mastery={finalResult.newMastery} />
          </div>

          {/* Score Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-xl bg-[#F7FAF9] border border-[#D9E2E1]">
              <p className="text-xs text-[#667085]">Score</p>
              <p className="text-2xl font-extrabold text-[#111827] tabular-nums">
                {finalResult.scorePercent}%
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0]">
              <p className="text-xs text-[#065F46]">Correct</p>
              <p className="text-2xl font-extrabold text-[#047857] tabular-nums">
                {finalResult.correctCount}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA]">
              <p className="text-xs text-[#991B1B]">Incorrect</p>
              <p className="text-2xl font-extrabold text-[#B91C1C] tabular-nums">
                {incorrectCount}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#EEF8F7] border border-[#B6E6E0]">
              <p className="text-xs text-[#056C69]">XP Awarded</p>
              <p className="text-2xl font-extrabold text-[#078A84] tabular-nums">
                +{finalResult.xpEarned} XP
              </p>
            </div>
          </div>

          {/* Newly Unlocked Downstream Topics */}
          {finalResult.unlockedTopicTitles.length > 0 && (
            <div className="p-4 rounded-2xl bg-[#EEF8F7] border border-[#078A84]/40 flex items-start gap-3">
              <Unlock className="w-5 h-5 text-[#078A84] mt-0.5 shrink-0" />
              <div className="text-xs sm:text-sm">
                <p className="font-bold text-[#111827]">
                  New Roadmap Topic{finalResult.unlockedTopicTitles.length > 1 ? 's' : ''} Unlocked!
                </p>
                <p className="text-[#364152] mt-0.5">
                  Your demonstrated foundation unlocked:{' '}
                  <strong>{finalResult.unlockedTopicTitles.join(', ')}</strong>.
                </p>
              </div>
            </div>
          )}

          {/* Question-by-Question Breakdown */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#111827]">
              Question Review &amp; Explanations
            </h3>
            {questions.map((q, idx) => {
              const rec = answersRecord[idx];
              const isOk = rec?.correct;
              return (
                <div
                  key={q.id}
                  className="p-4 rounded-xl bg-[#F7FAF9] border border-[#D9E2E1] space-y-1.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-bold text-[#111827]">
                      Q{idx + 1}. {q.question}
                    </p>
                    <Badge tone={isOk ? 'success' : 'danger'}>
                      {isOk ? 'Correct' : 'Review'}
                    </Badge>
                  </div>
                  {!isOk && rec && (
                    <p className="text-[#B91C1C]">
                      Your answer: {q.options[rec.chosen]}
                    </p>
                  )}
                  <p className="text-[#047857] font-semibold">
                    Correct answer: {q.options[q.correctIndex]}
                  </p>
                  <p className="text-[#364152] leading-relaxed">{q.explanation}</p>
                </div>
              );
            })}
          </div>

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E6ECEB]">
            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                variant="outline"
                onClick={handleRetry}
                leftIcon={<RotateCcw className="w-4 h-4" />}
              >
                Retry Assessment
              </Button>
              {!passed && (
                <Button
                  variant="ghost"
                  onClick={() => onOpenLessonReview(topic.id)}
                >
                  Review Lesson First
                </Button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {onReturnHome && (
                <Button
                  variant="outline"
                  onClick={onReturnHome}
                  leftIcon={<Home className="w-4 h-4" />}
                >
                  Return to Home
                </Button>
              )}
              <Button
                variant="primary"
                onClick={onExitToRoadmap}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Continue to Roadmap
              </Button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-page-enter">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onExitToRoadmap}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#364152] hover:text-[#111827] px-3 py-1.5 rounded-lg bg-white border border-[#D9E2E1] cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
          Exit Assessment
        </button>
        <div className="flex items-center gap-2">
          <Badge tone="teal">{currentQ.formatLabel}</Badge>
          <Badge tone="neutral">{currentQ.conceptTag}</Badge>
        </div>
      </div>

      {/* Progress */}
      <Card padding="sm">
        <ProgressBar
          size="sm"
          value={((qIdx + 1) / questions.length) * 100}
          label={`${topic.shortTitle} Assessment`}
          valueLabel={`Question ${qIdx + 1} of ${questions.length}`}
        />
      </Card>

      {/* Question Card */}
      <Card padding="lg" className="space-y-5">
        {currentQ.contextScenario && (
          <div className="p-4 rounded-xl bg-[#F7FAF9] border border-[#D9E2E1] text-xs sm:text-sm text-[#364152] leading-relaxed">
            <span className="font-bold text-[#111827] block mb-1">
              Scenario Context:
            </span>
            {currentQ.contextScenario}
          </div>
        )}

        <h2 className="text-lg sm:text-xl font-extrabold text-[#111827] leading-snug">
          {currentQ.question}
        </h2>

        <div className="space-y-2.5">
          {currentQ.options.map((opt, idx) => {
            const isSelected = selectedOption === idx;
            const isRight = idx === currentQ.correctIndex;

            let styleCls =
              'bg-white border-[#D9E2E1] text-[#111827] hover:border-[#078A84]';
            if (answerSubmitted) {
              if (isRight) {
                styleCls = 'bg-[#ECFDF5] border-[#047857] text-[#065F46] font-semibold';
              } else if (isSelected && !isRight) {
                styleCls = 'bg-[#FEF2F2] border-[#DC2626] text-[#991B1B]';
              } else {
                styleCls = 'bg-white border-[#E6ECEB] text-[#667085]';
              }
            } else if (isSelected) {
              styleCls = 'bg-[#EEF8F7] border-[#078A84] text-[#056C69] font-semibold';
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={answerSubmitted}
                onClick={() => setSelectedOption(idx)}
                className={`w-full text-left p-4 rounded-xl border text-sm transition flex items-center justify-between gap-3 cursor-pointer ${styleCls}`}
              >
                <span>{opt}</span>
                {answerSubmitted && isRight && (
                  <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0" />
                )}
                {answerSubmitted && isSelected && !isRight && (
                  <XCircle className="w-4 h-4 text-[#DC2626] shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* Explanation after Submit */}
        {answerSubmitted && (
          <div
            className={`p-4 rounded-2xl border text-xs sm:text-sm space-y-1.5 ${
              selectedOption === currentQ.correctIndex
                ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                : 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
            }`}
          >
            <p className="font-bold flex items-center gap-1.5">
              {selectedOption === currentQ.correctIndex ? (
                <>
                  <Sparkles className="w-4 h-4" /> Correct!
                </>
              ) : (
                <>
                  <Award className="w-4 h-4" /> Not quite yet — here is why:
                </>
              )}
            </p>
            {selectedOption !== currentQ.correctIndex && (
              <p className="font-semibold">
                Correct answer: {currentQ.options[currentQ.correctIndex]}
              </p>
            )}
            <p className="leading-relaxed">{currentQ.explanation}</p>
          </div>
        )}

        <div className="pt-3 border-t border-[#E6ECEB] flex justify-end">
          {!answerSubmitted ? (
            <Button
              variant="primary"
              disabled={selectedOption === null}
              onClick={handleCheckAnswer}
            >
              Submit Answer
            </Button>
          ) : (
            <Button
              variant="primary"
              onClick={handleNextOrFinish}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              {qIdx === questions.length - 1 ? 'View Assessment Score' : 'Next Question'}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
};
