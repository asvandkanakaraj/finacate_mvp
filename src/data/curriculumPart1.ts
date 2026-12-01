import type { Topic } from '../types/finacate';

export const CURRICULUM_TOPICS_PART_1: Topic[] = [
  {
    id: 't-money',
    academyId: 'acad-foundations',
    level: 1,
    order: 1,
    title: 'Understanding Money & Purchasing Power',
    shortTitle: 'Understanding Money',
    summary:
      'Learn how money functions as a medium of exchange, store of value, and unit of account—and why inflation changes what ₹1,000 buys over time.',
    whyItMatters:
      'Every saving and investing decision begins with distinguishing nominal rupee amounts from real purchasing power.',
    estimatedMinutes: 8,
    xpLesson: 40,
    xpAssessment: 60,
    xpMasteryBonus: 30,
    prerequisiteTopicIds: [],
    prerequisiteExplanation: 'Foundational starting point — open to all learners.',
    lessonSteps: [
      {
        id: 's1',
        stepType: 'introduction',
        label: '1. Introduction',
        heading: 'Why ₹1,000 today is not the same as ₹1,000 five years from now',
        body: [
          'Money is often treated as a static score, yet its real value is measured by what goods, education, transport, or rent it can actually purchase.',
          'Before comparing bank accounts, fixed deposits, or mutual funds, you need a clear mental model of how money stores value and why idle cash slowly loses purchasing power.',
        ],
        diagramNodes: [
          { title: 'Medium of Exchange', subtitle: 'Replaces barter for daily transactions' },
          { title: 'Unit of Account', subtitle: 'Measures prices, stipends & budgets' },
          { title: 'Store of Value', subtitle: 'Preserves purchasing power across time' },
        ],
      },
      {
        id: 's2',
        stepType: 'objective',
        label: '2. Learning Objective',
        heading: 'What you will be able to evaluate',
        body: ['By the end of this topic, you will be able to:'],
        keyPoints: [
          'Explain the three core economic functions of money in everyday life.',
          'Distinguish between nominal value (face value in ₹) and real value (purchasing power).',
          'Calculate how annual inflation erodes idle cash over multi-year horizons.',
        ],
      },
      {
        id: 's3',
        stepType: 'concept',
        label: '3. Concept Explanation',
        heading: 'Nominal rupees vs. real purchasing power',
        body: [
          'Inflation is the sustained rise in general prices over time. If campus meal plans and transport costs rise by 6% a year, an uninvested ₹10,000 note kept in a drawer still reads ₹10,000 next year—its nominal value did not change.',
          'However, a basket of essentials that cost ₹10,000 now costs ₹10,600. Your real purchasing power declined unless your money earned at least 6% after tax.',
        ],
        comparisonTable: {
          headers: ['Scenario after 1 Year (6% Inflation)', 'Nominal Balance', 'Cost of ₹10,000 Basket', 'Real Outcome'],
          rows: [
            ['Cash in drawer (0% return)', '₹10,000', '₹10,600', '₹600 shortfall in purchasing power'],
            ['Savings account (3.5% interest)', '₹10,350', '₹10,600', 'Partial protection; ₹250 gap'],
            ['Instrument earning 7.5%', '₹10,750', '₹10,600', 'Purchasing power preserved + real growth'],
          ],
        },
      },
      {
        id: 's4',
        stepType: 'example',
        label: '4. Real-World Example',
        heading: 'Planning for a ₹60,000 laptop upgrade in 3 years',
        body: [
          'Suppose Neha, a first-year engineering student, plans to replace her laptop in 3 years. Today the model she needs costs ₹60,000.',
          'At 5.5% annual price inflation, a comparable machine in 3 years will cost roughly ₹70,450. Planning strictly around today’s ₹60,000 sticker price leaves her ₹10,450 short when she needs to buy.',
        ],
        callout: {
          title: 'Key Principle',
          text: 'Holding cash is safe from market swings in the short term, but exposed to inflation risk over the long term.',
          tone: 'teal',
        },
      },
      {
        id: 's5',
        stepType: 'practice',
        label: '5. Interactive Practice',
        heading: 'Test how interest vs. inflation shapes real value',
        body: [
          'Adjust the sliders below to compare how nominal growth and inflation interact over time.',
        ],
        practice: {
          type: 'interest_compare',
          prompt: 'Compare nominal balance against inflation-adjusted purchasing power',
          helperNote: 'Notice what happens when your annual return rate is lower than inflation.',
        },
      },
      {
        id: 's6',
        stepType: 'check',
        label: '6. Knowledge Check',
        heading: 'Quick comprehension check',
        body: ['Check your understanding before wrapping up the lesson.'],
        inlineCheck: {
          question:
            'Your savings earn 4% interest in a year while everyday prices rise by 6%. What happened to your money?',
          options: [
            'Both nominal rupees and purchasing power increased.',
            'Nominal rupees increased, but real purchasing power decreased.',
            'Nominal rupees decreased by 2%.',
            'Inflation has no effect if money sits in a regulated bank.',
          ],
          correctIndex: 1,
          explanation:
            'You hold 4% more rupees nominally, but goods rose 6%—so your balance buys slightly less than it did a year ago.',
        },
      },
      {
        id: 's7',
        stepType: 'summary',
        label: '7. Summary',
        heading: 'Topic takeaways',
        body: ['You have completed the core concepts for Understanding Money.'],
        keyPoints: [
          'Money works as a medium of exchange, unit of account, and store of value.',
          'Nominal value counts rupees; real value measures what those rupees can buy.',
          'Managing money well requires balancing short-term safety with long-term inflation protection.',
        ],
      },
    ],
    assessmentQuestions: [
      {
        id: 'q-m-1',
        format: 'mcq',
        formatLabel: 'Multiple Choice',
        conceptTag: 'Real vs Nominal Value',
        question: 'Which statement accurately describes real return?',
        options: [
          'The stated annual percentage rate before considering price rises.',
          'The return remaining after accounting for inflation.',
          'The total cash withdrawn from an ATM in a month.',
          'Guaranteed profit from equity trading.',
        ],
        correctIndex: 1,
        explanation:
          'Real return adjusts nominal return for inflation, showing whether your purchasing power actually grew.',
      },
      {
        id: 'q-m-2',
        format: 'calculation',
        formatLabel: 'Calculation',
        conceptTag: 'Inflation Impact',
        question:
          'A semester hostel fee is ₹50,000 today. If fees increase by 6% over the next year, what will next year’s fee be?',
        options: ['₹50,600', '₹53,000', '₹56,000', '₹47,000'],
        correctIndex: 1,
        explanation: '6% of ₹50,000 is ₹3,000 (50,000 × 0.06). Adding ₹3,000 gives ₹53,000.',
      },
      {
        id: 'q-m-3',
        format: 'true_false',
        formatLabel: 'True / False',
        conceptTag: 'Store of Value',
        question:
          'True or False: Keeping 100% of long-term 10-year savings in physical cash eliminates all financial risk.',
        options: ['True', 'False'],
        correctIndex: 1,
        explanation:
          'False. Physical cash avoids market volatility, but it suffers guaranteed purchasing-power erosion when inflation is positive, alongside theft or loss risk.',
      },
      {
        id: 'q-m-4',
        format: 'scenario',
        formatLabel: 'Scenario Analysis',
        conceptTag: 'Purchasing Power',
        contextScenario:
          'Rohan receives a ₹20,000 stipend in Year 1 and the exact same ₹20,000 stipend in Year 2, while student living costs rise by 7%.',
        question: 'How has Rohan’s financial position changed in Year 2?',
        options: [
          'His nominal income stayed flat, while his real purchasing power fell.',
          'Both his nominal and real income stayed identical.',
          'His real income increased by 7%.',
          'Inflation only affects business owners, not students.',
        ],
        correctIndex: 0,
        explanation:
          'Because living costs rose 7% while his ₹20,000 stipend stayed unchanged, he must cover higher expenses with the same rupee amount.',
      },
    ],
  },
  {
    id: 't-cashflow',
    academyId: 'acad-foundations',
    level: 1,
    order: 2,
    title: 'Income, Expenses & Net Cash Flow',
    shortTitle: 'Income & Cash Flow',
    summary:
      'Understand inflows, fixed obligations, variable spending, and why positive net cash flow is the engine behind every financial goal.',
    whyItMatters:
      'Without a surplus between what comes in and what goes out, saving and investing cannot begin sustainably.',
    estimatedMinutes: 9,
    xpLesson: 40,
    xpAssessment: 60,
    xpMasteryBonus: 30,
    prerequisiteTopicIds: ['t-money'],
    prerequisiteExplanation: 'Build on Understanding Money before mapping personal cash flow.',
    lessonSteps: [
      {
        id: 'cf1',
        stepType: 'introduction',
        label: '1. Introduction',
        heading: 'Cash flow is direction, not just income size',
        body: [
          'Many young earners assume higher income automatically creates financial stability. In practice, stability comes from the gap between inflows and outflows—your net cash flow.',
          'Tracking where money enters and leaves gives you agency before making commitments.',
        ],
      },
      {
        id: 'cf2',
        stepType: 'objective',
        label: '2. Learning Objective',
        heading: 'Skills covered in this lesson',
        body: ['After completing this lesson, you will be able to:'],
        keyPoints: [
          'Categorise student inflows (allowances, internships, scholarships, freelance work).',
          'Separate fixed obligations from flexible variable expenses.',
          'Compute monthly net cash flow and diagnose cash-flow deficits.',
        ],
      },
      {
        id: 'cf3',
        stepType: 'concept',
        label: '3. Concept Explanation',
        heading: 'Fixed vs. variable outflows',
        body: [
          'Fixed expenses stay predictable every month—such as PG rent, metro pass, or broadband bills. Variable expenses fluctuate with daily choices—such as food delivery, cinema outings, or impulse shopping.',
          'Net Cash Flow = Total Monthly Inflows − Total Monthly Outflows. A positive surplus builds buffers; a negative deficit forces borrowing or depletes savings.',
        ],
        comparisonTable: {
          headers: ['Category', 'Predictability', 'Examples', 'Adjustment Speed'],
          rows: [
            ['Fixed Expenses', 'High (monthly)', 'Hostel/PG rent, mobile plan, tuition EMI', 'Slow — requires contract/housing change'],
            ['Variable Essentials', 'Moderate', 'Groceries, local commute, study materials', 'Moderate — can optimize habits'],
            ['Discretionary Wants', 'Flexible', 'Quick-commerce snacks, dining out, gaming', 'Immediate — adjustable this week'],
          ],
        },
      },
      {
        id: 'cf4',
        stepType: 'example',
        label: '4. Real-World Example',
        heading: 'Why tiny recurring outflows add up silently',
        body: [
          'Kabir earns ₹15,000/month from a campus design internship. His rent and essentials total ₹10,500. Yet at month-end his account sits near ₹150.',
          'Reviewing his UPI statement reveals ₹140/day on late-night deliveries and subscriptions (₹4,200/month). Once visible, trimming just half frees ₹2,100/month—over ₹25,000 a year.',
        ],
      },
      {
        id: 'cf5',
        stepType: 'practice',
        label: '5. Interactive Practice',
        heading: 'Classify monthly outflows & inspect cash-flow surplus',
        body: ['Toggle expense choices below to observe how small variable adjustments change annual savings capacity.'],
        practice: {
          type: 'expense_classifier',
          prompt: 'Adjust variable spending items on a ₹18,000 monthly student inflow',
          helperNote: 'Watch how a 10–15% monthly surplus compounds across 12 months.',
        },
      },
      {
        id: 'cf6',
        stepType: 'check',
        label: '6. Knowledge Check',
        heading: 'Verify cash-flow reasoning',
        body: ['Select the strongest response below.'],
        inlineCheck: {
          question:
            'If your monthly internship income drops temporarily by ₹3,000 while PG rent stays fixed, which lever adjusts fastest?',
          options: [
            'Discretionary variable spending (dining out, non-essential subscriptions)',
            'Signed 11-month housing rent agreement',
            'University semester examination fee',
            'Taking a high-interest instant app loan',
          ],
          correctIndex: 0,
          explanation:
            'Discretionary variable costs can be paused or scaled down immediately without breaking contracts or incurring interest.',
        },
      },
      {
        id: 'cf7',
        stepType: 'summary',
        label: '7. Summary',
        heading: 'Key takeaways',
        body: ['Cash flow visibility turns vague money stress into clear trade-offs.'],
        keyPoints: [
          'Net cash flow equals inflows minus fixed and variable outflows.',
          'Keep fixed obligations reasonable so temporary income dips do not cause distress.',
          'Audit small recurring digital payments monthly.',
        ],
      },
    ],
    assessmentQuestions: [
      {
        id: 'q-cf-1',
        format: 'calculation',
        formatLabel: 'Calculation',
        conceptTag: 'Net Cash Flow',
        question:
          'Ananya receives ₹12,000 allowance and ₹6,000 tutoring pay. Her rent is ₹8,500, groceries/transport ₹4,500, and leisure ₹2,200. What is her monthly net cash flow?',
        options: ['+₹2,800 surplus', '+₹5,000 surplus', '-₹1,200 deficit', '₹0 break-even'],
        correctIndex: 0,
        explanation:
          'Total inflows = ₹18,000. Total outflows = 8,500 + 4,500 + 2,200 = ₹15,200. Net cash flow = 18,000 − 15,200 = +₹2,800.',
      },
      {
        id: 'q-cf-2',
        format: 'mcq',
        formatLabel: 'Multiple Choice',
        conceptTag: 'Expense Structure',
        question: 'Why is committing 80% of your monthly income to fixed expenses risky?',
        options: [
          'Banks prohibit fixed expenses above 50%.',
          'Little room remains for variable essentials, emergencies, or any drop in income.',
          'Fixed expenses always carry 24% interest.',
          'It increases your credit score too rapidly.',
        ],
        correctIndex: 1,
        explanation:
          'High fixed costs reduce flexibility; even a minor unexpected medical or academic expense can push you into debt.',
      },
      {
        id: 'q-cf-3',
        format: 'ordering',
        formatLabel: 'Priority Order',
        conceptTag: 'Cash Allocation',
        question: 'When monthly inflow arrives, what is the healthiest sequence for allocating cash?',
        options: [
          'Discretionary shopping → Essential bills → Save whatever is left',
          'Essential obligations & planned savings transfer → Flexible discretionary spending',
          'Speculative stock trades → Rent → Groceries',
          'Borrow on credit → Spend → Check bank balance quarterly',
        ],
        correctIndex: 1,
        explanation:
          'Covering essentials and setting aside planned savings first ("pay yourself first") prevents lifestyle creep from absorbing your surplus.',
      },
      {
        id: 'q-cf-4',
        format: 'true_false',
        formatLabel: 'True / False',
        conceptTag: 'Deficit Management',
        question:
          'True or False: Someone earning ₹60,000/month and spending ₹63,000/month is building less wealth than someone earning ₹20,000/month and saving ₹3,000/month.',
        options: ['True', 'False'],
        correctIndex: 0,
        explanation:
          'True. Spending ₹63,000 on ₹60,000 income creates a ₹3,000 monthly deficit (net worth falls), whereas saving ₹3,000 builds positive net worth.',
      },
    ],
  },
  {
    id: 't-budgeting',
    academyId: 'acad-personal-finance',
    level: 1,
    order: 3,
    title: 'Practical Budgeting & Spending Trade-offs',
    shortTitle: 'Budgeting Systems',
    summary:
      'Design a realistic student budget using adaptable frameworks like 50/30/20 without micromanaging every ₹10 chai.',
    whyItMatters:
      'A budget is not punishment—it is a deliberate plan so you can spend guilt-free on what matters while funding future goals.',
    estimatedMinutes: 10,
    xpLesson: 45,
    xpAssessment: 65,
    xpMasteryBonus: 30,
    prerequisiteTopicIds: ['t-cashflow'],
    prerequisiteExplanation: 'Complete Income, Expenses & Net Cash Flow before building a structured budget.',
    lessonSteps: [
      {
        id: 'b1',
        stepType: 'introduction',
        label: '1. Introduction',
        heading: 'Why rigid budgets break—and flexible systems stick',
        body: [
          'Most people abandon budgets within two weeks because they set unrealistic zero-fun targets. Sustainable budgeting groups spending into broad buckets rather than policing every minor purchase.',
        ],
      },
      {
        id: 'b2',
        stepType: 'objective',
        label: '2. Learning Objective',
        heading: 'What you will practise',
        body: ['In this lesson you will learn how to:'],
        keyPoints: [
          'Apply and adapt the 50/30/20 guideline to Indian college & early-career realities.',
          'Handle irregular semester or festival expenses using sinking buckets.',
          'Evaluate trade-offs calmly when priorities compete.',
        ],
      },
      {
        id: 'b3',
        stepType: 'concept',
        label: '3. Concept Explanation',
        heading: 'The 50 / 30 / 20 starting benchmark',
        body: [
          'A widely used baseline divides take-home inflows into three buckets: ~50% Needs (rent, food, transport, utilities), ~30% Wants (eating out, travel, hobbies), and ~20% Savings & Future Goals.',
          'In high-rent metro cities, a student or fresher might start at 65% Needs / 20% Wants / 15% Savings—and raise the savings share as income grows.',
        ],
        diagramNodes: [
          { title: '50% Needs', subtitle: 'Housing, nutrition, commute, core study costs' },
          { title: '30% Wants', subtitle: 'Social outings, streaming, upgrades' },
          { title: '20% Future You', subtitle: 'Emergency buffer & goal-based investing' },
        ],
      },
      {
        id: 'b4',
        stepType: 'example',
        label: '4. Real-World Example',
        heading: 'Planning for annual ₹6,000 exam & travel expenses',
        body: [
          'Predictable non-monthly costs—like train tickets home twice a year or annual software renewals—often wreck monthly budgets because we treat them as "surprises."',
          'Setting aside ₹500 each month into a dedicated travel/academic bucket turns a painful ₹6,000 hit into a smooth routine.',
        ],
      },
      {
        id: 'b5',
        stepType: 'practice',
        label: '5. Interactive Practice',
        heading: 'Interactive 50/30/20 Budget Simulator',
        body: ['Allocate a monthly income across Needs, Wants, and Savings to see whether your plan balances.'],
        practice: {
          type: 'budget_allocator',
          prompt: 'Balance a ₹24,000 monthly budget across Needs, Wants & Savings',
          helperNote: 'Keep total allocation at 100% while maintaining at least 15–20% for Future Goals.',
        },
      },
      {
        id: 'b6',
        stepType: 'check',
        label: '6. Knowledge Check',
        heading: 'Check your trade-off judgment',
        body: ['Choose the most sustainable budgeting response.'],
        inlineCheck: {
          question:
            'Your PG rent in Bengaluru takes 60% of your stipend. How should you adapt the 50/30/20 framework?',
          options: [
            'Abandon budgeting completely until you earn ₹1,00,000/month.',
            'Dial Wants down to ~25% so you still protect a consistent 15% Savings habit.',
            'Skip meals so Needs drop to 30%.',
            'Fund Wants using buy-now-pay-later credit.',
          ],
          correctIndex: 1,
          explanation:
            'Frameworks are adaptable guides. Moderating discretionary Wants preserves a steady saving habit even when housing costs are high.',
        },
      },
      {
        id: 'b7',
        stepType: 'summary',
        label: '7. Summary',
        heading: 'Budgeting essentials',
        body: ['A good budget reflects your real life and protects your next step.'],
        keyPoints: [
          'Group spending into Needs, Wants, and Savings/Goals for clarity.',
          'Automate savings right after receiving your stipend or salary.',
          'Break predictable annual expenses into small monthly sinking contributions.',
        ],
      },
    ],
    assessmentQuestions: [
      {
        id: 'q-b-1',
        format: 'calculation',
        formatLabel: 'Calculation',
        conceptTag: '50/30/20 Rule',
        question:
          'Following a 50/30/20 budget on ₹25,000 monthly take-home pay, how much goes toward Savings & Future Goals?',
        options: ['₹2,500', '₹5,000', '₹7,500', '₹12,500'],
        correctIndex: 1,
        explanation: '20% of ₹25,000 = 25,000 × 0.20 = ₹5,000 per month.',
      },
      {
        id: 'q-b-2',
        format: 'scenario',
        formatLabel: 'Scenario Analysis',
        conceptTag: 'Sinking Funds',
        contextScenario:
          'Priya knows her professional certification exam in 6 months costs ₹9,000, and she wants to pay without touching her emergency fund or borrowing.',
        question: 'What is the most effective budgeting tactic?',
        options: [
          'Set aside ₹1,500 per month in a separate goal bucket for the next 6 months.',
          'Wait until month 6 and hope her expenses are zero that month.',
          'Put ₹9,000 into a volatile small-cap stock for 5 months.',
          'Take a credit card cash advance in month 6.',
        ],
        correctIndex: 0,
        explanation:
          '₹9,000 ÷ 6 months = ₹1,500/month in a safe, liquid bucket—eliminating last-minute financial stress.',
      },
      {
        id: 'q-b-3',
        format: 'mcq',
        formatLabel: 'Multiple Choice',
        conceptTag: 'Pay Yourself First',
        question: 'What does "pay yourself first" mean in personal budgeting?',
        options: [
          'Buying luxury items on day one of the month.',
          'Transferring your planned savings immediately when income arrives before discretionary spending.',
          'Ignoring utility bills until the end of the quarter.',
          'Withdrawing your entire bank balance in cash.',
        ],
        correctIndex: 1,
        explanation:
          'Automating savings at the start of the month treats future security as a priority rather than an afterthought.',
      },
      {
        id: 'q-b-4',
        format: 'true_false',
        formatLabel: 'True / False',
        conceptTag: 'Short-Term Goals',
        question:
          'True or False: Money needed for college tuition 3 months from now should be invested in high-risk equities to maximise returns.',
        options: ['True', 'False'],
        correctIndex: 1,
        explanation:
          'False. Equities can drop sharply over a 3-month window; short-term essential obligations belong in safe, liquid instruments.',
      },
    ],
  },
  {
    id: 't-saving',
    academyId: 'acad-personal-finance',
    level: 2,
    order: 4,
    title: 'Disciplined Saving & Goal Buckets',
    shortTitle: 'Saving & Goal Buckets',
    summary:
      'Match short-, medium-, and long-term goals with appropriate liquidity and safety so you never raid long-term investments early.',
    whyItMatters:
      'Saving creates stability and optionality; clear goal timelines tell you where each rupee belongs.',
    estimatedMinutes: 8,
    xpLesson: 45,
    xpAssessment: 65,
    xpMasteryBonus: 30,
    prerequisiteTopicIds: ['t-budgeting'],
    prerequisiteExplanation: 'Understand Practical Budgeting before structuring multi-horizon saving buckets.',
    lessonSteps: [
      {
        id: 'sv1',
        stepType: 'introduction',
        label: '1. Introduction',
        heading: 'Saving vs. investing: why you need both',
        body: [
          'Saving prioritises capital safety and quick access (liquidity). Investing accepts measured risk over longer horizons to outpace inflation.',
          'Mixing all your money in one savings account makes it easy to overspend—and putting everything into stocks leaves you vulnerable if you need cash next month.',
        ],
      },
      {
        id: 'sv2',
        stepType: 'objective',
        label: '2. Learning Objective',
        heading: 'What you will learn',
        body: ['You will be able to:'],
        keyPoints: [
          'Segment financial goals into short (<1 yr), medium (1–3 yrs), and long (5+ yrs) horizons.',
          'Evaluate liquidity and capital protection for near-term goals.',
          'Build consistent saving habits regardless of starting amount.',
        ],
      },
      {
        id: 'sv3',
        stepType: 'concept',
        label: '3. Concept Explanation',
        heading: 'Time horizon dictates where money sits',
        body: [
          'The golden rule of goal bucketing is matching asset behaviour to when you need the cash.',
        ],
        comparisonTable: {
          headers: ['Goal Horizon', 'Example Goal', 'Primary Priority', 'Typical Vehicle'],
          rows: [
            ['0 – 12 Months', 'Exam fee, internship relocation', '100% safety & instant access', 'Savings account / Sweep FD / Liquid fund'],
            ['1 – 3 Years', 'Postgrad tuition buffer, laptop', 'Stability + modest yield', 'Fixed Deposit / Short-duration debt fund'],
            ['5+ Years', 'Long-term wealth capability', 'Beating inflation', 'Diversified equity / Index SIPs'],
          ],
        },
      },
      {
        id: 'sv4',
        stepType: 'example',
        label: '4. Real-World Example',
        heading: 'Consistency beats waiting for a big salary',
        body: [
          'Saving ₹1,500/month during two final years of college builds ₹36,000 in principal—plus the behavioural muscle of living below your means before your first full-time paycheque arrives.',
        ],
      },
      {
        id: 'sv5',
        stepType: 'practice',
        label: '5. Interactive Practice',
        heading: 'Match goals with the right risk-liquidity profile',
        body: ['Explore how horizon affects risk suitability below.'],
        practice: {
          type: 'risk_return_matcher',
          prompt: 'Select a goal timeline to see why liquidity or growth dominates',
          helperNote: 'Short horizons cannot recover easily from a 20% market drawdown.',
        },
      },
      {
        id: 'sv6',
        stepType: 'check',
        label: '6. Knowledge Check',
        heading: 'Quick check',
        body: ['Test goal-horizon matching.'],
        inlineCheck: {
          question: 'What does "liquidity" mean for a financial instrument?',
          options: [
            'How quickly and easily you can convert it into usable cash without significant loss of value.',
            'Guaranteed 15% annual return.',
            'Tax exemption on international transfers.',
            'Automatic stock market leverage.',
          ],
          correctIndex: 0,
          explanation:
            'High liquidity means you can access your money quickly at predictable value—vital for short-term needs.',
        },
      },
      {
        id: 'sv7',
        stepType: 'summary',
        label: '7. Summary',
        heading: 'Key takeaways',
        body: ['Purposeful saving protects future investing.'],
        keyPoints: [
          'Separate savings into named goal buckets so each rupee has a job.',
          'Never expose <12-month essential cash to stock market volatility.',
          'Habit consistency matters more early on than rupee size.',
        ],
      },
    ],
    assessmentQuestions: [
      {
        id: 'q-sv-1',
        format: 'mcq',
        formatLabel: 'Multiple Choice',
        conceptTag: 'Liquidity',
        question: 'Which asset generally offers the highest liquidity and near-zero price volatility?',
        options: [
          'Residential real estate plot',
          'Regulated bank savings account / overnight liquid reserve',
          'Mid-cap sector equity shares',
          'Collectible sneakers',
        ],
        correctIndex: 1,
        explanation:
          'Bank savings and overnight/liquid reserves provide rapid withdrawal without major price swings.',
      },
      {
        id: 'q-sv-2',
        format: 'scenario',
        formatLabel: 'Scenario Analysis',
        conceptTag: 'Horizon Matching',
        contextScenario:
          'Vikram saved ₹45,000 for his sister’s wedding gift and travel happening in 4 months.',
        question: 'Where is it most responsible to hold this ₹45,000?',
        options: [
          'A high-safety savings account or short-term fixed deposit maturing in 90 days',
          'Intraday options trading',
          'A 10-year lock-in bond',
          'A single volatile tech stock',
        ],
        correctIndex: 0,
        explanation:
          'With a 4-month deadline, preserving principal and ensuring timely access is far more important than chasing extra return.',
      },
      {
        id: 'q-sv-3',
        format: 'true_false',
        formatLabel: 'True / False',
        conceptTag: 'Behavioural Finance',
        question:
          'True or False: Waiting to save until your income doubles is usually more effective than starting small now.',
        options: ['True', 'False'],
        correctIndex: 1,
        explanation:
          'False. Without an established saving habit, expenses usually expand to match higher income ("lifestyle inflation").',
      },
      {
        id: 'q-sv-4',
        format: 'calculation',
        formatLabel: 'Calculation',
        conceptTag: 'Goal Math',
        question:
          'To accumulate a ₹30,000 relocation buffer in 10 months without relying on market returns, how much must you save monthly?',
        options: ['₹1,500', '₹2,500', '₹3,000', '₹5,000'],
        correctIndex: 2,
        explanation: '₹30,000 ÷ 10 months = ₹3,000 per month.',
      },
    ],
  },
  {
    id: 't-emergency',
    academyId: 'acad-personal-finance',
    level: 2,
    order: 5,
    title: 'Building an Emergency Fund',
    shortTitle: 'Emergency Funds',
    summary:
      'Calculate your personal 3–6 month essential safety net so unexpected medical, repair, or job gaps never force high-interest debt.',
    whyItMatters:
      'An emergency fund is your personal insurance buffer—and the essential foundation before taking investment risk.',
    estimatedMinutes: 10,
    xpLesson: 50,
    xpAssessment: 70,
    xpMasteryBonus: 35,
    prerequisiteTopicIds: ['t-saving'],
    prerequisiteExplanation: 'Complete Disciplined Saving & Goal Buckets before sizing an emergency reserve.',
    lessonSteps: [
      {
        id: 'ef1',
        stepType: 'introduction',
        label: '1. Introduction',
        heading: 'Why smart investors build a safety buffer before buying stocks',
        body: [
          'Imagine investing all your spare cash into equities, only to face a sudden ₹18,000 hospital bill or laptop motherboard failure during a week when markets are down 15%.',
          'Without an emergency fund, you are forced either to sell investments at a loss or borrow at 36% credit-card interest.',
        ],
      },
      {
        id: 'ef2',
        stepType: 'objective',
        label: '2. Learning Objective',
        heading: 'What you will master',
        body: ['In this lesson, you will learn to:'],
        keyPoints: [
          'Calculate a realistic 3-to-6 month essential expense buffer.',
          'Distinguish genuine emergencies from planned or discretionary purchases.',
          'Structure tiered access (instant bank cash + sweep FD / liquid fund).',
        ],
      },
      {
        id: 'ef3',
        stepType: 'concept',
        label: '3. Concept Explanation',
        heading: 'Sizing around essential expenses—not total lifestyle spend',
        body: [
          'An emergency fund covers 3 to 6 months of core survival outflows: housing, food, utilities, transport, and health essentials—not concert tickets or gadget upgrades.',
          'For a college student living partially supported by family, a starter buffer of ₹15,000–₹30,000 handles urgent transit, medical, or academic shocks. For an independent graduate, 3–6 months of core bills is the benchmark.',
        ],
        callout: {
          title: 'What counts as an emergency?',
          text: 'Sudden medical care, urgent travel home, essential device repair, or unexpected internship/job transition—NOT a festive flash sale.',
          tone: 'amber',
        },
      },
      {
        id: 'ef4',
        stepType: 'example',
        label: '4. Real-World Example',
        heading: 'Alex’s two-tier emergency setup',
        body: [
          'Alex’s essential monthly expenses are ₹12,000. A 4-month target equals ₹48,000.',
          'He keeps ₹12,000 in a dedicated secondary savings account (instant UPI/debit access) and ₹36,000 in an auto-sweep FD / liquid reserve redeemable within 24 hours—keeping it safe from accidental impulse spending.',
        ],
      },
      {
        id: 'ef5',
        stepType: 'practice',
        label: '5. Interactive Practice',
        heading: 'Calculate your personal Emergency Buffer target',
        body: ['Enter monthly essential expenses and coverage months to model your safety net and monthly build timeline.'],
        practice: {
          type: 'emergency_calc',
          prompt: 'Size your 3–6 month emergency reserve',
          helperNote: 'Notice how starting with a 1-month starter milestone makes a 4-month target feel achievable.',
        },
      },
      {
        id: 'ef6',
        stepType: 'check',
        label: '6. Knowledge Check',
        heading: 'Test your emergency fund judgment',
        body: ['Answer this check before completing the lesson.'],
        inlineCheck: {
          question:
            'Why is a dedicated separate savings account or liquid reserve better for an emergency fund than your primary daily UPI spending account?',
          options: [
            'It prevents accidental everyday spending while keeping cash safe and quickly accessible.',
            'Daily UPI accounts charge 20% tax.',
            'Emergency funds must be locked away for 15 years.',
            'Banks double any money labelled "emergency".',
          ],
          correctIndex: 0,
          explanation:
            'Mental and account separation reduces temptation while preserving immediate liquidity when a real crisis hits.',
        },
      },
      {
        id: 'ef7',
        stepType: 'summary',
        label: '7. Summary',
        heading: 'Lesson summary',
        body: ['Your emergency buffer gives you calm confidence when life surprises you.'],
        keyPoints: [
          'Target 3–6 months of core essential expenses (start with 1 month first).',
          'Prioritise safety and liquidity over high returns for emergency capital.',
          'Replenish the buffer promptly whenever you tap it for a real emergency.',
        ],
      },
    ],
    assessmentQuestions: [
      {
        id: 'q-ef-1',
        format: 'calculation',
        formatLabel: 'Calculation',
        conceptTag: 'Buffer Sizing',
        question:
          'Sneha’s monthly income is ₹32,000. Her essential Needs are ₹16,000, Wants are ₹9,000, and Savings are ₹7,000. How large is a 4-month essential emergency fund for her?',
        options: ['₹48,000', '₹64,000', '₹1,00,000', '₹1,28,000'],
        correctIndex: 1,
        explanation:
          'Emergency funds multiply core essential expenses: ₹16,000 × 4 months = ₹64,000.',
      },
      {
        id: 'q-ef-2',
        format: 'mcq',
        formatLabel: 'Multiple Choice',
        conceptTag: 'Asset Suitability',
        question: 'Which option is LEAST suitable for holding your emergency fund?',
        options: [
          'High-liquidity bank savings account',
          'Auto-sweep fixed deposit with no premature penalty',
          'Low-volatility overnight/liquid mutual fund',
          'Volatile small-cap equity stocks or crypto tokens',
        ],
        correctIndex: 3,
        explanation:
          'High-volatility assets can lose 30–50% right when an economic downturn or personal emergency forces you to withdraw.',
      },
      {
        id: 'q-ef-3',
        format: 'scenario',
        formatLabel: 'Scenario Analysis',
        conceptTag: 'Emergency Discipline',
        contextScenario:
          'A smartphone brand launches a 25% festive discount on a flagship phone, and Kabir considers using ₹25,000 from his emergency fund.',
        question: 'What is the sound financial assessment?',
        options: [
          'Use the emergency fund immediately because discounts save money.',
          'Do not tap the emergency fund; a non-essential upgrade is a planned Want, not an unexpected emergency.',
          'Close the emergency fund permanently.',
          'Take a payday loan instead to buy the phone.',
        ],
        correctIndex: 1,
        explanation:
          'Discounts on upgrades are discretionary wants. Draining your emergency buffer leaves you unprotected against genuine medical or urgent events.',
      },
      {
        id: 'q-ef-4',
        format: 'true_false',
        formatLabel: 'True / False',
        conceptTag: 'Foundation First',
        question:
          'True or False: Having an emergency fund helps long-term investors stay invested calmly during market downturns.',
        options: ['True', 'False'],
        correctIndex: 0,
        explanation:
          'True. Because urgent cash needs are covered by your liquid buffer, you are not forced to sell long-term investments at depressed prices.',
      },
    ],
  },
  {
    id: 't-banking',
    academyId: 'acad-banking',
    level: 1,
    order: 6,
    title: 'Everyday Banking & Deposit Accounts',
    shortTitle: 'Banking & Deposits',
    summary:
      'Understand how commercial banks work, savings vs. fixed vs. recurring deposits, DICGC deposit insurance, and fee structures.',
    whyItMatters:
      'Your bank account is the central hub connecting income, payments, emergency reserves, and investment transfers.',
    estimatedMinutes: 9,
    xpLesson: 45,
    xpAssessment: 65,
    xpMasteryBonus: 30,
    prerequisiteTopicIds: ['t-cashflow'],
    prerequisiteExplanation: 'Complete Income, Expenses & Net Cash Flow before exploring banking products.',
    lessonSteps: [
      {
        id: 'bk1',
        stepType: 'introduction',
        label: '1. Introduction',
        heading: 'How banks safeguard deposits and facilitate economic activity',
        body: [
          'Banks accept deposits from savers, provide payment rails (UPI, NEFT, IMPS, RTGS), and lend capital to households and businesses—earning the spread between lending and deposit interest rates.',
        ],
      },
      {
        id: 'bk2',
        stepType: 'objective',
        label: '2. Learning Objective',
        heading: 'What you will understand',
        body: ['After this lesson you can:'],
        keyPoints: [
          'Compare Savings Accounts, Fixed Deposits (FD), and Recurring Deposits (RD).',
          'Understand RBI-regulated DICGC deposit insurance (up to ₹5 lakh per depositor per bank).',
          'Watch out for minimum average balance (MAB) penalties and hidden account fees.',
        ],
      },
      {
        id: 'bk3',
        stepType: 'concept',
        label: '3. Concept Explanation',
        heading: 'Choosing the right deposit structure',
        body: [
          'Different bank accounts serve distinct roles depending on how often you move cash.',
        ],
        comparisonTable: {
          headers: ['Account Type', 'Liquidity', 'Typical Interest', 'Best Used For'],
          rows: [
            ['Savings Account', 'Instant (UPI/ATM)', '2.7% – 4.0% p.a.', 'Monthly cash flow & immediate buffer'],
            ['Recurring Deposit (RD)', 'Fixed monthly lock', '6.0% – 7.0% p.a.', 'Building a fixed 6–24 month savings goal'],
            ['Fixed Deposit (FD)', 'Lump-sum tenure', '6.5% – 7.25% p.a.', 'Parking lump-sum reserves safely'],
          ],
        },
      },
      {
        id: 'bk4',
        stepType: 'example',
        label: '4. Real-World Example',
        heading: 'Zero-balance student accounts vs. regular minimum-balance accounts',
        body: [
          'Riya opened a standard metro savings account requiring a ₹10,000 Monthly Average Balance (MAB). During exams her balance dipped to ₹2,500, triggering ₹450 + GST non-maintenance charges.',
          'Switching to a verified zero-balance student/basic savings account or keeping her buffer above MAB prevents avoidable fee leakage.',
        ],
      },
      {
        id: 'bk5',
        stepType: 'practice',
        label: '5. Interactive Practice',
        heading: 'Compare Savings vs. FD interest across tenures',
        body: ['Explore how moving idle cash above your monthly spending buffer into an FD/RD improves yield.'],
        practice: {
          type: 'interest_compare',
          prompt: 'Compare idle savings yield vs. fixed deposit yield',
          helperNote: 'Remember that FD interest is taxable at your income-tax slab once your total income crosses exemption thresholds.',
        },
      },
      {
        id: 'bk6',
        stepType: 'check',
        label: '6. Knowledge Check',
        heading: 'Verify deposit protection knowledge',
        body: ['Select the accurate answer.'],
        inlineCheck: {
          question:
            'Under RBI’s DICGC framework in India, up to what combined principal + interest amount is insured per depositor per scheduled bank?',
          options: ['₹50,000', '₹1,00,000', '₹5,00,000', 'Unlimited regardless of bank'],
          correctIndex: 2,
          explanation:
            'DICGC insures bank deposits (savings, FD, RD, current combined) up to ₹5,00,000 per depositor in each scheduled bank.',
        },
      },
      {
        id: 'bk7',
        stepType: 'summary',
        label: '7. Summary',
        heading: 'Banking key points',
        body: ['Smart banking avoids fees while keeping cash accessible and protected.'],
        keyPoints: [
          'Use a low/zero-fee savings account for daily UPI/NEFT flows.',
          'Use RDs or FDs for predictable near-term savings goals.',
          'Verify RBI regulation rather than chasing unregulated "high-yield" schemes.',
        ],
      },
    ],
    assessmentQuestions: [
      {
        id: 'q-bk-1',
        format: 'mcq',
        formatLabel: 'Multiple Choice',
        conceptTag: 'Deposit Types',
        question:
          'Which banking product allows you to deposit a fixed amount every month for 12 months at a locked-in interest rate?',
        options: ['Current Account', 'Recurring Deposit (RD)', 'Credit Line', 'Dematerialised (Demat) Account'],
        correctIndex: 1,
        explanation:
          'A Recurring Deposit (RD) lets savers contribute fixed monthly installments at an agreed deposit rate.',
      },
      {
        id: 'q-bk-2',
        format: 'mcq',
        formatLabel: 'Multiple Choice',
        conceptTag: 'Payment Systems',
        question: 'Which statement about UPI (Unified Payments Interface) is accurate?',
        options: [
          'UPI creates free money detached from your bank balance.',
          'UPI transfers funds directly and instantaneously from your linked bank account, reducing cash friction—which makes intentional tracking important.',
          'UPI transactions can only occur during 10 AM – 2 PM on weekdays.',
          'Sharing your UPI PIN is required to receive money.',
        ],
        correctIndex: 1,
        explanation:
          'UPI settles directly from your bank 24x7, and you NEVER enter your UPI PIN to receive money.',
      },
      {
        id: 'q-bk-3',
        format: 'true_false',
        formatLabel: 'True / False',
        conceptTag: 'MAB Fees',
        question:
          'True or False: Falling below a bank’s required Monthly Average Balance (MAB) on a regular account can trigger penalty charges that erode your interest.',
        options: ['True', 'False'],
        correctIndex: 0,
        explanation:
          'True. Always check MAB terms or opt for a student/zero-balance account if your monthly balance fluctuates near zero.',
      },
      {
        id: 'q-bk-4',
        format: 'scenario',
        formatLabel: 'Scenario Analysis',
        conceptTag: 'Regulated Safety',
        contextScenario:
          'An unregistered Telegram channel promises "Guaranteed 4% monthly interest (48% yearly) fixed deposit" if you transfer funds to a personal account.',
        question: 'How should you evaluate this offer?',
        options: [
          'Transfer half your savings to test it.',
          'Recognise it as a classic unregulated fraud red flag—regulated banks offer ~6–7.5% per YEAR, never guaranteed 48% per year.',
          'Assume DICGC insures Telegram groups.',
          'Borrow from friends to invest more.',
        ],
        correctIndex: 1,
        explanation:
          'Unrealistic "guaranteed" high returns outside regulated institutions are a hallmark of Ponzi/deposit scams.',
      },
    ],
  },
  {
    id: 't-interest',
    academyId: 'acad-banking',
    level: 2,
    order: 7,
    title: 'Interest, Compounding & Borrowing Costs',
    shortTitle: 'Interest & Borrowing',
    summary:
      'See how compounding works for you when saving and investing—and rapidly against you on revolving credit card debt and high-APR loans.',
    whyItMatters:
      'Understanding compounding and Annual Percentage Rate (APR) protects you from debt traps before you ever borrow or invest.',
    estimatedMinutes: 11,
    xpLesson: 50,
    xpAssessment: 75,
    xpMasteryBonus: 35,
    prerequisiteTopicIds: ['t-banking'],
    prerequisiteExplanation: 'Complete Everyday Banking & Deposit Accounts before studying interest and debt mechanics.',
    lessonSteps: [
      {
        id: 'in1',
        stepType: 'introduction',
        label: '1. Introduction',
        heading: 'The two-sided engine of finance: compounding',
        body: [
          'Simple interest is calculated only on your initial principal. Compound interest earns interest on both your original principal and previously accumulated interest.',
          'When you invest patiently, compounding accelerates wealth capability. When you carry unpaid high-interest debt, the exact same math accelerates what you owe.',
        ],
      },
      {
        id: 'in2',
        stepType: 'objective',
        label: '2. Learning Objective',
        heading: 'What you will be able to calculate & evaluate',
        body: ['By completing this lesson, you will:'],
        keyPoints: [
          'Compare simple vs. compound growth across multi-year periods.',
          'Understand APR, credit card "Minimum Amount Due" traps, and BNPL risks.',
          'Distinguish productive borrowing (e.g., affordable education loan) from high-cost consumption debt.',
        ],
      },
      {
        id: 'in3',
        stepType: 'concept',
        label: '3. Concept Explanation',
        heading: 'Why paying only "Minimum Due" on credit cards is costly',
        body: [
          'Credit cards offer an interest-free grace period (typically 20–50 days) ONLY if you pay 100% of the Total Amount Due on time.',
          'If you pay only the 5% "Minimum Amount Due," two things happen: (1) interest of 36%–42% per year (3%–3.5% per month) starts accruing on the unpaid balance, and (2) new purchases lose their interest-free period immediately.',
        ],
        comparisonTable: {
          headers: ['Credit / Loan Type', 'Typical Annual Cost (APR)', 'Risk Profile'],
          rows: [
            ['Education Loan (Subsidised/Bank)', '8.5% – 11.5% p.a.', 'Structured tenure; potentially tax-deductible interest (Sec 80E)'],
            ['Personal / Instant App Loan', '14% – 28% p.a. + fees', 'High EMI burden on early salaries'],
            ['Revolving Credit Card Balance', '36% – 42% p.a.', 'Compounds monthly; severe wealth drag'],
          ],
        },
      },
      {
        id: 'in4',
        stepType: 'example',
        label: '4. Real-World Example',
        heading: 'Rule of 72: quick mental math for doubling time',
        body: [
          'Divide 72 by an annual interest/return rate to estimate how many years it takes for an amount to double.',
          'At 12% illustrative annual return, capital doubles in ~6 years (72 ÷ 12). Conversely, unpaid debt compounding at 36% APR doubles in just ~2 years (72 ÷ 36)!',
        ],
        callout: {
          title: 'Rule of 72 Shortcut',
          text: 'Years to Double ≈ 72 ÷ Annual Rate (%). Use it to sanity-check both investment claims and borrowing costs.',
          tone: 'teal',
        },
      },
      {
        id: 'in5',
        stepType: 'practice',
        label: '5. Interactive Practice',
        heading: 'Explore Compounding over Time',
        body: ['Adjust annual rate and duration below to witness how exponential compounding diverges from linear growth.'],
        practice: {
          type: 'interest_compare',
          prompt: 'Test compounding horizon and rate sensitivity',
          helperNote: 'Notice how the curve steepens significantly in later years—time in the market does the heavy lifting.',
        },
      },
      {
        id: 'in6',
        stepType: 'check',
        label: '6. Knowledge Check',
        heading: 'Check your credit & interest understanding',
        body: ['Select the right answer below.'],
        inlineCheck: {
          question:
            'You have a ₹20,000 credit card bill due tomorrow and ₹20,000 available above your buffer. What avoids all interest charges?',
          options: [
            'Paying the ₹1,000 Minimum Amount Due',
            'Paying the full ₹20,000 Total Amount Due on or before the due date',
            'Uninstalling the banking app for a month',
            'Withdrawing cash from an ATM using the credit card',
          ],
          correctIndex: 1,
          explanation:
            'Paying 100% of the Total Amount Due before the due date incurs ₹0 interest and builds a positive repayment record.',
        },
      },
      {
        id: 'in7',
        stepType: 'summary',
        label: '7. Summary',
        heading: 'Takeaways before moving to Investing',
        body: ['Understanding interest unlocks responsible credit use and long-term investing.'],
        keyPoints: [
          'Compounding rewards long time horizons and punishes high-interest revolving debt.',
          'Never carry credit card balances at 36%+ APR while chasing 12% market returns.',
          'Evaluate total loan cost (APR + processing fees), not just whether the monthly EMI looks small.',
        ],
      },
    ],
    assessmentQuestions: [
      {
        id: 'q-in-1',
        format: 'calculation',
        formatLabel: 'Calculation',
        conceptTag: 'Simple vs Compound',
        question:
          '₹10,000 is placed at 10% annual compound interest for 2 years. What is the balance at the end of Year 2?',
        options: ['₹11,000', '₹12,000', '₹12,100', '₹12,500'],
        correctIndex: 2,
        explanation:
          'Year 1: ₹10,000 × 1.10 = ₹11,000. Year 2: ₹11,000 × 1.10 = ₹12,100 (₹100 extra earned on Year 1’s interest).',
      },
      {
        id: 'q-in-2',
        format: 'mcq',
        formatLabel: 'Multiple Choice',
        conceptTag: 'Credit Card Mechanics',
        question: 'What happens when a cardholder pays only the "Minimum Amount Due" each month?',
        options: [
          'The remaining balance is forgiven by the bank.',
          'No late-payment penalty is charged, so the bank charges 0% interest.',
          'Late fee is avoided, but heavy monthly interest (often ~3%–3.5%/month) applies to the unpaid balance and new spending loses its grace period.',
          'Their credit limit triples automatically.',
        ],
        correctIndex: 2,
        explanation:
          'Minimum due only avoids default/late fees—it triggers steep revolving interest on everything unpaid.',
      },
      {
        id: 'q-in-3',
        format: 'calculation',
        formatLabel: 'Rule of 72',
        conceptTag: 'Compounding Speed',
        question:
          'Using the Rule of 72, approximately how long does an investment earning 9% per year take to double in nominal value?',
        options: ['4 years', '8 years', '12 years', '18 years'],
        correctIndex: 1,
        explanation: '72 ÷ 9 = 8 years.',
      },
      {
        id: 'q-in-4',
        format: 'scenario',
        formatLabel: 'Scenario Analysis',
        conceptTag: 'Debt vs Investing Priority',
        contextScenario:
          'Dev has ₹15,000 of spare cash and carries ₹15,000 of unpaid credit card debt charging 38% annual interest. He wonders whether to buy stocks hoping for 14% return instead of clearing the card.',
        question: 'Which choice makes mathematical and risk sense?',
        options: [
          'Buy stocks because market gains might beat 38%.',
          'Pay off the 38% credit card debt immediately—avoiding a guaranteed 38% cost beats chasing an uncertain 14% return.',
          'Spend ₹15,000 on electronics.',
          'Pay ₹500 toward the card and keep ₹14,500 idle in cash.',
        ],
        correctIndex: 1,
        explanation:
          'Eliminating a certain 38% annual interest cost delivers an immediate, risk-free financial improvement that markets cannot reliably match.',
      },
    ],
  },
];
