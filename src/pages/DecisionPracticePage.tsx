import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  Lock,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useFinacate } from '../context/FinacateContext';
import { TOPIC_MAP } from '../data/curriculum';
import { DECISION_SCENARIOS } from '../data/decisionScenarios';
import { Badge, Button, Card } from '../components/ui/DesignSystem';

interface DecisionPracticePageProps {
  onOpenTopicLesson: (topicId: string) => void;
  onOpenTopicQuiz: (topicId: string) => void;
  onOpenLearnRoadmap: () => void;
}

export const DecisionPracticePage: React.FC<DecisionPracticePageProps> = ({
  onOpenTopicLesson,
  onOpenTopicQuiz,
  onOpenLearnRoadmap,
}) => {
  const {
    state,
    isTopicUnlocked,
    hasTopicComprehension,
    getMissingPrerequisiteTopics,
    submitDecisionScenario,
  } = useFinacate();

  const [activeScenarioId, setActiveScenarioId] = useState<string>(
    DECISION_SCENARIOS[0].id
  );
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [submittedChoice, setSubmittedChoice] = useState<{
    optionId: string;
    xpEarned: number;
  } | null>(null);

  const activeScenario =
    DECISION_SCENARIOS.find((s) => s.id === activeScenarioId) ??
    DECISION_SCENARIOS[0];

  const scenarioUnlocked = hasTopicComprehension(
    activeScenario.requiredTopicId
  );
  const completedCount = DECISION_SCENARIOS.filter(
    (s) => state.completedScenarios[s.id]?.isRecommended
  ).length;

  const selectScenario = (id: string) => {
    setActiveScenarioId(id);
    const saved = state.completedScenarios[id];
    setSelectedOptionId(saved?.chosenOptionId ?? null);
    setSubmittedChoice(
      saved ? { optionId: saved.chosenOptionId, xpEarned: 0 } : null
    );
  };

  const handleEvaluateChoice = () => {
    if (!selectedOptionId || !scenarioUnlocked) return;
    const res = submitDecisionScenario(activeScenario.id, selectedOptionId);
    if (res.ok) {
      setSubmittedChoice({
        optionId: selectedOptionId,
        xpEarned: res.xpEarned,
      });
    }
  };

  const evaluatedOption = submittedChoice
    ? activeScenario.options.find((o) => o.id === submittedChoice.optionId) ??
      null
    : null;

  return (
    <div className="space-y-6 sm:space-y-8 animate-page-enter">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge tone="teal">Guided Financial Decision Practice</Badge>
            <span className="text-xs text-[#667085]">
              Situation → Evaluate Trade-Offs → Consequence → Financial Principle
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
            Real-World Financial Decision Scenarios
          </h1>
          <p className="text-sm text-[#364152] mt-1 max-w-2xl">
            Apply your foundational financial knowledge to realistic college and
            early-career money choices—without market speculation or real-money risk.
          </p>
        </div>

        <Badge tone={completedCount === DECISION_SCENARIOS.length ? 'success' : 'neutral'}>
          {completedCount} / {DECISION_SCENARIOS.length} Sound Decisions Practised
        </Badge>
      </div>

      {/* Scenario Selector Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {DECISION_SCENARIOS.map((sc) => {
          const unlocked = hasTopicComprehension(sc.requiredTopicId);
          const done = Boolean(state.completedScenarios[sc.id]?.isRecommended);
          const isSelected = sc.id === activeScenario.id;
          const reqTopic = TOPIC_MAP[sc.requiredTopicId];

          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => selectScenario(sc.id)}
              className={`text-left p-4 rounded-2xl border transition flex flex-col justify-between space-y-3 cursor-pointer ${
                isSelected
                  ? 'bg-white border-[#078A84] ring-2 ring-[#078A84]/20 shadow-2xs'
                  : unlocked
                  ? 'bg-white border-[#D9E2E1] hover:border-[#078A84]/60'
                  : 'bg-[#F7FAF9] border-[#E2E8E7] hover:border-[#CBD5E1]'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#056C69]">
                    Scenario {sc.order}
                  </span>
                  {done ? (
                    <Badge tone="success">Practised ✓</Badge>
                  ) : unlocked ? (
                    <Badge tone="teal">Ready</Badge>
                  ) : (
                    <Badge tone="neutral">
                      <Lock className="w-3 h-3 inline mr-1" />
                      Locked
                    </Badge>
                  )}
                </div>
                <p className="text-sm font-bold text-[#111827] leading-snug">
                  {sc.title}
                </p>
              </div>

              <p className="text-[11px] text-[#667085]">
                {unlocked
                  ? `${sc.category} · +${sc.xpReward} XP`
                  : `Requires: ${reqTopic?.shortTitle ?? sc.requiredTopicId}`}
              </p>
            </button>
          );
        })}
      </div>

      {/* Active Scenario Workspace */}
      {!scenarioUnlocked ? (() => {
        const missing = getMissingPrerequisiteTopics(
          activeScenario.requiredTopicId
        );
        const nextTopic = missing.find((t) => isTopicUnlocked(t.id)) ?? null;
        const nextProg = nextTopic ? state.topicProgress[nextTopic.id] : null;
        const reqTopic = TOPIC_MAP[activeScenario.requiredTopicId];

        const handleUnlockStep = () => {
          if (nextTopic && nextProg?.lessonCompleted) {
            onOpenTopicQuiz(nextTopic.id);
          } else if (nextTopic) {
            onOpenTopicLesson(nextTopic.id);
          } else {
            onOpenLearnRoadmap();
          }
        };

        return (
          <Card padding="lg" className="bg-[#FFFBEB] border-[#FDE68A] space-y-4">
            <div className="flex items-start gap-3">
              <Lock className="w-5 h-5 text-[#B45309] mt-0.5 shrink-0" />
              <div className="space-y-1.5">
                <p className="text-base font-extrabold text-[#92400E]">
                  Prerequisite Needed Before Practising: {activeScenario.title}
                </p>
                <p className="text-sm text-[#78350F] leading-relaxed">
                  Finacate teaches financial understanding before financial action.
                  Complete and pass{' '}
                  <strong>{reqTopic?.title ?? activeScenario.requiredTopicId}</strong>{' '}
                  (60%+ assessment) to unlock this decision scenario.
                </p>
                <p className="text-xs text-[#92400E]">
                  Remaining foundation path:{' '}
                  <strong>{missing.map((t) => t.shortTitle).join(' → ')}</strong>
                </p>
              </div>
            </div>

            <div>
              <Button
                variant="primary"
                size="sm"
                onClick={handleUnlockStep}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                {nextTopic && nextProg?.lessonCompleted
                  ? `Take ${nextTopic.shortTitle} Assessment`
                  : nextTopic
                  ? `Start ${nextTopic.shortTitle} Lesson`
                  : 'Open Learning Roadmap'}
              </Button>
            </div>
          </Card>
        );
      })() : (
        <Card padding="lg" className="space-y-6">
          {/* Situation Context */}
          <div className="space-y-4 border-b border-[#E6ECEB] pb-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge tone="teal">{activeScenario.category}</Badge>
              <span className="text-xs font-semibold text-[#667085]">
                +{activeScenario.xpReward} XP for sound financial reasoning
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-extrabold text-[#111827]">
              {activeScenario.title}
            </h2>

            <p className="text-sm sm:text-base text-[#364152] leading-relaxed">
              {activeScenario.situation}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {activeScenario.financialSnapshot.map((chip) => (
                <div
                  key={chip.label}
                  className="p-3 rounded-xl bg-[#F7FAF9] border border-[#E6ECEB]"
                >
                  <p className="text-[11px] text-[#667085]">{chip.label}</p>
                  <p className="text-sm font-extrabold text-[#111827] mt-0.5 tabular-nums">
                    {chip.value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Decision Options */}
          <div className="space-y-3">
            <p className="text-sm font-bold text-[#111827]">
              {activeScenario.question}
            </p>

            <div className="space-y-2.5">
              {activeScenario.options.map((opt) => {
                const isSelected = selectedOptionId === opt.id;
                const isEvaluated = submittedChoice?.optionId === opt.id;

                let borderCls =
                  'bg-white border-[#D9E2E1] hover:border-[#078A84]';
                if (isEvaluated) {
                  borderCls = opt.isRecommended
                    ? 'bg-[#ECFDF5] border-[#047857]'
                    : 'bg-[#FFFBEB] border-[#D97706]';
                } else if (isSelected) {
                  borderCls = 'bg-[#EEF8F7] border-[#078A84]';
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setSelectedOptionId(opt.id);
                      setSubmittedChoice(null);
                    }}
                    className={`w-full text-left p-4 rounded-xl border transition space-y-1 cursor-pointer ${borderCls}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#111827]">
                        {opt.label}
                      </span>
                      {isEvaluated &&
                        (opt.isRecommended ? (
                          <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0" />
                        ))}
                    </div>
                    <p className="text-xs text-[#364152] leading-relaxed">
                      {opt.actionSummary}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Submit or Evaluated Consequence & Takeaway */}
          {!evaluatedOption ? (
            <div className="flex justify-end pt-2">
              <Button
                variant="primary"
                disabled={!selectedOptionId}
                onClick={handleEvaluateChoice}
                leftIcon={<Compass className="w-4 h-4" />}
              >
                Evaluate Financial Decision
              </Button>
            </div>
          ) : (
            <div
              className={`p-5 rounded-2xl border space-y-3 ${
                evaluatedOption.isRecommended
                  ? 'bg-[#ECFDF5] border-[#A7F3D0]'
                  : 'bg-[#FFFBEB] border-[#FDE68A]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {evaluatedOption.isRecommended ? (
                    <Sparkles className="w-4 h-4 text-[#047857]" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-[#B45309]" />
                  )}
                  <p
                    className={`text-sm font-extrabold ${
                      evaluatedOption.isRecommended
                        ? 'text-[#065F46]'
                        : 'text-[#92400E]'
                    }`}
                  >
                    {evaluatedOption.isRecommended
                      ? 'Financially Sound Decision'
                      : 'Common Financial Trap — Consider Another Option'}
                  </p>
                </div>
                {submittedChoice && submittedChoice.xpEarned > 0 && (
                  <Badge tone="success">+{submittedChoice.xpEarned} XP Earned</Badge>
                )}
              </div>

              <div className="space-y-2 text-xs sm:text-sm text-[#111827] leading-relaxed">
                <p>
                  <strong>Immediate Consequence:</strong>{' '}
                  {evaluatedOption.immediateOutcome}
                </p>
                <p>
                  <strong>Financial Principle:</strong>{' '}
                  {evaluatedOption.principleExplanation}
                </p>
                <p className="font-bold text-[#056C69]">
                  Capability Takeaway: {evaluatedOption.capabilityTakeaway}
                </p>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSubmittedChoice(null)}
                  leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                >
                  Compare Another Choice
                </Button>

                {evaluatedOption.isRecommended &&
                  activeScenario.order < DECISION_SCENARIOS.length && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        const next = DECISION_SCENARIOS.find(
                          (s) => s.order === activeScenario.order + 1
                        );
                        if (next) selectScenario(next.id);
                      }}
                      rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                    >
                      Next Scenario
                    </Button>
                  )}
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
};
