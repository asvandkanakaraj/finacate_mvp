import type { DecisionScenario } from '../types/finacate';

export const DECISION_SCENARIOS: DecisionScenario[] = [
  {
    id: 'sc-stipend-budget',
    order: 1,
    category: 'Budgeting & Cash Flow',
    title: 'Allocating Your First ₹20,000 Monthly Internship Stipend',
    requiredTopicId: 't-budgeting',
    situation:
      'You just received your first ₹20,000 monthly internship stipend. Your fixed hostel share, meals, commute, and phone plan cost ₹10,500/month, and you currently have only ₹3,000 in emergency savings.',
    financialSnapshot: [
      { label: 'Monthly Stipend', value: '₹20,000' },
      { label: 'Essential Needs', value: '₹10,500 / mo' },
      { label: 'Current Buffer', value: '₹3,000' },
    ],
    question:
      'Which monthly cash-flow system builds stability without forcing unrealistic deprivation?',
    xpReward: 40,
    options: [
      {
        id: 'opt-untracked',
        label: 'Option A — Spend freely via UPI and save whatever is left on day 30',
        actionSummary:
          'Keep the entire ₹20,000 in one everyday UPI spending account and transfer any leftover balance at month-end.',
        isRecommended: false,
        immediateOutcome:
          'Small daily food-delivery and social outlays quietly absorb the ₹9,500 surplus, leaving ₹400–₹800 saved by day 30.',
        principleExplanation:
          'Treating savings as an afterthought exposes your entire surplus to frictionless digital impulse spending.',
        capabilityTakeaway:
          'Automate "Future You" transfers on payday first—then spend comfortably from what remains.',
      },
      {
        id: 'opt-balanced-system',
        label: 'Option B — Pay yourself first into an emergency bucket, then cap Wants',
        actionSummary:
          'Move ₹4,500 on payday into a separate emergency savings account, reserve ₹10,500 for Needs, and cap ₹5,000 for guilt-free Wants.',
        isRecommended: true,
        immediateOutcome:
          'Your emergency buffer grows by ₹4,500 every month (reaching ~₹30,000 in 6 months) while all bills and social plans stay funded.',
        principleExplanation:
          'Adapting the 50/30/20 framework (~52.5% Needs / 25% Wants / 22.5% Future You) separates spending money from safety-net money.',
        capabilityTakeaway:
          'A realistic budget protects both your present essentials and your future buffer automatically.',
      },
      {
        id: 'opt-illiquid-lock',
        label: 'Option C — Lock all ₹9,500 surplus into a 5-year lock-in product immediately',
        actionSummary:
          'Leave ₹0 for discretionary Wants and lock every spare rupee into a 5-year non-withdrawable instrument.',
        isRecommended: false,
        immediateOutcome:
          'The first unexpected ₹4,000 dental bill or exam fee forces you to borrow because your money cannot be accessed.',
        principleExplanation:
          'Skipping liquidity and zeroing out all personal flexibility leads to budget burnout and forced high-cost borrowing.',
        capabilityTakeaway:
          'Build liquid emergency reserves before locking money into multi-year commitments.',
      },
    ],
  },
  {
    id: 'sc-laptop-emergency',
    order: 2,
    category: 'Emergency Buffers & Liquidity',
    title: 'Handling a Sudden ₹14,000 Laptop Failure Before Semester Exams',
    requiredTopicId: 't-saving',
    situation:
      'Two weeks before final project submissions, your laptop motherboard fails and an authorised repair costs ₹14,000. You have ₹22,000 set aside in a liquid savings buffer and ₹4,000 in your checking account.',
    financialSnapshot: [
      { label: 'Urgent Repair Cost', value: '₹14,000' },
      { label: 'Liquid Safety Buffer', value: '₹22,000' },
      { label: 'Instant Loan App Offer', value: '36% APR + ₹600 fee' },
    ],
    question: 'How should you pay for this essential academic repair?',
    xpReward: 40,
    options: [
      {
        id: 'opt-use-buffer',
        label: 'Option A — Use ₹14,000 from your liquid buffer and schedule a 4-month rebuild',
        actionSummary:
          'Pay ₹14,000 directly from your ₹22,000 emergency reserve (leaving ₹8,000) and pause non-essential upgrades for 4 months to replenish it.',
        isRecommended: true,
        immediateOutcome:
          'You pay ₹0 in interest or processing fees, keep ₹8,000 in remaining buffer, and finish exams debt-free.',
        principleExplanation:
          'An emergency fund exists specifically for unexpected, urgent, essential expenses—using it for a genuine need is success, not failure.',
        capabilityTakeaway:
          'Deploy emergency reserves guilt-free for true necessities, then switch systematically into replenish mode.',
      },
      {
        id: 'opt-instant-loan',
        label: 'Option B — Take the 6-month instant credit app EMI to keep savings untouched',
        actionSummary:
          'Borrow ₹14,000 at 36% APR plus a ₹600 processing fee so your ₹22,000 savings balance still looks intact.',
        isRecommended: false,
        immediateOutcome:
          'Your savings earn ~3.5% interest while your loan charges 36% APR + fees—costing over ₹2,100 in net avoidable charges.',
        principleExplanation:
          'Holding low-yield cash while borrowing at 36% APR destroys net worth because borrowing rates dwarf deposit rates.',
        capabilityTakeaway:
          'Never pay 36% interest just to avoid touching cash that was saved for emergencies.',
      },
      {
        id: 'opt-skip-essentials',
        label: 'Option C — Delay next month’s hostel rent and exam registration fee',
        actionSummary:
          'Divert upcoming fixed rent and university fee money to pay the repair shop.',
        isRecommended: false,
        immediateOutcome:
          'Triggers university late penalties and landlord default notices two weeks later.',
        principleExplanation:
          'Raiding fixed essential obligations simply converts one urgent problem into a larger institutional penalty.',
        capabilityTakeaway:
          'Keep core fixed obligations ring-fenced from surprise one-off shocks.',
      },
    ],
  },
  {
    id: 'sc-credit-card-due',
    order: 3,
    category: 'Interest & Borrowing Discipline',
    title: 'Evaluating a ₹12,000 Credit Card Bill & the "Minimum Due" Option',
    requiredTopicId: 't-interest',
    situation:
      'Your starter credit card statement arrives showing ₹12,000 Total Amount Due and ₹600 Minimum Amount Due. The card’s revolving finance charge is 3.5% per month (42% annualised). You hold ₹18,000 in savings.',
    financialSnapshot: [
      { label: 'Total Statement Due', value: '₹12,000' },
      { label: 'Minimum Amount Due', value: '₹600 (5%)' },
      { label: 'Revolving APR', value: '42% p.a. (3.5%/mo)' },
    ],
    question: 'What happens depending on how you settle this statement before the due date?',
    xpReward: 45,
    options: [
      {
        id: 'opt-min-due',
        label: 'Option A — Pay only ₹600 Minimum Due so you stay "free of late fees"',
        actionSummary:
          'Pay ₹600 today and roll the remaining ₹11,400 forward to next month.',
        isRecommended: false,
        immediateOutcome:
          'You lose the interest-free grace period immediately—3.5%/month interest accrues from day 1 on both ₹11,400 AND every new purchase you swipe.',
        principleExplanation:
          'Minimum Due only avoids a late-payment default mark; it activates Finacate’s costliest debt trap (36%–45% revolving APR + 18% GST on interest).',
        capabilityTakeaway:
          'Treat Credit Card Total Amount Due—never Minimum Due—as your true bill.',
      },
      {
        id: 'opt-pay-full',
        label: 'Option B — Pay the full ₹12,000 before the due date and lower your card spend cap',
        actionSummary:
          'Clear 100% of the ₹12,000 bill on time, preserve ₹6,000 in savings, and set an in-app card spend limit you can always pay in full.',
        isRecommended: true,
        immediateOutcome:
          'You pay ₹0 interest, keep your interest-free grace period intact, and build a clean on-time credit repayment history.',
        principleExplanation:
          'Paying a 42% APR balance in full guarantees an immediate 42% annualised cost saving that no safe investment can match.',
        capabilityTakeaway:
          'Only swipe on a credit card what is already backed by cash in your budget.',
      },
      {
        id: 'opt-cash-advance',
        label: 'Option C — Withdraw ₹12,000 cash at an ATM from another credit card',
        actionSummary:
          'Use a credit-card ATM cash advance to pay off the first card statement.',
        isRecommended: false,
        immediateOutcome:
          'Triggers an instant ₹500 cash-advance fee plus 42% APR compounding from the exact second of withdrawal with zero grace period.',
        principleExplanation:
          'Credit card cash advances carry immediate fees and zero interest-free days, accelerating debt compounding.',
        capabilityTakeaway:
          'Never rotate revolving credit-card debt through cash advances.',
      },
    ],
  },
  {
    id: 'sc-goal-horizon',
    order: 4,
    category: 'Time Horizon & Risk Alignment',
    title: 'Matching ₹30,000 to a 9-Month Post-Graduation Relocation Goal',
    requiredTopicId: 't-inv-basics',
    situation:
      'You have saved ₹30,000 specifically for your post-graduation city relocation deposit in 9 months (on top of a separate emergency buffer). You also plan to invest ₹2,000/month toward a 7-year wealth-building goal.',
    financialSnapshot: [
      { label: 'Relocation Deposit Goal', value: '₹30,000 in 9 months' },
      { label: 'Long-Term Habit', value: '₹2,000 / mo (7+ yrs)' },
      { label: 'Key Constraint', value: 'Deposit date is fixed' },
    ],
    question:
      'How should you match financial instruments to these two very different time horizons?',
    xpReward: 45,
    options: [
      {
        id: 'opt-social-tip',
        label: 'Option A — Put the ₹30,000 relocation fund into trending small-cap stocks',
        actionSummary:
          'Invest the 9-month relocation deposit in volatile equities hoping to grow it to ₹40,000 quickly.',
        isRecommended: false,
        immediateOutcome:
          'A normal 20% market pullback in month 8 shrinks your ₹30,000 deposit to ₹24,000 right when the landlord needs payment.',
        principleExplanation:
          'Equities can swing sharply over 6–12 months; short, fixed deadlines cannot wait out a market recovery cycle.',
        capabilityTakeaway:
          'Money needed within 1–2 years belongs in capital-preservation instruments, never volatile stocks.',
      },
      {
        id: 'opt-horizon-split',
        label: 'Option B — Keep ₹30,000 in a 9-month FD/Liquid reserve; run the ₹2,000/mo SIP for the 7-year goal',
        actionSummary:
          'Protect the 9-month ₹30,000 relocation deposit in a fixed-maturity deposit or liquid reserve, while directing the 7-year ₹2,000/mo flow toward diversified long-term growth.',
        isRecommended: true,
        immediateOutcome:
          'Your ₹30,000 deposit plus steady interest is 100% ready on moving day, while your 7-year monthly plan benefits from long-horizon compounding.',
        principleExplanation:
          'Matching each goal’s time horizon to the right risk level prevents forced selling during short-term market dips.',
        capabilityTakeaway:
          'Always define your time horizon and downside tolerance before choosing any financial product.',
      },
      {
        id: 'opt-idle-checking',
        label: 'Option C — Keep both the 9-month cash and 7-year money idle in a 0%–2.5% spending account',
        actionSummary:
          'Avoid every financial product indefinitely and leave 7-year savings mixed inside your daily UPI checking balance.',
        isRecommended: false,
        immediateOutcome:
          'At 6% annual inflation, idle 7-year cash steadily loses real purchasing power and risks accidental everyday spending.',
        principleExplanation:
          'While short-term goals need safety, multi-year wealth left below inflation experiences guaranteed real purchasing-power erosion.',
        capabilityTakeaway:
          'Balance short-term capital safety with long-term inflation protection.',
      },
    ],
  },
];
