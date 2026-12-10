import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, within, act } from '@testing-library/react';
import App from '../App';
import {
  FinacateProvider,
  STORAGE_KEY,
  useFinacate,
} from '../context/FinacateContext';
import { buildInitialDemoState } from '../data/initialState';
import {
  hasPassedTopicAssessment,
  resolveNonDowngradingMastery,
} from '../domain/learningRules';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  detectPrivilegedKeyLeak,
  setSupabaseClientForTesting,
} from '../lib/supabaseClient';
import {
  probeSupabaseHealth,
  syncAssessmentToSupabase,
} from '../services/finacateSupabaseService';

window.scrollTo = vi.fn();

describe('Finacate Simplified MVP End-to-End Verification', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    setSupabaseClientForTesting(undefined);
    cleanup();
  });

  it('1. Login Portal: enforces B2B institutional framing, decision-practice pillar, locks D2C, and routes Student & Educator roles', () => {
    render(<App />);
    expect(screen.getByText(/Institutional Portal Sign-In/i)).toBeTruthy();
    expect(screen.getAllByText(/Finacate Demo College/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/03 · Practise Decisions/i)).toBeTruthy();
    expect(
      screen.getByText(/Individual consumer registration \(D2C\) is locked/i)
    ).toBeTruthy();

    // Open D2C explanation modal
    fireEvent.click(screen.getByText('Why?'));
    expect(screen.getByText(/Institutional B2B Access Policy/i)).toBeTruthy();
    fireEvent.click(screen.getByText('Got it'));

    // Enter Student Demo
    fireEvent.click(screen.getByRole('button', { name: /Enter as Student/i }));
    expect(
      screen.getByText(/Good (morning|afternoon|evening), Alex\./i)
    ).toBeTruthy();
  });

  it('2. Student Home & Learning Journey: connects Practice CTA, aligns 8-step counter, scores quiz, offers Return to Home, and enforces prerequisites', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Student Demo/i }));

    // Check Home financial literacy sections, aligned Step 4 of 8 counter, and connected Practice CTA
    expect(screen.getAllByText(/Campus Financial Capability Core/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Continue Learning/i)).toBeTruthy();
    expect(screen.getByText('Building an Emergency Fund')).toBeTruthy();
    expect(screen.getByText(/In progress · Step 4 of 8/i)).toBeTruthy();
    expect(screen.getByText(/Up Next on Your Path/i)).toBeTruthy();
    expect(screen.getByText('Interest, Compounding & Borrowing Costs')).toBeTruthy();
    expect(screen.getByText(/Guided Financial Decision Practice/i)).toBeTruthy();
    expect(screen.getByText(/0\/4 Practised/i)).toBeTruthy();

    // Verify Home CTA navigates directly to DecisionPracticePage, then return Home
    fireEvent.click(
      screen.getByRole('button', { name: /Open Decision Scenarios/i })
    );
    expect(
      screen.getByText(/Real-World Financial Decision Scenarios/i)
    ).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: /^Home$/i })[0]);

    // Click Continue Lesson -> opens Building an Emergency Fund at matching Step 4 of 8
    fireEvent.click(screen.getByRole('button', { name: /Continue Lesson/i }));
    expect(screen.getByText(/Step 4 of 8/i)).toBeTruthy();
    expect(screen.getByText(/Alex’s two-tier emergency setup/i)).toBeTruthy();

    // Advance through Step 5 (Interactive Sandbox), Step 6 (Check), Step 7 (Summary), Complete Lesson -> Step 8
    fireEvent.click(screen.getByRole('button', { name: /Next Step/i })); // -> Step 5
    expect(screen.getByText(/Interactive Sandbox/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Next Step/i })); // -> Step 6
    fireEvent.click(screen.getByRole('button', { name: /Next Step/i })); // -> Step 7
    fireEvent.click(screen.getByRole('button', { name: /Complete Lesson/i })); // -> Step 8
    expect(screen.getByText(/Ready to check your understanding\?/i)).toBeTruthy();

    // Proceed to 4-question Assessment and score 100% (4/4)
    fireEvent.click(screen.getByRole('button', { name: /Continue to Assessment/i }));

    fireEvent.click(screen.getByText('₹64,000'));
    fireEvent.click(screen.getByRole('button', { name: /Submit Answer/i }));
    fireEvent.click(screen.getByRole('button', { name: /Next Question/i }));

    fireEvent.click(screen.getByText(/Volatile small-cap equity stocks/i));
    fireEvent.click(screen.getByRole('button', { name: /Submit Answer/i }));
    fireEvent.click(screen.getByRole('button', { name: /Next Question/i }));

    fireEvent.click(screen.getByText(/Do not tap the emergency fund/i));
    fireEvent.click(screen.getByRole('button', { name: /Submit Answer/i }));
    fireEvent.click(screen.getByRole('button', { name: /Next Question/i }));

    fireEvent.click(screen.getByText('True'));
    fireEvent.click(screen.getByRole('button', { name: /Submit Answer/i }));
    fireEvent.click(screen.getByRole('button', { name: /View Assessment Score/i }));

    // Verify genuine 100% score, Mastered badge, and Return to Home button
    expect(screen.getByText('100%')).toBeTruthy();
    expect(screen.getByText(/Mastery Achieved/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Return to Home/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Continue to Roadmap/i }));

    // Verify Roadmap path topic counter matches Home (6 of 13 path topics done after Emergency Fund)
    expect(screen.getByText(/6 of 13 path topics done/i)).toBeTruthy();

    // Verify Locked Topic ("How Equities & Stocks Work") shows Prerequisite Modal and blocks bypass
    fireEvent.click(screen.getByText('How Equities & Stocks Work'));
    expect(
      screen.getByText(/Why this topic is currently locked/i)
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Return to Roadmap/i }));
  });

  it('3. Guided Financial Decision Practice: evaluates financial traps vs sound choices, awards XP once, unlocks achievement, and gates advanced scenarios behind prerequisites', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Student Demo/i }));
    fireEvent.click(screen.getAllByRole('button', { name: /^Practice$/i })[0]);

    expect(
      screen.getByText(/0 \/ 4 Sound Decisions Practised/i)
    ).toBeTruthy();

    // Scenario 1 (unlocked via t-budgeting): First choose Option A (financial trap) -> 0 XP awarded
    fireEvent.click(
      screen.getByText(/Option A — Spend freely via UPI and save whatever is left/i)
    );
    fireEvent.click(
      screen.getByRole('button', { name: /Evaluate Financial Decision/i })
    );
    expect(
      screen.getByText(/Common Financial Trap — Consider Another Option/i)
    ).toBeTruthy();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}').xp).toBe(685);

    // Compare Option B (recommended choice) -> +40 XP awarded (685 -> 725) & Informed Decision Maker unlocked
    fireEvent.click(
      screen.getByRole('button', { name: /Compare Another Choice/i })
    );
    fireEvent.click(
      screen.getByText(/Option B — Pay yourself first into an emergency bucket/i)
    );
    fireEvent.click(
      screen.getByRole('button', { name: /Evaluate Financial Decision/i })
    );
    expect(screen.getByText(/Financially Sound Decision/i)).toBeTruthy();
    expect(screen.getByText(/\+40 XP Earned/i)).toBeTruthy();
    expect(
      screen.getByText(/1 \/ 4 Sound Decisions Practised/i)
    ).toBeTruthy();

    const afterFirstPass = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    expect(afterFirstPass.xp).toBe(725);
    expect(
      afterFirstPass.achievements.find(
        (a: { id: string; unlocked: boolean }) => a.id === 'ach-decision-practice'
      )?.unlocked
    ).toBe(true);

    // Re-evaluating the same recommended choice must NOT farm extra XP
    fireEvent.click(
      screen.getByRole('button', { name: /Compare Another Choice/i })
    );
    fireEvent.click(
      screen.getByText(/Option B — Pay yourself first into an emergency bucket/i)
    );
    fireEvent.click(
      screen.getByRole('button', { name: /Evaluate Financial Decision/i })
    );
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}').xp).toBe(725);

    // Scenario 3 (requires t-interest) must be prerequisite-gated for Stage-2 Alex and guide to the required lesson
    fireEvent.click(
      screen.getByText(/Evaluating a ₹12,000 Credit Card Bill/i)
    );
    expect(
      screen.getByText(/Prerequisite Needed Before Practising/i)
    ).toBeTruthy();
    fireEvent.click(
      screen.getByRole('button', { name: /Start Interest & Borrowing Lesson/i })
    );
    expect(
      screen.getByText('Interest, Compounding & Borrowing Costs')
    ).toBeTruthy();
    expect(screen.getByText(/Step 1 of 8/i)).toBeTruthy();
  });

  it('4. Single-Page Institutional Cohort Dashboard: displays KPIs, inspects all 14 topics for Alex, and syncs Learning Path assignment back to Student Home', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Educator Demo/i }));

    expect(
      screen.getByText(/B2B Institutional Cohort Dashboard/i)
    ).toBeTruthy();
    expect(screen.getByText(/8 students/i)).toBeTruthy();
    expect(screen.getByText(/Students Requiring Support/i)).toBeTruthy();

    // Open Alex Mathew inspection modal and confirm all 14 topics render (including Topic 14: Digital Finance & Safety)
    fireEvent.click(screen.getByText('Alex Mathew'));
    expect(
      screen.getByText(/Live Topic Mastery Sync \(All 14 Curriculum Topics\)/i)
    ).toBeTruthy();
    expect(screen.getByText('Digital Finance & Safety')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    // Assign "Foundations to Market & Trading Readiness" directly from the single-page dashboard
    const assignBtns = screen.getAllByRole('button', {
      name: /Assign to Cohort 2026/i,
    });
    fireEvent.click(assignBtns[0]);
    expect(screen.getByText(/Cohort Learning Path Updated/i)).toBeTruthy();

    // Return to Student View and verify newly assigned path appears on Student Home
    fireEvent.click(
      screen.getAllByRole('button', { name: /Return to Student View/i })[0]
    );
    expect(
      screen.getAllByText(/Foundations to Market & Trading Readiness/i).length
    ).toBeGreaterThan(0);
  });

  it('5. Student Home C3 & M3: blocks assessment bypass on unfinished lessons and derives Task 1 subtitle dynamically', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Student Demo/i }));

    expect(
      screen.getByText(
        /Finish Building an Emergency Fund lesson first to unlock its assessment/i
      )
    ).toBeTruthy();
    fireEvent.click(
      screen.getByRole('button', { name: /Finish Lesson First/i })
    );

    // Confirm LessonPage opened (NOT AssessmentPage)
    expect(screen.getByRole('button', { name: /Exit Lesson/i })).toBeTruthy();
    expect(screen.queryByText(/Exit Assessment/i)).toBeNull();
  });

  it('6. Student Home M4 & M5: excludes failed/unassessed/locked topics from review, keeps downstream locked on <60% fail, and labels Up Next review action accurately', () => {
    const failedState = buildInitialDemoState();
    failedState.role = 'student';
    for (const tid of Object.keys(failedState.topicProgress)) {
      failedState.topicProgress[tid] = {
        topicId: tid,
        lessonStarted: false,
        currentStepIndex: 0,
        lessonCompleted: false,
        bestScorePercent: null,
        lastScorePercent: null,
        attemptsCount: 0,
        lastAttemptDate: null,
        mastery: 'not_started',
      };
    }
    failedState.topicProgress['t-money'] = {
      topicId: 't-money',
      lessonStarted: true,
      currentStepIndex: 6,
      lessonCompleted: true,
      bestScorePercent: 50,
      lastScorePercent: 50,
      attemptsCount: 1,
      lastAttemptDate: '08 Dec 2026',
      mastery: 'learning',
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(failedState));

    const { unmount } = render(<App />);

    expect(
      screen.getByText(
        /All unlocked lessons in your pathway are currently completed/i
      )
    ).toBeTruthy();
    expect(
      screen.getByText(
        /Pass the Understanding Money & Purchasing Power comprehension quiz/i
      )
    ).toBeTruthy();

    const reviewRow = screen
      .getByText(/Review a Proficient topic toward Mastery/i)
      .closest('div')?.parentElement?.parentElement;
    expect(reviewRow).toBeTruthy();
    expect(
      within(reviewRow as HTMLElement).getByText(
        /No Proficient \(60%–84%\) topics ready for review yet/i
      )
    ).toBeTruthy();
    expect(within(reviewRow as HTMLElement).queryByRole('button')).toBeNull();

    unmount();

    const twoProficientState = buildInitialDemoState();
    twoProficientState.role = 'student';
    for (const tid of Object.keys(twoProficientState.topicProgress)) {
      const isProf = tid === 't-budgeting' || tid === 't-banking';
      twoProficientState.topicProgress[tid] = {
        topicId: tid,
        lessonStarted: true,
        currentStepIndex: 6,
        lessonCompleted: true,
        bestScorePercent: isProf ? 75 : 100,
        lastScorePercent: isProf ? 75 : 100,
        attemptsCount: 1,
        lastAttemptDate: '08 Dec 2026',
        mastery: isProf ? 'proficient' : 'mastered',
      };
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(twoProficientState));

    render(<App />);
    expect(
      screen.getByRole('button', { name: /Retake for 85%\+ Mastery/i })
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /Retake Assessment for Mastery/i })
    ).toBeTruthy();
  });

  it('7. Student Home M1: displays Pathway Mastered completion hero when all assigned pathway topics reach 85%+ Mastery', () => {
    const masteredState = buildInitialDemoState();
    masteredState.role = 'student';
    for (const tid of Object.keys(masteredState.topicProgress)) {
      masteredState.topicProgress[tid] = {
        topicId: tid,
        lessonStarted: true,
        currentStepIndex: 6,
        lessonCompleted: true,
        bestScorePercent: 100,
        lastScorePercent: 100,
        attemptsCount: 1,
        lastAttemptDate: '08 Dec 2026',
        mastery: 'mastered',
      };
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(masteredState));

    render(<App />);
    expect(screen.getByText('Pathway Mastered')).toBeTruthy();
    expect(
      screen.getByText(/All 13 Assigned Pathway Topics Mastered/i)
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /Explore Learning Roadmap/i })
    ).toBeTruthy();
    expect(screen.queryByText(/Take Topic Assessment/i)).toBeNull();
    expect(
      screen.getByText(
        /All assessed topics currently meet the 85%\+ Mastery standard/i
      )
    ).toBeTruthy();
  });

  it('8. Student Home N1: completes Daily Task 3 only when the dynamically selected Proficient review topic achieves 85%+ Mastery', () => {
    const dynamicReviewState = buildInitialDemoState();
    dynamicReviewState.role = 'student';
    for (const tid of [
      't-money',
      't-cashflow',
      't-budgeting',
      't-saving',
      't-banking',
    ]) {
      dynamicReviewState.topicProgress[tid] = {
        topicId: tid,
        lessonStarted: true,
        currentStepIndex: 6,
        lessonCompleted: true,
        bestScorePercent: 100,
        lastScorePercent: 100,
        attemptsCount: 1,
        lastAttemptDate: '08 Dec 2026',
        mastery: 'mastered',
      };
    }
    dynamicReviewState.topicProgress['t-emergency'] = {
      topicId: 't-emergency',
      lessonStarted: true,
      currentStepIndex: 6,
      lessonCompleted: true,
      bestScorePercent: 75,
      lastScorePercent: 75,
      attemptsCount: 1,
      lastAttemptDate: '08 Dec 2026',
      mastery: 'proficient',
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dynamicReviewState));

    render(<App />);

    expect(
      screen.getByText(
        /Reach 85%\+ Mastery on Building an Emergency Fund \(currently 75%\)/i
      )
    ).toBeTruthy();

    const getReviewRow = () =>
      screen
        .getByText(/Review a Proficient topic toward Mastery/i)
        .closest('div')?.parentElement?.parentElement as HTMLElement;

    // Attempt 1: Score only 75% (3/4) -> dt-3 must NOT mark complete
    fireEvent.click(within(getReviewRow()).getByRole('button', { name: 'Start' }));

    fireEvent.click(screen.getByText('₹64,000'));
    fireEvent.click(screen.getByRole('button', { name: /Submit Answer/i }));
    fireEvent.click(screen.getByRole('button', { name: /Next Question/i }));

    fireEvent.click(screen.getByText(/Volatile small-cap equity stocks/i));
    fireEvent.click(screen.getByRole('button', { name: /Submit Answer/i }));
    fireEvent.click(screen.getByRole('button', { name: /Next Question/i }));

    fireEvent.click(screen.getByText(/Do not tap the emergency fund/i));
    fireEvent.click(screen.getByRole('button', { name: /Submit Answer/i }));
    fireEvent.click(screen.getByRole('button', { name: /Next Question/i }));

    fireEvent.click(screen.getByText('False'));
    fireEvent.click(screen.getByRole('button', { name: /Submit Answer/i }));
    fireEvent.click(screen.getByRole('button', { name: /View Assessment Score/i }));

    expect(screen.getByText('75%')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Return to Home/i }));

    expect(
      within(getReviewRow()).getByRole('button', { name: 'Start' })
    ).toBeTruthy();

    // Attempt 2: Score 100% (4/4) -> dt-3 MUST now mark complete
    fireEvent.click(within(getReviewRow()).getByRole('button', { name: 'Start' }));

    fireEvent.click(screen.getByText('₹64,000'));
    fireEvent.click(screen.getByRole('button', { name: /Submit Answer/i }));
    fireEvent.click(screen.getByRole('button', { name: /Next Question/i }));

    fireEvent.click(screen.getByText(/Volatile small-cap equity stocks/i));
    fireEvent.click(screen.getByRole('button', { name: /Submit Answer/i }));
    fireEvent.click(screen.getByRole('button', { name: /Next Question/i }));

    fireEvent.click(screen.getByText(/Do not tap the emergency fund/i));
    fireEvent.click(screen.getByRole('button', { name: /Submit Answer/i }));
    fireEvent.click(screen.getByRole('button', { name: /Next Question/i }));

    fireEvent.click(screen.getByText('True'));
    fireEvent.click(screen.getByRole('button', { name: /Submit Answer/i }));
    fireEvent.click(screen.getByRole('button', { name: /View Assessment Score/i }));

    expect(screen.getByText('100%')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Return to Home/i }));

    const completedTitle = screen.getByText(
      /Review a Proficient topic toward Mastery/i
    );
    expect(completedTitle.className).toContain('line-through');
    expect(within(getReviewRow()).queryByRole('button')).toBeNull();
  });

  it('9. P0-1 Unlocking & Non-Downgrade Retakes: passive lesson completion or failed quiz (<60%) keeps downstream locked; 60%+ pass unlocks & triggers banner; worse retakes never downgrade Proficient or Mastered', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Student Demo/i }));
    fireEvent.click(screen.getAllByRole('button', { name: /^Learn$/i })[0]);

    const invCard = screen
      .getByText('Investing Fundamentals: Risk, Return & Horizon')
      .closest('div.rounded-2xl') as HTMLElement;
    fireEvent.click(within(invCard).getByRole('button', { name: /Start/i }));

    for (let i = 0; i < 6; i++) {
      fireEvent.click(screen.getByRole('button', { name: /Next Step/i }));
    }
    fireEvent.click(screen.getByRole('button', { name: /Complete Lesson/i }));

    // Return to Roadmap BEFORE taking the quiz: "How Equities & Stocks Work" MUST still be Locked!
    fireEvent.click(screen.getByRole('button', { name: /Return to Roadmap/i }));
    fireEvent.click(screen.getByText('How Equities & Stocks Work'));
    expect(screen.getByText(/Why this topic is currently locked/i)).toBeTruthy();
    expect(
      screen.getByText(/Lesson complete — pass quiz \(60%\+\) to unlock/i)
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Take Foundation Quiz/i }));

    // Attempt 1: Fail at 25% (1/4 correct) -> downstream MUST remain Locked
    fireEvent.click(
      screen.getByText(/Higher potential returns generally involve accepting higher uncertainty/i)
    );
    fireEvent.click(screen.getByRole('button', { name: /Submit Answer/i }));
    fireEvent.click(screen.getByRole('button', { name: /Next Question/i }));

    fireEvent.click(screen.getByText(/All financial instruments have identical volatility/i));
    fireEvent.click(screen.getByRole('button', { name: /Submit Answer/i }));
    fireEvent.click(screen.getByRole('button', { name: /Next Question/i }));

    fireEvent.click(screen.getByText('False'));
    fireEvent.click(screen.getByRole('button', { name: /Submit Answer/i }));
    fireEvent.click(screen.getByRole('button', { name: /Next Question/i }));

    fireEvent.click(screen.getByText(/Borrow another ₹10,000/i));
    fireEvent.click(screen.getByRole('button', { name: /Submit Answer/i }));
    fireEvent.click(screen.getByRole('button', { name: /View Assessment Score/i }));

    expect(screen.getByText('25%')).toBeTruthy();
    expect(screen.queryByText(/New Roadmap Topics Unlocked!/i)).toBeNull();

    // Attempt 2: Retry and pass at Proficient 75% (3/4 correct) -> MUST display New Roadmap Topics Unlocked!
    fireEvent.click(screen.getByRole('button', { name: /Retry Assessment/i }));

    fireEvent.click(
      screen.getByText(/Higher potential returns generally involve accepting higher uncertainty/i)
    );
    fireEvent.click(screen.getByRole('button', { name: /Submit Answer/i }));
    fireEvent.click(screen.getByRole('button', { name: /Next Question/i }));

    fireEvent.click(
      screen.getByText(/Bank Savings → Short-Term Debt Fund → Balanced Hybrid Fund → Equity Stocks/i)
    );
    fireEvent.click(screen.getByRole('button', { name: /Submit Answer/i }));
    fireEvent.click(screen.getByRole('button', { name: /Next Question/i }));

    fireEvent.click(screen.getByText('True'));
    fireEvent.click(screen.getByRole('button', { name: /Submit Answer/i }));
    fireEvent.click(screen.getByRole('button', { name: /Next Question/i }));

    fireEvent.click(screen.getByText(/Borrow another ₹10,000/i));
    fireEvent.click(screen.getByRole('button', { name: /Submit Answer/i }));
    fireEvent.click(screen.getByRole('button', { name: /View Assessment Score/i }));

    expect(screen.getByText('75%')).toBeTruthy();
    expect(screen.getByText(/New Roadmap Topics Unlocked!/i)).toBeTruthy();
    expect(
      screen.getByText(/How Equities & Stocks Work, Mutual Funds: Pooled Diversification/i)
    ).toBeTruthy();

    // Attempt 3: Worse retake at 0% -> Proficient status MUST NOT downgrade
    fireEvent.click(screen.getByRole('button', { name: /Retry Assessment/i }));

    fireEvent.click(screen.getByText(/High-risk investments always guarantee high returns/i));
    fireEvent.click(screen.getByRole('button', { name: /Submit Answer/i }));
    fireEvent.click(screen.getByRole('button', { name: /Next Question/i }));

    fireEvent.click(screen.getByText(/All financial instruments have identical volatility/i));
    fireEvent.click(screen.getByRole('button', { name: /Submit Answer/i }));
    fireEvent.click(screen.getByRole('button', { name: /Next Question/i }));

    fireEvent.click(screen.getByText('False'));
    fireEvent.click(screen.getByRole('button', { name: /Submit Answer/i }));
    fireEvent.click(screen.getByRole('button', { name: /Next Question/i }));

    fireEvent.click(screen.getByText(/Borrow another ₹10,000/i));
    fireEvent.click(screen.getByRole('button', { name: /Submit Answer/i }));
    fireEvent.click(screen.getByRole('button', { name: /View Assessment Score/i }));

    const savedAfterWorseProficient = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || '{}'
    );
    expect(savedAfterWorseProficient.topicProgress['t-inv-basics'].mastery).toBe(
      'proficient'
    );
    expect(
      savedAfterWorseProficient.topicProgress['t-inv-basics'].bestScorePercent
    ).toBe(75);
  });

  it('10. P0-2 Bypass Closures: disables premature Roadmap Assess button and blocks LessonPage breadcrumb shortcuts from completing lessons or farming XP', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Student Demo/i }));
    fireEvent.click(screen.getAllByRole('button', { name: /^Learn$/i })[0]);

    const interestCard = screen
      .getByText('Interest, Compounding & Borrowing Costs')
      .closest('div.rounded-2xl') as HTMLElement;
    const assessBtn = within(interestCard).getByRole('button', {
      name: /Assess after lesson/i,
    }) as HTMLButtonElement;
    expect(assessBtn.disabled).toBe(true);
    fireEvent.click(assessBtn);
    expect(screen.queryByText(/Exit Assessment/i)).toBeNull();

    fireEvent.click(within(interestCard).getByRole('button', { name: /Start/i }));
    expect(screen.getByText(/Step 1 of 8/i)).toBeTruthy();

    const summaryCrumb = screen.getByRole('button', {
      name: /7\. Summary/i,
    }) as HTMLButtonElement;
    const assessmentCrumb = screen.getByRole('button', {
      name: /8\. Assessment/i,
    }) as HTMLButtonElement;

    expect(summaryCrumb.disabled).toBe(true);
    expect(assessmentCrumb.disabled).toBe(true);

    fireEvent.click(summaryCrumb);
    fireEvent.click(assessmentCrumb);

    expect(screen.getByText(/Step 1 of 8/i)).toBeTruthy();
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    expect(saved.xp).toBe(685);
    expect(saved.topicProgress['t-interest'].lessonCompleted).toBe(false);
  });

  it('11. Simplified 4-Tab Shell & Clean Literacy Baseline: renders Home · Learn · Practice · Profile, Capability Level card, 3 / 6 achievements, and zero brokerage tabs or state', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Student Demo/i }));

    expect(screen.getByText('Capability Level')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Home$/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /^Learn$/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /^Practice$/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /^Profile$/i }).length).toBeGreaterThan(0);

    // Confirm retired brokerage navigation destinations do not exist
    expect(screen.queryByRole('button', { name: /^Markets$/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Explore$/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Simulation$/i })).toBeNull();

    // Profile shows 3 / 6 Unlocked literacy achievements
    fireEvent.click(screen.getAllByRole('button', { name: /^Profile$/i })[0]);
    expect(screen.getByText(/3 \/ 6 Unlocked/i)).toBeTruthy();

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    expect(saved.completedScenarios).toEqual({});
    expect('virtualCash' in saved).toBe(false);
    expect('holdings' in saved).toBe(false);
  });

  it('12. Direct Domain Rules & Context Handler Guards: enforces pure learningRules.ts thresholds, transitive prerequisite chain, and scenario prerequisites', () => {
    // Pure domain rule unit checks
    expect(resolveNonDowngradingMastery('proficient', 25)).toBe('proficient');
    expect(resolveNonDowngradingMastery('mastered', 75)).toBe('mastered');
    expect(resolveNonDowngradingMastery('learning', 75)).toBe('proficient');
    expect(resolveNonDowngradingMastery('proficient', 100)).toBe('mastered');
    expect(
      hasPassedTopicAssessment({
        topicId: 't-money',
        lessonStarted: true,
        currentStepIndex: 6,
        lessonCompleted: true,
        bestScorePercent: 50,
        lastScorePercent: 50,
        attemptsCount: 1,
        lastAttemptDate: '09 Dec 2026',
        mastery: 'learning',
      })
    ).toBe(false);

    let ctxRef: ReturnType<typeof useFinacate> | null = null;
    const ContextProbe: React.FC = () => {
      ctxRef = useFinacate();
      return null;
    };

    const { unmount } = render(
      <FinacateProvider>
        <ContextProbe />
      </FinacateProvider>
    );

    expect(ctxRef).toBeTruthy();

    // 1. Direct completeLesson on locked topic ('t-stocks') is rejected with 0 XP
    act(() => {
      const res = ctxRef!.completeLesson('t-stocks');
      expect(res.xpEarned).toBe(0);
    });
    expect(ctxRef!.state.topicProgress['t-stocks'].lessonCompleted).toBe(false);

    // 2. Direct submitAssessment on unlocked-but-unread topic ('t-inv-basics') is rejected
    act(() => {
      const res = ctxRef!.submitAssessment('t-inv-basics', 4, 4);
      expect(res.xpEarned).toBe(0);
      expect(res.unlockedTopicTitles).toEqual([]);
    });
    expect(ctxRef!.isTopicUnlocked('t-stocks')).toBe(false);

    // 3. Direct submitDecisionScenario on prerequisite-gated scenario ('sc-credit-card-due', requires t-interest) is rejected
    act(() => {
      const res = ctxRef!.submitDecisionScenario(
        'sc-credit-card-due',
        'opt-pay-full'
      );
      expect(res.ok).toBe(false);
      expect(res.xpEarned).toBe(0);
    });
    expect(ctxRef!.state.xp).toBe(685);

    unmount();

    // 4. Transitive prerequisite chain check: spoofing t-trading as 'mastered' while t-risk-div is incomplete still blocks comprehension
    const spoofedTrading = buildInitialDemoState();
    spoofedTrading.topicProgress['t-trading'] = {
      topicId: 't-trading',
      lessonStarted: true,
      currentStepIndex: 6,
      lessonCompleted: true,
      bestScorePercent: 100,
      lastScorePercent: 100,
      attemptsCount: 1,
      lastAttemptDate: '09 Dec 2026',
      mastery: 'mastered',
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(spoofedTrading));

    render(
      <FinacateProvider>
        <ContextProbe />
      </FinacateProvider>
    );

    expect(ctxRef!.isTopicUnlocked('t-trading')).toBe(false);
    expect(ctxRef!.hasTopicComprehension('t-trading')).toBe(false);
    expect(
      ctxRef!
        .getMissingPrerequisiteTopics('t-trading')
        .map((t) => t.id)
    ).toEqual([
      't-inv-basics',
      't-stocks',
      't-mutual-funds',
      't-risk-div',
      't-trading',
    ]);
  });

  it('13. Frontend Key Security Guard: blocks sb_secret_* and service_role JWTs while allowing publishable and anon keys', () => {
    expect(detectPrivilegedKeyLeak('sb_secret_abc1234567890')).toBe(true);
    expect(detectPrivilegedKeyLeak('sb_publishable_abc1234567890')).toBe(false);

    const fakeServiceRoleJwt = `eyJhbGciOiJIUzI1NiJ9.${btoa(
      JSON.stringify({ role: 'service_role' })
    )}.sig`;
    const fakeAnonJwt = `eyJhbGciOiJIUzI1NiJ9.${btoa(
      JSON.stringify({ role: 'anon' })
    )}.sig`;

    expect(detectPrivilegedKeyLeak(fakeServiceRoleJwt)).toBe(true);
    expect(detectPrivilegedKeyLeak(fakeAnonJwt)).toBe(false);
  });

  it('14. Supabase Auth & DB-Side RLS Authorization: rejects unlisted users, ignores spoofed UI tab, and hydrates Student & Educator roles from auth.uid()', async () => {
    const rpcCalls: { fn: string; args?: unknown }[] = [];
    let signOutCount = 0;
    let currentMockEmail = 'outsider@example.com';

    const createMockClient = () =>
      ({
        auth: {
          signInWithPassword: vi.fn(async ({ email }: { email: string }) => {
            currentMockEmail = email;
            return {
              data: { user: { id: 'uid-test', email } },
              error: null,
            };
          }),
          getSession: vi.fn(async () => ({
            data: {
              session: { user: { id: 'uid-test', email: currentMockEmail } },
            },
          })),
          signOut: vi.fn(async () => {
            signOutCount += 1;
            return { error: null };
          }),
          onAuthStateChange: vi.fn(() => ({
            data: { subscription: { unsubscribe: vi.fn() } },
          })),
        },
        rpc: vi.fn(async (fn: string, args?: unknown) => {
          rpcCalls.push({ fn, args });
          if (fn === 'finacate_health_status') {
            return {
              data: { schema_ready: true, topic_rules_seeded: true },
              error: null,
            };
          }
          if (fn === 'resolve_authenticated_member') {
            if (currentMockEmail === 'alex.mathew@demo.finacate.edu') {
              return {
                data: {
                  authorized: true,
                  role: 'student',
                  member_id: 'stu-alex',
                  institution_id: 'inst-fdc-01',
                  cohort_id: 'cohort-fdc-2026',
                },
                error: null,
              };
            }
            if (currentMockEmail === 'faculty@demo.finacate.edu') {
              return {
                data: {
                  authorized: true,
                  role: 'educator',
                  member_id: 'ed-1',
                  institution_id: 'inst-fdc-01',
                  cohort_id: 'cohort-fdc-2026',
                },
                error: null,
              };
            }
            return {
              data: {
                authorized: false,
                role: null,
                detail: 'Account is not enrolled in a partner institution.',
              },
              error: null,
            };
          }
          return { data: { ok: true }, error: null };
        }),
        from: vi.fn((table: string) => {
          const chain: Record<string, unknown> = {};
          chain.select = vi.fn(() => chain);
          chain.eq = vi.fn(() => chain);
          chain.order = vi.fn(async () => {
            if (table === 'cohorts') {
              return {
                data: [
                  {
                    id: 'cohort-fdc-2026',
                    institution_id: 'inst-fdc-01',
                    name: 'Cohort 2026',
                    academic_year: '2026–27',
                    assigned_path_id: 'path-core',
                  },
                ],
                error: null,
              };
            }
            if (table === 'students') {
              return {
                data: [
                  {
                    id: 'stu-alex',
                    full_name: 'Alex Mathew',
                    student_code: 'FDC-2026-104',
                    program: 'B.Com (Hons.)',
                    year_label: 'Year 2',
                    xp: 720,
                    streak_days: 7,
                    last_active_label: 'Just now',
                    status_label: 'On Track',
                    weak_topics: [],
                  },
                ],
                error: null,
              };
            }
            return { data: [], error: null };
          });
          chain.maybeSingle = vi.fn(async () => {
            if (table === 'students') {
              return {
                data: {
                  id: 'stu-alex',
                  institution_id: 'inst-fdc-01',
                  cohort_id: 'cohort-fdc-2026',
                  student_code: 'FDC-2026-104',
                  full_name: 'Alex Mathew',
                  first_name: 'Alex',
                  email: 'alex.mathew@demo.finacate.edu',
                  program: 'B.Com (Hons.)',
                  semester: 'Semester 4',
                  avatar_initials: 'AM',
                  xp: 720,
                  streak_days: 7,
                  joined_label: 'Oct 2026',
                },
                error: null,
              };
            }
            if (table === 'cohorts') {
              return {
                data: { id: 'cohort-fdc-2026', assigned_path_id: 'path-core' },
                error: null,
              };
            }
            return { data: null, error: null };
          });
          if (table === 'student_topic_progress') {
            chain.select = vi.fn(async () => ({
              data: [
                {
                  student_id: 'stu-alex',
                  topic_id: 't-money',
                  lesson_started: true,
                  current_step_index: 6,
                  lesson_completed: true,
                  best_score_percent: 100,
                  last_score_percent: 100,
                  attempts_count: 1,
                  last_attempt_at: null,
                  mastery: 'mastered',
                },
                {
                  student_id: 'stu-alex',
                  topic_id: 't-cashflow',
                  lesson_started: true,
                  current_step_index: 6,
                  lesson_completed: true,
                  best_score_percent: 100,
                  last_score_percent: 100,
                  attempts_count: 1,
                  last_attempt_at: null,
                  mastery: 'mastered',
                },
                {
                  student_id: 'stu-alex',
                  topic_id: 't-budgeting',
                  lesson_started: true,
                  current_step_index: 6,
                  lesson_completed: true,
                  best_score_percent: 75,
                  last_score_percent: 75,
                  attempts_count: 1,
                  last_attempt_at: null,
                  mastery: 'proficient',
                },
              ],
              error: null,
            }));
          }
          return chain;
        }),
        functions: {
          invoke: vi.fn(async () => ({ data: { ok: true }, error: null })),
        },
      }) as unknown as SupabaseClient;

    setSupabaseClientForTesting(createMockClient());

    let ctxRef: ReturnType<typeof useFinacate> | null = null;
    const Probe: React.FC = () => {
      ctxRef = useFinacate();
      return null;
    };

    render(
      <FinacateProvider>
        <Probe />
      </FinacateProvider>
    );

    // 1. Unlisted email is rejected by DB-side resolve_authenticated_member and signed out
    await act(async () => {
      const rejected = await ctxRef!.signInWithCampusCredentials(
        'outsider@example.com',
        'Password123!'
      );
      expect(rejected.ok).toBe(false);
    });
    expect(ctxRef!.state.role).toBeNull();
    expect(signOutCount).toBe(1);

    // 2. Enrolled student signs in -> role comes strictly from DB ('student'), hydrated XP = 720
    await act(async () => {
      const ok = await ctxRef!.signInWithCampusCredentials(
        'alex.mathew@demo.finacate.edu',
        'CampusPass123!'
      );
      expect(ok.ok).toBe(true);
    });
    expect(ctxRef!.state.role).toBe('student');
    expect(ctxRef!.state.xp).toBe(720);
    expect(ctxRef!.supabaseStatus.authenticated).toBe(true);

    // 3. Authenticated student actions call Postgres RPCs / Edge Functions
    await act(async () => {
      ctxRef!.startOrUpdateLessonStep('t-saving', 2);
      ctxRef!.completeLesson('t-saving');
      ctxRef!.submitDecisionScenario('sc-stipend-budget', 'opt-balanced-system');
    });
    expect(rpcCalls.some((c) => c.fn === 'record_lesson_step')).toBe(true);
    expect(rpcCalls.some((c) => c.fn === 'complete_student_lesson')).toBe(true);
    expect(rpcCalls.some((c) => c.fn === 'submit_decision_scenario')).toBe(true);

    // 4. Enrolled educator signs in -> role comes from DB ('educator') & pathway update calls RPC
    await act(async () => {
      const edOk = await ctxRef!.signInWithCampusCredentials(
        'faculty@demo.finacate.edu',
        'FacultyPass123!'
      );
      expect(edOk.ok).toBe(true);
    });
    expect(ctxRef!.state.role).toBe('educator');
    await act(async () => {
      ctxRef!.assignLearningPathToCohort('path-markets');
    });
    expect(rpcCalls.some((c) => c.fn === 'assign_cohort_learning_path')).toBe(
      true
    );
  });

  it('15. Edge Function Assessment Grading & Disconnected/Unmigrated Fallback Handling', async () => {
    // Part A: Edge Function fails/undeployed -> falls back cleanly to submit_topic_assessment RPC
    const rpcSpy = vi.fn(async () => ({ data: { ok: true }, error: null }));
    const invokeSpy = vi.fn(async () => ({
      data: null,
      error: new Error('FunctionsFetchError: 404'),
    }));

    setSupabaseClientForTesting({
      rpc: rpcSpy,
      functions: { invoke: invokeSpy },
    } as unknown as SupabaseClient);

    await syncAssessmentToSupabase({
      topicId: 't-money',
      correctCount: 4,
      totalQuestions: 4,
      answersByQuestionId: { 'q-m-1': 1, 'q-m-2': 1, 'q-m-3': 1, 'q-m-4': 0 },
    });

    expect(invokeSpy).toHaveBeenCalledWith('submit-assessment', {
      body: {
        topicId: 't-money',
        answers: { 'q-m-1': 1, 'q-m-2': 1, 'q-m-3': 1, 'q-m-4': 0 },
      },
    });
    expect(rpcSpy).toHaveBeenCalledWith('submit_topic_assessment', {
      p_topic_id: 't-money',
      p_correct_count: 4,
      p_total_questions: 4,
    });

    // Part B: Unconfigured client -> probeSupabaseHealth reports 'unconfigured'
    setSupabaseClientForTesting(null);
    const unconf = await probeSupabaseHealth();
    expect(unconf.state).toBe('unconfigured');

    // Part C: Missing SQL migration (PGRST202) -> reports 'connected_needs_migration'
    setSupabaseClientForTesting({
      rpc: vi.fn(async () => ({
        data: null,
        error: {
          code: 'PGRST202',
          message: 'Could not find the function public.finacate_health_status',
        },
      })),
    } as unknown as SupabaseClient);
    const unmig = await probeSupabaseHealth();
    expect(unmig.state).toBe('connected_needs_migration');

    // Part D: Network disconnect -> reports 'connection_error' cleanly without throwing
    setSupabaseClientForTesting({
      rpc: vi.fn(async () => {
        throw new Error('Failed to fetch');
      }),
    } as unknown as SupabaseClient);
    const netErr = await probeSupabaseHealth();
    expect(netErr.state).toBe('connection_error');
  });
});
