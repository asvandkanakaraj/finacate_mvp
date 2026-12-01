import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AppState,
  MarketIndex,
  MarketScenarioId,
  MasteryState,
  MutualFundInstrument,
  StockInstrument,
  Topic,
  TopicProgress,
  TopicStatus,
  UserRole,
  VirtualTransaction,
} from '../types/finacate';
import { ALL_TOPICS, LEARNING_PATHS, TOPIC_MAP } from '../data/curriculum';
import {
  BASE_MARKET_INDICES,
  BASE_MUTUAL_FUNDS,
  BASE_STOCKS,
  MARKET_SCENARIOS,
} from '../data/markets';
import { buildInitialDemoState } from '../data/initialState';

const STORAGE_KEY = 'finacate_mvp_state_v1';

interface TradeOrderResult {
  ok: boolean;
  message: string;
  transaction?: VirtualTransaction;
}

interface FinacateContextValue {
  state: AppState;
  loginAs: (role: Exclude<UserRole, null>) => void;
  logout: () => void;
  resetDemoData: () => void;

  // Derived curriculum helpers
  getTopicStatus: (topicId: string) => TopicStatus;
  isTopicUnlocked: (topicId: string) => boolean;
  recommendedNextTopic: Topic;
  unfinishedTopic: Topic | null;
  studentLevelInfo: {
    level: number;
    title: string;
    nextLevelXp: number;
    progressPercent: number;
  };

  // Learning actions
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

  // Market & scenario helpers
  activeIndices: MarketIndex[];
  activeStocks: (StockInstrument & { currentPrice: number; effectiveChangePct: number })[];
  activeFunds: (MutualFundInstrument & { currentNav: number; effectiveChangePct: number })[];
  setMarketScenario: (scenario: MarketScenarioId) => void;
  toggleWatchlist: (stockId: string) => void;

  // Portfolio & simulation computed metrics + actions
  portfolioSummary: {
    holdingsValue: number;
    totalInvested: number;
    unrealisedPnL: number;
    unrealisedPnLPercent: number;
    totalPortfolioValue: number; // cash + holdingsValue
    equityValue: number;
    debtValue: number;
    hybridValue: number;
  };
  executeAssetOrder: (params: {
    mode: 'invest' | 'trade';
    side: 'BUY' | 'SELL';
    assetType: 'stock' | 'fund';
    assetId: string;
    quantityOrUnits: number;
  }) => TradeOrderResult;
  createVirtualSip: (params: {
    fundId: string;
    monthlyAmount: number;
    durationYears: number;
    expectedAnnualReturn: number;
  }) => TradeOrderResult;
  simulateNextSipInstallment: (sipId: string) => TradeOrderResult;
  toggleSipStatus: (sipId: string) => void;

  // Educator actions
  assignLearningPathToCohort: (pathId: string) => void;
  markAllNotificationsRead: () => void;
}

const FinacateContext = createContext<FinacateContextValue | null>(null);

function computeUnlockedMap(topicProgress: Record<string, TopicProgress>): Record<string, boolean> {
  const res: Record<string, boolean> = {};
  for (const t of ALL_TOPICS) {
    if (t.prerequisiteTopicIds.length === 0) {
      res[t.id] = true;
    } else {
      res[t.id] = t.prerequisiteTopicIds.every((preId) => {
        const p = topicProgress[preId];
        return (
          p &&
          (p.mastery === 'proficient' ||
            p.mastery === 'mastered' ||
            p.lessonCompleted)
        );
      });
    }
  }
  return res;
}

function syncAlexIntoCohort(next: AppState): AppState {
  const path = LEARNING_PATHS.find((p) => p.id === next.assignedPathId) ?? LEARNING_PATHS[0];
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
    .map((p) => `${TOPIC_MAP[p.topicId]?.shortTitle ?? p.topicId} (${p.bestScorePercent}%)`);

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
  const passedQuizzes = progressValues.filter((p) => (p.bestScorePercent ?? 0) >= 60).length;
  const masteredCount = progressValues.filter((p) => p.mastery === 'mastered').length;
  const foundationsMastered =
    state.topicProgress['t-money']?.mastery === 'mastered' &&
    state.topicProgress['t-cashflow']?.mastery === 'mastered';
  const personalFinDone =
    state.topicProgress['t-budgeting']?.lessonCompleted &&
    state.topicProgress['t-saving']?.lessonCompleted &&
    state.topicProgress['t-emergency']?.lessonCompleted;

  const hasEquity = state.holdings.some(
    (h) =>
      h.assetType === 'stock' ||
      h.categoryOrSector === 'Equity' ||
      h.categoryOrSector === 'Index Fund'
  );
  const hasDebt = state.holdings.some((h) => h.categoryOrSector === 'Debt');
  const diversified = state.holdings.length >= 3 && hasEquity && hasDebt;

  const today = '01 Dec 2026';

  const updatedAchievements = state.achievements.map((ach) => {
    if (ach.unlocked) return ach;
    let shouldUnlock = false;
    if (ach.id === 'ach-first-lesson' && completedLessons >= 1) shouldUnlock = true;
    if (ach.id === 'ach-first-quiz' && passedQuizzes >= 1) shouldUnlock = true;
    if (ach.id === 'ach-foundations' && foundationsMastered) shouldUnlock = true;
    if (ach.id === 'ach-first-invest' && state.holdings.length >= 1) shouldUnlock = true;
    if (ach.id === 'ach-first-sip' && state.sipPlans.length >= 1) shouldUnlock = true;
    if (ach.id === 'ach-personal-fin' && personalFinDone) shouldUnlock = true;
    if (ach.id === 'ach-diversified' && diversified) shouldUnlock = true;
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
        const parsed = JSON.parse(raw) as AppState;
        if (parsed && parsed.topicProgress && parsed.studentProfile) {
          return parsed;
        }
      }
    } catch {
      // fallback to fresh state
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

  const unlockedMap = useMemo(
    () => computeUnlockedMap(state.topicProgress),
    [state.topicProgress]
  );

  const isTopicUnlocked = (topicId: string): boolean => !!unlockedMap[topicId];

  const getTopicStatus = (topicId: string): TopicStatus => {
    if (!unlockedMap[topicId]) return 'locked';
    const p = state.topicProgress[topicId];
    if (!p) return 'available';
    if (p.mastery === 'mastered') return 'mastered';
    if (p.mastery === 'proficient') return 'completed';
    if (p.lessonStarted || p.lessonCompleted || p.attemptsCount > 0) return 'in_progress';
    return 'available';
  };

  const scenarioObj = useMemo(
    () =>
      MARKET_SCENARIOS.find((s) => s.id === state.marketScenario) ??
      MARKET_SCENARIOS[0],
    [state.marketScenario]
  );

  const activeIndices = useMemo(() => {
    return BASE_MARKET_INDICES.map((idx) => {
      const mult = scenarioObj.indexMultipliers[idx.id] ?? 1;
      const newVal = Number((idx.value * mult).toFixed(2));
      const scenarioShiftPct = (mult - 1) * 100;
      const effectivePct = Number((idx.changePercent + scenarioShiftPct).toFixed(2));
      const changeVal = Number(((newVal * effectivePct) / 100).toFixed(2));
      return {
        ...idx,
        value: newVal,
        change: changeVal,
        changePercent: effectivePct,
        history1M: idx.history1M.map((v, i) =>
          i === idx.history1M.length - 1 ? newVal : v
        ),
      };
    });
  }, [scenarioObj]);

  const activeStocks = useMemo(() => {
    return BASE_STOCKS.map((stk) => {
      const mult = scenarioObj.stockMultipliers[stk.symbol] ?? 1;
      const currentPrice = Number((stk.basePrice * mult).toFixed(2));
      const effectiveChangePct = Number(
        (stk.changePercent + (mult - 1) * 100).toFixed(2)
      );
      return {
        ...stk,
        currentPrice,
        effectiveChangePct,
        priceHistory: stk.priceHistory.map((v, i) =>
          i === stk.priceHistory.length - 1 ? currentPrice : v
        ),
      };
    });
  }, [scenarioObj]);

  const activeFunds = useMemo(() => {
    return BASE_MUTUAL_FUNDS.map((f) => {
      const mult = scenarioObj.fundMultipliers[f.id] ?? 1;
      const currentNav = Number((f.baseNav * mult).toFixed(2));
      const effectiveChangePct = Number(
        (f.dailyChangePercent + (mult - 1) * 100).toFixed(2)
      );
      return {
        ...f,
        currentNav,
        effectiveChangePct,
        navHistory: f.navHistory.map((v, i) =>
          i === f.navHistory.length - 1 ? currentNav : v
        ),
      };
    });
  }, [scenarioObj]);

  const portfolioSummary = useMemo(() => {
    let holdingsValue = 0;
    let totalInvested = 0;
    let equityValue = 0;
    let debtValue = 0;
    let hybridValue = 0;

    for (const h of state.holdings) {
      totalInvested += h.totalInvested;
      if (h.assetType === 'stock') {
        const s = activeStocks.find((x) => x.id === h.assetId);
        const cur = (s?.currentPrice ?? h.avgBuyPrice) * h.quantity;
        holdingsValue += cur;
        equityValue += cur;
      } else {
        const f = activeFunds.find((x) => x.id === h.assetId);
        const cur = (f?.currentNav ?? h.avgBuyPrice) * h.quantity;
        holdingsValue += cur;
        if (f?.category === 'Debt') debtValue += cur;
        else if (f?.category === 'Hybrid') hybridValue += cur;
        else equityValue += cur;
      }
    }

    const unrealisedPnL = holdingsValue - totalInvested;
    const unrealisedPnLPercent =
      totalInvested > 0 ? (unrealisedPnL / totalInvested) * 100 : 0;

    return {
      holdingsValue: Number(holdingsValue.toFixed(2)),
      totalInvested: Number(totalInvested.toFixed(2)),
      unrealisedPnL: Number(unrealisedPnL.toFixed(2)),
      unrealisedPnLPercent: Number(unrealisedPnLPercent.toFixed(2)),
      totalPortfolioValue: Number((state.virtualCash + holdingsValue).toFixed(2)),
      equityValue: Number(equityValue.toFixed(2)),
      debtValue: Number(debtValue.toFixed(2)),
      hybridValue: Number(hybridValue.toFixed(2)),
    };
  }, [state.holdings, state.virtualCash, activeStocks, activeFunds]);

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

    // 1. Any lesson started & not yet assessed in assigned path
    for (const tid of activePath.requiredTopicIds) {
      const p = state.topicProgress[tid];
      if (unlockedMap[tid] && p && p.lessonStarted && !p.lessonCompleted) {
        return TOPIC_MAP[tid];
      }
    }
    // 2. Next available unstarted topic in assigned path
    for (const tid of activePath.requiredTopicIds) {
      const status = getTopicStatus(tid);
      if (status === 'available' || status === 'in_progress') {
        return TOPIC_MAP[tid];
      }
    }
    // 3. Any proficient topic that can be upgraded to Mastered
    for (const tid of activePath.requiredTopicIds) {
      if (state.topicProgress[tid]?.mastery === 'proficient') {
        return TOPIC_MAP[tid];
      }
    }
    return ALL_TOPICS[0];
  }, [state.assignedPathId, state.topicProgress, unlockedMap]);

  const studentLevelInfo = useMemo(() => {
    const xp = state.xp;
    if (xp < 400) {
      return {
        level: 1,
        title: 'Level 1 · Foundation Explorer',
        nextLevelXp: 400,
        progressPercent: Math.round((xp / 400) * 100),
      };
    }
    if (xp < 850) {
      return {
        level: 2,
        title: 'Level 2 · Cash-Flow Planner',
        nextLevelXp: 850,
        progressPercent: Math.round(((xp - 400) / 450) * 100),
      };
    }
    if (xp < 1400) {
      return {
        level: 3,
        title: 'Level 3 · Informed Allocator',
        nextLevelXp: 1400,
        progressPercent: Math.round(((xp - 850) / 550) * 100),
      };
    }
    return {
      level: 4,
      title: 'Level 4 · Financially Capable',
      nextLevelXp: 2000,
      progressPercent: Math.min(100, Math.round(((xp - 1400) / 600) * 100)),
    };
  }, [state.xp]);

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
  };

  const completeLesson = (topicId: string): { xpEarned: number } => {
    const topic = TOPIC_MAP[topicId];
    if (!topic) return { xpEarned: 0 };

    let awarded = 0;
    setState((prev) => {
      const cur = prev.topicProgress[topicId];
      if (!cur) return prev;
      const firstTime = !cur.lessonCompleted;
      awarded = firstTime ? topic.xpLesson : 0;

      // Also check daily task dt-1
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

    return { xpEarned: awarded };
  };

  const submitAssessment = (
    topicId: string,
    correctCount: number,
    totalQuestions: number
  ) => {
    const topic = TOPIC_MAP[topicId];
    const scorePercent = Math.round((correctCount / Math.max(totalQuestions, 1)) * 100);
    const prevProg = state.topicProgress[topicId];
    const prevUnlocked = computeUnlockedMap(state.topicProgress);

    let newMastery: MasteryState = prevProg?.mastery ?? 'learning';
    if (scorePercent >= 85) {
      newMastery = 'mastered';
    } else if (scorePercent >= 60) {
      newMastery = prevProg?.mastery === 'mastered' ? 'mastered' : 'proficient';
    } else if (newMastery === 'not_started' || newMastery === 'introduced') {
      newMastery = 'learning';
    }

    let xpEarned = 0;
    if (scorePercent >= 60 && (prevProg?.bestScorePercent ?? 0) < 60) {
      xpEarned += topic?.xpAssessment ?? 60;
    }
    if (scorePercent >= 85 && prevProg?.mastery !== 'mastered') {
      xpEarned += topic?.xpMasteryBonus ?? 30;
    }

    const nextTopicProgress: Record<string, TopicProgress> = {
      ...state.topicProgress,
      [topicId]: {
        topicId,
        lessonStarted: true,
        currentStepIndex: (topic?.lessonSteps.length ?? 1) - 1,
        lessonCompleted: true,
        bestScorePercent: Math.max(prevProg?.bestScorePercent ?? 0, scorePercent),
        lastScorePercent: scorePercent,
        attemptsCount: (prevProg?.attemptsCount ?? 0) + 1,
        lastAttemptDate: '01 Dec 2026',
        mastery: newMastery,
      },
    };

    const afterUnlocked = computeUnlockedMap(nextTopicProgress);
    const unlockedTopicTitles = ALL_TOPICS.filter(
      (t) => !prevUnlocked[t.id] && afterUnlocked[t.id]
    ).map((t) => t.title);

    setState((prev) => {
      let taskBonus = 0;
      const nextTasks = prev.dailyTasks.map((dt) => {
        if (dt.actionType === 'quiz' && scorePercent >= 60 && !dt.completed) {
          taskBonus += dt.xpReward;
          return { ...dt, completed: true };
        }
        if (
          dt.actionType === 'review' &&
          scorePercent >= 85 &&
          (topicId === 't-budgeting' || topicId === 't-banking') &&
          !dt.completed
        ) {
          taskBonus += dt.xpReward;
          return { ...dt, completed: true };
        }
        return dt;
      });

      const updated: AppState = {
        ...prev,
        xp: prev.xp + xpEarned + taskBonus,
        dailyTasks: nextTasks,
        topicProgress: nextTopicProgress,
      };
      return syncAlexIntoCohort(evaluateAchievements(updated));
    });

    return {
      scorePercent,
      newMastery,
      xpEarned,
      unlockedTopicTitles,
    };
  };

  const setMarketScenario = (scenario: MarketScenarioId) => {
    setState((prev) => ({ ...prev, marketScenario: scenario }));
  };

  const toggleWatchlist = (stockId: string) => {
    setState((prev) => {
      const exists = prev.watchlistStockIds.includes(stockId);
      return {
        ...prev,
        watchlistStockIds: exists
          ? prev.watchlistStockIds.filter((id) => id !== stockId)
          : [...prev.watchlistStockIds, stockId],
      };
    });
  };

  const executeAssetOrder = (params: {
    mode: 'invest' | 'trade';
    side: 'BUY' | 'SELL';
    assetType: 'stock' | 'fund';
    assetId: string;
    quantityOrUnits: number;
  }): TradeOrderResult => {
    const { mode, side, assetType, assetId, quantityOrUnits } = params;
    if (!Number.isFinite(quantityOrUnits) || quantityOrUnits <= 0) {
      return { ok: false, message: 'Please enter a valid positive quantity or unit amount.' };
    }

    let unitPrice = 0;
    let assetName = '';
    let symbolOrCode = '';
    let categoryOrSector = '';

    if (assetType === 'stock') {
      const stk = activeStocks.find((s) => s.id === assetId);
      if (!stk) return { ok: false, message: 'Selected stock was not found.' };
      if (!Number.isInteger(quantityOrUnits)) {
        return { ok: false, message: 'Stock shares must be bought or sold in whole numbers.' };
      }
      unitPrice = stk.currentPrice;
      assetName = stk.name;
      symbolOrCode = stk.symbol;
      categoryOrSector = stk.sector;
    } else {
      const fund = activeFunds.find((f) => f.id === assetId);
      if (!fund) return { ok: false, message: 'Selected mutual fund was not found.' };
      unitPrice = fund.currentNav;
      assetName = fund.shortName;
      symbolOrCode = fund.category.toUpperCase().replace(/\s+/g, '-');
      categoryOrSector = fund.category;
    }

    const totalAmount = Number((quantityOrUnits * unitPrice).toFixed(2));

    if (side === 'BUY') {
      if (totalAmount > state.virtualCash) {
        return {
          ok: false,
          message: `Order exceeds available virtual cash (Available: ₹${state.virtualCash.toLocaleString('en-IN')}).`,
        };
      }

      const existing = state.holdings.find((h) => h.assetId === assetId);
      const newHoldingTotal = (existing?.totalInvested ?? 0) + totalAmount;
      const postPortTotal = portfolioSummary.totalPortfolioValue;
      const concentrationPct =
        postPortTotal > 0 ? Math.round((newHoldingTotal / postPortTotal) * 100) : 0;

      const takeaway =
        concentrationPct >= 30
          ? {
              decision: `Bought ${quantityOrUnits.toFixed(assetType === 'stock' ? 0 : 2)} ${
                assetType === 'stock' ? 'shares' : 'units'
              } of ${assetName} (${mode === 'trade' ? 'Virtual Trade' : 'Virtual Investment'}).`,
              outcome: `${assetName} now represents ~${concentrationPct}% of your total virtual capital.`,
              explanation:
                'When a single holding exceeds 25–30% of your capital, company- or sector-specific setbacks have an oversized impact on your portfolio.',
              takeaway:
                'Monitor position sizing and balance single-company positions with diversified index or debt holdings.',
            }
          : mode === 'trade'
          ? {
              decision: `Executed virtual BUY market order for ${quantityOrUnits} shares of ${assetName} at ₹${unitPrice.toLocaleString('en-IN')}.`,
              outcome: `Virtual cash decreased by ₹${totalAmount.toLocaleString('en-IN')}; position added to holdings.`,
              explanation:
                'In real markets, frequent short-term trades incur brokerage, STT, and bid-ask spread costs regardless of whether the price rises.',
              takeaway:
                'Always define your time horizon and risk limit before placing an order—never trade on impulse.',
            }
          : {
              decision: `Allocated ₹${totalAmount.toLocaleString('en-IN')} virtual capital into ${assetName}.`,
              outcome: `Added ${quantityOrUnits.toFixed(assetType === 'stock' ? 0 : 2)} ${
                assetType === 'stock' ? 'shares' : 'units'
              } to your virtual portfolio.`,
              explanation:
                categoryOrSector === 'Debt'
                  ? 'Fixed-income debt funds accrue steadier returns and help stabilise equity volatility.'
                  : 'Market-linked assets fluctuate in the short term; long-term outcomes depend on staying diversified across cycles.',
              takeaway:
                'Match every investment to a clear time horizon while keeping emergency cash separate.',
            };

      const tx: VirtualTransaction = {
        id: `tx-${Date.now()}`,
        timestamp: 'Just now · Demo Session',
        type: mode === 'trade' ? 'TRADE_BUY' : 'BUY',
        assetType,
        assetId,
        assetName,
        quantity: Number(quantityOrUnits.toFixed(3)),
        unitPrice,
        totalAmount,
        learningTakeaway: takeaway,
      };

      setState((prev) => {
        const curHold = prev.holdings.find((h) => h.assetId === assetId);
        const nextHoldings = curHold
          ? prev.holdings.map((h) => {
              if (h.assetId !== assetId) return h;
              const nextQty = Number((h.quantity + quantityOrUnits).toFixed(4));
              const nextInv = Number((h.totalInvested + totalAmount).toFixed(2));
              return {
                ...h,
                quantity: nextQty,
                totalInvested: nextInv,
                avgBuyPrice: Number((nextInv / nextQty).toFixed(2)),
              };
            })
          : [
              ...prev.holdings,
              {
                assetId,
                assetType,
                symbolOrCode,
                name: assetName,
                categoryOrSector,
                quantity: Number(quantityOrUnits.toFixed(4)),
                avgBuyPrice: unitPrice,
                totalInvested: totalAmount,
              },
            ];

        const updated: AppState = {
          ...prev,
          virtualCash: Number((prev.virtualCash - totalAmount).toFixed(2)),
          holdings: nextHoldings,
          transactions: [tx, ...prev.transactions],
        };
        return evaluateAchievements(updated);
      });

      return {
        ok: true,
        message: `Virtual BUY completed: ${assetName} (₹${totalAmount.toLocaleString('en-IN')}).`,
        transaction: tx,
      };
    } else {
      // SELL
      const existing = state.holdings.find((h) => h.assetId === assetId);
      if (!existing || existing.quantity + 0.0001 < quantityOrUnits) {
        return {
          ok: false,
          message: `Insufficient holdings to sell. You currently hold ${
            existing ? existing.quantity.toFixed(assetType === 'stock' ? 0 : 2) : '0'
          } ${assetType === 'stock' ? 'shares' : 'units'}.`,
        };
      }

      const costBasisSold = Number((existing.avgBuyPrice * quantityOrUnits).toFixed(2));
      const realisedPnL = Number((totalAmount - costBasisSold).toFixed(2));

      const tx: VirtualTransaction = {
        id: `tx-${Date.now()}`,
        timestamp: 'Just now · Demo Session',
        type: mode === 'trade' ? 'TRADE_SELL' : 'SELL',
        assetType,
        assetId,
        assetName,
        quantity: Number(quantityOrUnits.toFixed(3)),
        unitPrice,
        totalAmount,
        realisedPnL,
        learningTakeaway: {
          decision: `Sold ${quantityOrUnits.toFixed(assetType === 'stock' ? 0 : 2)} ${
            assetType === 'stock' ? 'shares' : 'units'
          } of ${assetName} at ₹${unitPrice.toLocaleString('en-IN')}.`,
          outcome: `Converted holding into ₹${totalAmount.toLocaleString('en-IN')} virtual cash (Realised P&L: ${
            realisedPnL >= 0 ? '+' : ''
          }₹${realisedPnL.toLocaleString('en-IN')}).`,
          explanation:
            'Selling converts an unrealised paper fluctuation into a permanent realised gain or loss—and in real accounts triggers short- or long-term capital gains tax rules.',
          takeaway:
            'Sell when a goal is reached or fundamentals change—not simply out of short-term excitement or fear.',
        },
      };

      setState((prev) => {
        const nextHoldings = prev.holdings
          .map((h) => {
            if (h.assetId !== assetId) return h;
            const remQty = Number((h.quantity - quantityOrUnits).toFixed(4));
            if (remQty <= 0.001) return null;
            const remInv = Number((remQty * h.avgBuyPrice).toFixed(2));
            return {
              ...h,
              quantity: remQty,
              totalInvested: remInv,
            };
          })
          .filter(Boolean) as typeof prev.holdings;

        return {
          ...prev,
          virtualCash: Number((prev.virtualCash + totalAmount).toFixed(2)),
          holdings: nextHoldings,
          transactions: [tx, ...prev.transactions],
        };
      });

      return {
        ok: true,
        message: `Virtual SELL completed: ₹${totalAmount.toLocaleString('en-IN')} credited to virtual cash.`,
        transaction: tx,
      };
    }
  };

  const createVirtualSip = (params: {
    fundId: string;
    monthlyAmount: number;
    durationYears: number;
    expectedAnnualReturn: number;
  }): TradeOrderResult => {
    const fund = activeFunds.find((f) => f.id === params.fundId);
    if (!fund) return { ok: false, message: 'Please select a valid sample mutual fund.' };
    if (params.monthlyAmount < fund.minSipAmount) {
      return {
        ok: false,
        message: `Minimum monthly virtual SIP for this fund is ₹${fund.minSipAmount}.`,
      };
    }
    if (params.monthlyAmount > state.virtualCash) {
      return {
        ok: false,
        message: `Insufficient virtual cash for the opening ₹${params.monthlyAmount.toLocaleString('en-IN')} installment.`,
      };
    }

    const unitsBought = Number((params.monthlyAmount / fund.currentNav).toFixed(3));
    const newSipId = `sip-${Date.now()}`;

    const tx: VirtualTransaction = {
      id: `tx-${Date.now()}`,
      timestamp: 'Just now · Opening SIP Installment',
      type: 'SIP_CONTRIBUTION',
      assetType: 'fund',
      assetId: fund.id,
      assetName: fund.shortName,
      quantity: unitsBought,
      unitPrice: fund.currentNav,
      totalAmount: params.monthlyAmount,
      learningTakeaway: {
        decision: `Started a ₹${params.monthlyAmount.toLocaleString('en-IN')}/month Virtual SIP in ${fund.shortName} (${params.durationYears} yr plan).`,
        outcome: `First installment allotted ${unitsBought} units at illustrative NAV ₹${fund.currentNav}.`,
        explanation:
          'Automated monthly investing removes guesswork and accumulates more units whenever NAVs dip.',
        takeaway:
          'Use "Simulate Next Monthly Contribution" in Simulation to observe how units accumulate across market scenarios.',
      },
    };

    setState((prev) => {
      const curHold = prev.holdings.find((h) => h.assetId === fund.id);
      const nextHoldings = curHold
        ? prev.holdings.map((h) => {
            if (h.assetId !== fund.id) return h;
            const nQty = Number((h.quantity + unitsBought).toFixed(4));
            const nInv = Number((h.totalInvested + params.monthlyAmount).toFixed(2));
            return {
              ...h,
              quantity: nQty,
              totalInvested: nInv,
              avgBuyPrice: Number((nInv / nQty).toFixed(2)),
            };
          })
        : [
            ...prev.holdings,
            {
              assetId: fund.id,
              assetType: 'fund' as const,
              symbolOrCode: fund.category.toUpperCase().replace(/\s+/g, '-'),
              name: fund.shortName,
              categoryOrSector: fund.category,
              quantity: unitsBought,
              avgBuyPrice: fund.currentNav,
              totalInvested: params.monthlyAmount,
            },
          ];

      const updated: AppState = {
        ...prev,
        virtualCash: Number((prev.virtualCash - params.monthlyAmount).toFixed(2)),
        holdings: nextHoldings,
        sipPlans: [
          {
            id: newSipId,
            fundId: fund.id,
            fundName: fund.shortName,
            category: fund.category,
            monthlyAmount: params.monthlyAmount,
            durationYears: params.durationYears,
            expectedAnnualReturn: params.expectedAnnualReturn,
            installmentsCompleted: 1,
            totalContributed: params.monthlyAmount,
            accumulatedUnits: unitsBought,
            status: 'Active',
            createdAt: '01 Dec 2026',
            lastContributionDate: 'Just now',
          },
          ...prev.sipPlans,
        ],
        transactions: [tx, ...prev.transactions],
      };

      return evaluateAchievements(updated);
    });

    return {
      ok: true,
      message: `Virtual SIP created in ${fund.shortName} (₹${params.monthlyAmount.toLocaleString('en-IN')}/month).`,
      transaction: tx,
    };
  };

  const simulateNextSipInstallment = (sipId: string): TradeOrderResult => {
    const plan = state.sipPlans.find((s) => s.id === sipId);
    if (!plan) return { ok: false, message: 'SIP plan not found.' };
    if (plan.status !== 'Active') {
      return { ok: false, message: 'Resume this paused SIP plan before simulating an installment.' };
    }
    if (plan.monthlyAmount > state.virtualCash) {
      return {
        ok: false,
        message: `Insufficient virtual cash balance for ₹${plan.monthlyAmount.toLocaleString('en-IN')} SIP contribution.`,
      };
    }

    const fund = activeFunds.find((f) => f.id === plan.fundId);
    const nav = fund?.currentNav ?? 100;
    const units = Number((plan.monthlyAmount / nav).toFixed(3));

    const tx: VirtualTransaction = {
      id: `tx-${Date.now()}`,
      timestamp: `Simulated Month #${plan.installmentsCompleted + 1}`,
      type: 'SIP_CONTRIBUTION',
      assetType: 'fund',
      assetId: plan.fundId,
      assetName: plan.fundName,
      quantity: units,
      unitPrice: nav,
      totalAmount: plan.monthlyAmount,
      learningTakeaway: {
        decision: `Simulated installment #${plan.installmentsCompleted + 1} (₹${plan.monthlyAmount.toLocaleString('en-IN')}) for ${plan.fundName}.`,
        outcome: `Purchased ${units} units at current illustrative NAV ₹${nav}.`,
        explanation:
          state.marketScenario === 'pullback'
            ? 'Because markets are in a simulated pullback, your fixed rupee SIP automatically bought MORE units at a lower NAV—rupee-cost averaging in action!'
            : 'Each recurring contribution steadily builds unit count and averages your entry cost across market cycles.',
        takeaway: 'Staying consistent across different market moods is a SIP’s core strength.',
      },
    };

    setState((prev) => {
      const nextSips = prev.sipPlans.map((s) =>
        s.id === sipId
          ? {
              ...s,
              installmentsCompleted: s.installmentsCompleted + 1,
              totalContributed: s.totalContributed + s.monthlyAmount,
              accumulatedUnits: Number((s.accumulatedUnits + units).toFixed(3)),
              lastContributionDate: `Installment #${s.installmentsCompleted + 1}`,
            }
          : s
      );

      const curHold = prev.holdings.find((h) => h.assetId === plan.fundId);
      const nextHoldings = curHold
        ? prev.holdings.map((h) => {
            if (h.assetId !== plan.fundId) return h;
            const nQty = Number((h.quantity + units).toFixed(4));
            const nInv = Number((h.totalInvested + plan.monthlyAmount).toFixed(2));
            return {
              ...h,
              quantity: nQty,
              totalInvested: nInv,
              avgBuyPrice: Number((nInv / nQty).toFixed(2)),
            };
          })
        : [
            ...prev.holdings,
            {
              assetId: plan.fundId,
              assetType: 'fund' as const,
              symbolOrCode: plan.category.toUpperCase().replace(/\s+/g, '-'),
              name: plan.fundName,
              categoryOrSector: plan.category,
              quantity: units,
              avgBuyPrice: nav,
              totalInvested: plan.monthlyAmount,
            },
          ];

      return {
        ...prev,
        virtualCash: Number((prev.virtualCash - plan.monthlyAmount).toFixed(2)),
        sipPlans: nextSips,
        holdings: nextHoldings,
        transactions: [tx, ...prev.transactions],
      };
    });

    return {
      ok: true,
      message: `Installment #${plan.installmentsCompleted + 1} simulated (+${units} units).`,
      transaction: tx,
    };
  };

  const toggleSipStatus = (sipId: string) => {
    setState((prev) => ({
      ...prev,
      sipPlans: prev.sipPlans.map((s) =>
        s.id === sipId
          ? { ...s, status: s.status === 'Active' ? 'Paused' : 'Active' }
          : s
      ),
    }));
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
      const newNotif = {
        id: `notif-${Date.now()}`,
        title: 'Assigned Learning Path Updated',
        body: `Educator assigned "${lp.title}" to Cohort 2026.`,
        timestamp: 'Just now',
        read: false,
      };
      return syncAlexIntoCohort({
        ...prev,
        assignedPathId: pathId,
        cohortStudents: nextStudents,
        notifications: [newNotif, ...prev.notifications],
      });
    });
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  return (
    <FinacateContext.Provider
      value={{
        state,
        loginAs,
        logout,
        resetDemoData,
        getTopicStatus,
        isTopicUnlocked,
        recommendedNextTopic,
        unfinishedTopic,
        studentLevelInfo,
        startOrUpdateLessonStep,
        completeLesson,
        submitAssessment,
        activeIndices,
        activeStocks,
        activeFunds,
        setMarketScenario,
        toggleWatchlist,
        portfolioSummary,
        executeAssetOrder,
        createVirtualSip,
        simulateNextSipInstallment,
        toggleSipStatus,
        assignLearningPathToCohort,
        markAllNotificationsRead,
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
