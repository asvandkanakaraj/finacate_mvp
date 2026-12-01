import type { Topic } from '../types/finacate';

export const CURRICULUM_TOPICS_PART_2: Topic[] = [
  {
    id: 't-inv-basics',
    academyId: 'acad-investing',
    level: 1,
    order: 8,
    title: 'Investing Fundamentals: Risk, Return & Horizon',
    shortTitle: 'Investing Fundamentals',
    summary:
      'Understand why investing exists, the inseparable relationship between potential return and risk, and how asset classes behave.',
    whyItMatters:
      'Understanding risk before chasing returns protects beginners from hype, panic selling, and unsuitable financial products.',
    estimatedMinutes: 10,
    xpLesson: 55,
    xpAssessment: 75,
    xpMasteryBonus: 40,
    prerequisiteTopicIds: ['t-saving', 't-banking'],
    prerequisiteExplanation:
      'Complete Saving & Goal Buckets and Everyday Banking before starting Investing Fundamentals.',
    lessonSteps: [
      {
        id: 'ib1',
        stepType: 'introduction',
        label: '1. Introduction',
        heading: 'Investing is putting surplus capital to work productively',
        body: [
          'Once daily cash flow is positive and an emergency reserve is underway, investing helps long-term savings grow faster than inflation by funding businesses, infrastructure, or government/corporate debt.',
          'Unlike a bank deposit with a stated rate, market-linked investments fluctuate in value—meaning returns are earned as compensation for bearing uncertainty over time.',
        ],
      },
      {
        id: 'ib2',
        stepType: 'objective',
        label: '2. Learning Objective',
        heading: 'Core capabilities from this topic',
        body: ['After this lesson you will be able to:'],
        keyPoints: [
          'Explain the risk-return spectrum across Cash, Debt, Hybrid, and Equity.',
          'Distinguish volatility (short-term price swings) from permanent loss of capital.',
          'Recognise why "high return with zero risk" does not exist in legitimate markets.',
        ],
      },
      {
        id: 'ib3',
        stepType: 'concept',
        label: '3. Concept Explanation',
        heading: 'Major asset classes at a glance',
        body: [
          'Every legitimate financial instrument sits somewhere along a trade-off between stability and long-term growth potential.',
        ],
        comparisonTable: {
          headers: ['Asset Class', 'How It Generates Return', 'Short-Term Volatility', 'Typical Horizon'],
          rows: [
            ['Cash / Liquid', 'Short-term treasury & overnight interest', 'Very Low', '0 – 12 months'],
            ['Debt / Fixed Income', 'Interest coupons from govt & corporate bonds', 'Low to Moderate', '1 – 3+ years'],
            ['Hybrid', 'Blend of equities and fixed-income bonds', 'Moderate', '3 – 5+ years'],
            ['Equities (Stocks)', 'Business earnings growth & dividends', 'High in short run', '5 – 10+ years'],
          ],
        },
      },
      {
        id: 'ib4',
        stepType: 'example',
        label: '4. Real-World Example',
        heading: 'Staying calm through a 12% market pullback',
        body: [
          'In Year 1 of investing for a 7-year goal, Aditi’s index fund drops from ₹50,000 to ₹44,000 during global economic uncertainty.',
          'Because her emergency fund is separate and she does not need this money for 6 more years, the dip is an unrealised temporary fluctuation—not a realised loss unless she panic-sells.',
        ],
      },
      {
        id: 'ib5',
        stepType: 'practice',
        label: '5. Interactive Practice',
        heading: 'Explore Asset Class Suitability by Horizon',
        body: ['Select different time horizons to inspect how risk tolerance changes.'],
        practice: {
          type: 'risk_return_matcher',
          prompt: 'Evaluate asset allocation trade-offs across timelines',
          helperNote: 'Longer time horizons give quality diversified investments time to recover from market cycles.',
        },
      },
      {
        id: 'ib6',
        stepType: 'check',
        label: '6. Knowledge Check',
        heading: 'Concept check',
        body: ['Answer before moving to summary.'],
        inlineCheck: {
          question: 'Why can equities offer higher long-term return potential than a bank savings account?',
          options: [
            'Because regulators guarantee that stock prices rise every month.',
            'Because equity investors accept business and market uncertainty (volatility) in exchange for sharing in corporate growth.',
            'Because equities have zero transaction costs.',
            'Because banks are illegal for long-term savers.',
          ],
          correctIndex: 1,
          explanation:
            'Higher expected long-term return is compensation for accepting real business and price uncertainty.',
        },
      },
      {
        id: 'ib7',
        stepType: 'summary',
        label: '7. Summary',
        heading: 'Key takeaways',
        body: ['Completing this assessment unlocks Stocks and Mutual Funds on your roadmap.'],
        keyPoints: [
          'Risk and potential return move together; always ask "what can go wrong?" before investing.',
          'Only invest money you will not need for short-term bills or emergencies.',
          'Unrealised paper dips become permanent losses if you panic-sell without reason.',
        ],
      },
    ],
    assessmentQuestions: [
      {
        id: 'q-ib-1',
        format: 'mcq',
        formatLabel: 'Multiple Choice',
        conceptTag: 'Risk-Return Trade-off',
        question: 'Which statement accurately reflects the risk-return principle?',
        options: [
          'Higher potential returns generally involve accepting higher uncertainty or volatility.',
          'High-risk investments always guarantee high returns.',
          'Low-risk investments always beat inflation by 10%.',
          'Risk disappears after holding a stock for 30 days.',
        ],
        correctIndex: 0,
        explanation:
          'Higher risk means a wider range of possible outcomes—including temporary or permanent losses—not a guaranteed higher payout.',
      },
      {
        id: 'q-ib-2',
        format: 'ordering',
        formatLabel: 'Risk Ordering',
        conceptTag: 'Asset Spectrum',
        question: 'Which sequence orders instruments from LOWEST typical price volatility to HIGHEST?',
        options: [
          'Mid-cap Stocks → Hybrid Fund → Short-Term Debt Fund → Bank Savings',
          'Bank Savings → Short-Term Debt Fund → Balanced Hybrid Fund → Equity Stocks',
          'Equity Stocks → Bank Savings → Debt Fund → Hybrid Fund',
          'All financial instruments have identical volatility.',
        ],
        correctIndex: 1,
        explanation:
          'Cash/Savings is most stable, followed by short-duration debt, balanced hybrid, and finally pure equities.',
      },
      {
        id: 'q-ib-3',
        format: 'true_false',
        formatLabel: 'True / False',
        conceptTag: 'Unrealised vs Realised',
        question:
          'True or False: If a mutual fund you hold falls 5% this month and you do not sell any units, you have an unrealised (paper) loss rather than a realised cash loss.',
        options: ['True', 'False'],
        correctIndex: 0,
        explanation:
          'True. Gains or losses remain unrealised until you actually sell or redeem the holding.',
      },
      {
        id: 'q-ib-4',
        format: 'scenario',
        formatLabel: 'Scenario Analysis',
        conceptTag: 'Prerequisites to Investing',
        contextScenario:
          'Arjun has ₹0 emergency savings, ₹12,000 overdue credit card debt at 39% APR, and wants to invest ₹10,000 into stocks based on a social media tip.',
        question: 'What is the most responsible financial next step?',
        options: [
          'Invest ₹10,000 in the stock tip immediately so he does not miss out.',
          'Clear high-interest debt and establish a basic emergency buffer before taking equity market risk.',
          'Borrow another ₹10,000 to buy twice as many shares.',
          'Put ₹10,000 into intraday margin trading.',
        ],
        correctIndex: 1,
        explanation:
          'Foundations come first: clearing 39% debt and building a safety net prevents forced selling and compounding interest drag.',
      },
    ],
  },
  {
    id: 't-stocks',
    academyId: 'acad-investing',
    level: 2,
    order: 9,
    title: 'How Equities & Stocks Work',
    shortTitle: 'Stocks & Equities',
    summary:
      'Learn what owning a share actually represents, how NSE/BSE indices like NIFTY 50 work, and why share price alone never tells you if a company is cheap.',
    whyItMatters:
      'Equities represent fractional ownership in real businesses—not lottery tickers flashing green and red.',
    estimatedMinutes: 11,
    xpLesson: 55,
    xpAssessment: 75,
    xpMasteryBonus: 40,
    prerequisiteTopicIds: ['t-inv-basics'],
    prerequisiteExplanation:
      'Complete Investing Fundamentals (Risk, Return & Horizon) before studying individual stocks.',
    relatedMarketLink: { label: 'Explore Illustrative Stocks', targetSection: 'stocks' },
    lessonSteps: [
      {
        id: 'st1',
        stepType: 'introduction',
        label: '1. Introduction',
        heading: 'A share is a slice of a real operating business',
        body: [
          'When you buy 1 share of an Indian listed company on the NSE or BSE, you become a fractional owner (shareholder) of its factories, software, brands, cash flows, and business risks.',
          'Over decades, a stock’s value follows the company’s ability to grow revenues and profits—even though daily prices swing with news and sentiment.',
        ],
      },
      {
        id: 'st2',
        stepType: 'objective',
        label: '2. Learning Objective',
        heading: 'What you will understand',
        body: ['In this lesson you will learn:'],
        keyPoints: [
          'How shareholders benefit through capital appreciation and dividends.',
          'What benchmark indices like NIFTY 50 and SENSEX measure.',
          'Why Market Capitalisation and P/E ratio matter more than share sticker price.',
        ],
      },
      {
        id: 'st3',
        stepType: 'concept',
        label: '3. Concept Explanation',
        heading: 'Why a ₹400 stock is not automatically "cheaper" than a ₹3,500 stock',
        body: [
          'Beginners often think a ₹450 share is cheaper than a ₹3,400 share. In reality, share price depends on how many total shares the company split its ownership into.',
          'Market Capitalisation = Share Price × Total Number of Shares. A ₹480 stock with 1,250 crore shares can be a much larger company than a ₹3,400 stock with 88 crore shares!',
        ],
        comparisonTable: {
          headers: ['Metric', 'What It Measures', 'Why Learners Check It'],
          rows: [
            ['Market Cap', 'Total market value of all company shares', 'Shows company size (Large, Mid, Small Cap)'],
            ['P/E Ratio', 'Share price relative to annual earnings per share', 'Shows how much investors pay per ₹1 of profit'],
            ['Dividend Yield', 'Annual cash dividend as % of share price', 'Shows cash distributed vs reinvested'],
          ],
        },
      },
      {
        id: 'st4',
        stepType: 'example',
        label: '4. Real-World Example',
        heading: 'Reading NIFTY 50 and SENSEX calmly',
        body: [
          'NIFTY 50 tracks 50 large, liquid Indian companies across 13+ sectors on the National Stock Exchange (NSE). SENSEX tracks 30 major companies on the BSE.',
          'When headlines say "NIFTY rose 0.6%," it means the weighted value of India’s largest listed corporations edged higher—not every single stock inside it.',
        ],
      },
      {
        id: 'st5',
        stepType: 'practice',
        label: '5. Interactive Practice',
        heading: 'Evaluate horizon & company risk',
        body: ['Compare single-stock concentration against broad market exposure below.'],
        practice: {
          type: 'risk_return_matcher',
          prompt: 'Inspect single-company risk vs. diversified market exposure',
          helperNote: 'Even strong companies face sector disruption, regulation, or earnings slowdowns.',
        },
      },
      {
        id: 'st6',
        stepType: 'check',
        label: '6. Knowledge Check',
        heading: 'Check stock valuation intuition',
        body: ['Answer the question below.'],
        inlineCheck: {
          question:
            'Company A trades at ₹200/share (100 crore shares) and Company B trades at ₹2,000/share (2 crore shares). Which company has the larger total Market Capitalisation?',
          options: [
            'Company B because ₹2,000 is 10x higher than ₹200.',
            'Company A (₹20,000 crore vs Company B’s ₹4,000 crore).',
            'Both are identical in size.',
            'Share count has no connection to company value.',
          ],
          correctIndex: 1,
          explanation:
            'Company A’s market cap is 200 × 100 cr = ₹20,000 cr, five times larger than Company B (2,000 × 2 cr = ₹4,000 cr).',
        },
      },
      {
        id: 'st7',
        stepType: 'summary',
        label: '7. Summary',
        heading: 'Equity essentials',
        body: ['You can now explore illustrative company profiles in the Markets section with real context.'],
        keyPoints: [
          'Stocks represent fractional business ownership with both upside potential and downside risk.',
          'NIFTY 50 and SENSEX act as barometers of large listed Indian companies.',
          'Never judge a stock solely by whether its per-share rupee price looks small.',
        ],
      },
    ],
    assessmentQuestions: [
      {
        id: 'q-st-1',
        format: 'mcq',
        formatLabel: 'Multiple Choice',
        conceptTag: 'Ownership',
        question: 'What does buying common equity shares of a listed company entitle you to?',
        options: [
          'A fixed monthly interest payment guaranteed by the government.',
          'Fractional ownership in the company, participating in potential price changes and any declared dividends.',
          'Free products from the company’s stores.',
          'Complete protection from price drops.',
        ],
        correctIndex: 1,
        explanation:
          'Equity shareholders are partial owners; returns come from long-term business value changes and optional dividends, without guarantees.',
      },
      {
        id: 'q-st-2',
        format: 'mcq',
        formatLabel: 'Multiple Choice',
        conceptTag: 'Market Indices',
        question: 'What does the NIFTY 50 index represent?',
        options: [
          'The 50 cheapest penny stocks under ₹10.',
          'A benchmark index of 50 large, well-established companies across major sectors listed on the NSE.',
          'A fixed-interest government savings bond.',
          'The repo interest rate set by RBI.',
        ],
        correctIndex: 1,
        explanation:
          'NIFTY 50 is the flagship NSE benchmark representing 50 major Indian companies across key economic sectors.',
      },
      {
        id: 'q-st-3',
        format: 'true_false',
        formatLabel: 'True / False',
        conceptTag: 'Share Price Fallacy',
        question:
          'True or False: A stock priced at ₹50 is always a better value bargain than a stock priced at ₹2,500.',
        options: ['True', 'False'],
        correctIndex: 1,
        explanation:
          'False. Per-share price alone says nothing about company size, profitability, debt, or valuation relative to earnings.',
      },
      {
        id: 'q-st-4',
        format: 'calculation',
        formatLabel: 'Calculation',
        conceptTag: 'Position Return',
        question:
          'In a virtual portfolio, you buy 10 shares at ₹1,500 each and later sell all 10 shares at ₹1,650 each (ignoring minor fees). What is your realised gain?',
        options: ['₹150', '₹1,500', '₹16,500', '₹3,000'],
        correctIndex: 1,
        explanation:
          'Gain per share = ₹1,650 − ₹1,500 = ₹150. Across 10 shares: 10 × ₹150 = ₹1,500.',
      },
    ],
  },
  {
    id: 't-mutual-funds',
    academyId: 'acad-investing',
    level: 2,
    order: 10,
    title: 'Mutual Funds: Pooled Diversification',
    shortTitle: 'Mutual Funds',
    summary:
      'Understand how mutual funds pool investor money across dozens of securities, what NAV and Expense Ratio mean, and how Equity, Debt, Hybrid, and Index funds differ.',
    whyItMatters:
      'Mutual funds allow a student with ₹500 or ₹1,000 to hold a diversified basket rather than betting everything on one company.',
    estimatedMinutes: 10,
    xpLesson: 55,
    xpAssessment: 75,
    xpMasteryBonus: 40,
    prerequisiteTopicIds: ['t-inv-basics'],
    prerequisiteExplanation:
      'Complete Investing Fundamentals before exploring Mutual Funds.',
    relatedMarketLink: { label: 'Explore Mutual Funds', targetSection: 'funds' },
    lessonSteps: [
      {
        id: 'mf1',
        stepType: 'introduction',
        label: '1. Introduction',
        heading: 'Instant diversification without needing lakhs of capital',
        body: [
          'Buying 1 share each of 50 major Indian companies individually would require well over ₹80,000. A mutual fund pools money from thousands of investors to buy a diversified portfolio, issuing you proportional units—even for ₹500.',
        ],
      },
      {
        id: 'mf2',
        stepType: 'objective',
        label: '2. Learning Objective',
        heading: 'What you will learn',
        body: ['After this topic you can:'],
        keyPoints: [
          'Compare Index, Active Equity, Debt, and Hybrid mutual fund categories.',
          'Compute units allotted using Net Asset Value (NAV).',
          'Evaluate how annual Expense Ratios compound over long holding periods.',
        ],
      },
      {
        id: 'mf3',
        stepType: 'concept',
        label: '3. Concept Explanation',
        heading: 'Categories, NAV, and Expense Ratio',
        body: [
          'Net Asset Value (NAV) is the market value of one unit of the fund calculated at the end of each trading day. Investing ₹5,000 into a fund with ₹100 NAV gives you 50 units.',
          'An Index Fund passively tracks a benchmark like NIFTY 50 at a low Expense Ratio (~0.15%–0.30%/yr), whereas actively managed funds employ research teams to select securities at a higher fee.',
        ],
        comparisonTable: {
          headers: ['Fund Category', 'Underlying Holdings', 'Risk Level', 'Typical Role'],
          rows: [
            ['Index Fund', 'Tracks market index (e.g., Nifty 50)', 'Moderately High', 'Low-cost core long-term growth'],
            ['Active Equity Fund', 'Researched basket of listed stocks', 'High / Very High', 'Long-term growth seeking alpha'],
            ['Debt Fund', 'Treasury bills, corporate bonds, gilts', 'Low to Moderate', '1–3 yr stability & income'],
            ['Hybrid Fund', 'Mix of equity + debt bonds', 'Moderate', 'Balanced medium-term growth'],
          ],
        },
      },
      {
        id: 'mf4',
        stepType: 'example',
        label: '4. Real-World Example',
        heading: 'Why a ₹25 NAV fund is NOT "cheaper" than a ₹250 NAV fund',
        body: [
          'Just like share price, a lower NAV simply means the fund is newer or split into smaller slices. If two identical Nifty 50 portfolios rise 10% this year, ₹10,000 invested in either fund grows to ₹11,000—regardless of whether you held 400 units at ₹25 or 40 units at ₹250!',
        ],
      },
      {
        id: 'mf5',
        stepType: 'practice',
        label: '5. Interactive Practice',
        heading: 'Match Fund Category to Investor Goal',
        body: ['Compare how Equity, Hybrid, and Debt categories suit different timelines.'],
        practice: {
          type: 'risk_return_matcher',
          prompt: 'Test mutual fund category selection',
          helperNote: 'Always read a fund’s riskometer and underlying mandate—not just last year’s return.',
        },
      },
      {
        id: 'mf6',
        stepType: 'check',
        label: '6. Knowledge Check',
        heading: 'Quick NAV calculation check',
        body: ['Test your unit math.'],
        inlineCheck: {
          question:
            'If you make a virtual investment of ₹3,000 in a mutual fund whose illustrative NAV is ₹150, how many units are allotted?',
          options: ['15 units', '20 units', '45 units', '150 units'],
          correctIndex: 1,
          explanation: 'Units allotted = Investment Amount ÷ NAV = ₹3,000 ÷ ₹150 = 20 units.',
        },
      },
      {
        id: 'mf7',
        stepType: 'summary',
        label: '7. Summary',
        heading: 'Mutual fund takeaways',
        body: ['Completing this topic unlocks Systematic Investment Plans (SIPs).'],
        keyPoints: [
          'Mutual funds offer accessible diversification across dozens of stocks or bonds.',
          'Index funds mirror a benchmark at low annual expense ratios.',
          'Evaluate category suitability, risk level, and expense ratio—never chase low NAV numbers.',
        ],
      },
    ],
    assessmentQuestions: [
      {
        id: 'q-mf-1',
        format: 'mcq',
        formatLabel: 'Multiple Choice',
        conceptTag: 'Index Funds',
        question: 'How does a passive Nifty 50 Index Fund operate?',
        options: [
          'The manager trades intraday rumours every hour.',
          'It replicates the constituents and weights of the Nifty 50 index at a low expense ratio.',
          'It invests only in gold coins.',
          'It guarantees a fixed 15% return regardless of the stock market.',
        ],
        correctIndex: 1,
        explanation:
          'An index fund mirrors its target benchmark portfolio rather than trying to guess short-term winners, keeping costs low.',
      },
      {
        id: 'q-mf-2',
        format: 'calculation',
        formatLabel: 'Calculation',
        conceptTag: 'NAV Mechanics',
        question:
          'You hold 80 units of a Hybrid Fund currently priced at an illustrative NAV of ₹55.00. What is the current value of your holding?',
        options: ['₹4,000', '₹4,400', '₹4,800', '₹5,500'],
        correctIndex: 1,
        explanation: 'Current Value = Units × Current NAV = 80 × ₹55 = ₹4,400.',
      },
      {
        id: 'q-mf-3',
        format: 'true_false',
        formatLabel: 'True / False',
        conceptTag: 'Debt Funds',
        question:
          'True or False: Debt mutual funds invest primarily in fixed-income instruments like government securities, treasury bills, and corporate bonds rather than company shares.',
        options: ['True', 'False'],
        correctIndex: 0,
        explanation:
          'True. Debt funds lend to governments, banks, and corporations via bonds/money-market instruments, generally resulting in lower volatility than equity funds.',
      },
      {
        id: 'q-mf-4',
        format: 'mcq',
        formatLabel: 'Multiple Choice',
        conceptTag: 'Expense Ratio',
        question: 'Why does a mutual fund’s Expense Ratio matter over a 10–15 year horizon?',
        options: [
          'It is a one-time ₹10 account opening stamp.',
          'It is an annual percentage fee deducted from fund assets, so high fees compound into a meaningful drag on net returns.',
          'Higher expense ratios legally guarantee higher returns.',
          'Expense ratios are refunded in cash every December.',
        ],
        correctIndex: 1,
        explanation:
          'Even a 1% annual fee gap compounds substantially over a decade—making cost awareness an easy edge for long-term investors.',
      },
    ],
  },
  {
    id: 't-sips',
    academyId: 'acad-investing',
    level: 3,
    order: 11,
    title: 'Systematic Investment Plans (SIPs)',
    shortTitle: 'SIPs & Averaging',
    summary:
      'Discover how investing a fixed amount regularly builds discipline, harnesses rupee-cost averaging across market cycles, and removes market-timing stress.',
    whyItMatters:
      'SIPs align naturally with monthly stipends or salaries—turning investing into a calm, automated habit.',
    estimatedMinutes: 10,
    xpLesson: 60,
    xpAssessment: 80,
    xpMasteryBonus: 40,
    prerequisiteTopicIds: ['t-mutual-funds', 't-interest'],
    prerequisiteExplanation:
      'Complete Mutual Funds and Interest & Compounding before starting SIPs.',
    relatedMarketLink: { label: 'Open SIP Calculator & Planner', targetSection: 'sip' },
    lessonSteps: [
      {
        id: 'sp1',
        stepType: 'introduction',
        label: '1. Introduction',
        heading: 'A SIP is a method of investing—not a separate financial product',
        body: [
          'Many newcomers say "I want to buy a SIP." Precisely speaking, a Systematic Investment Plan (SIP) is an automated schedule for investing a fixed rupee amount at regular intervals (usually monthly) into a chosen mutual fund.',
        ],
      },
      {
        id: 'sp2',
        stepType: 'objective',
        label: '2. Learning Objective',
        heading: 'Capabilities covered',
        body: ['After completing this lesson you will be able to:'],
        keyPoints: [
          'Explain rupee-cost averaging across rising and falling NAV months.',
          'Use monthly compounding assumptions responsibly without treating projections as guarantees.',
          'Recognise why stopping SIPs during market dips undermines rupee-cost averaging.',
        ],
      },
      {
        id: 'sp3',
        stepType: 'concept',
        label: '3. Concept Explanation',
        heading: 'How Rupee-Cost Averaging works automatically',
        body: [
          'Because your monthly rupee contribution stays constant, your ₹2,000 automatically buys fewer units when market NAVs are high and MORE units when market NAVs temporarily dip.',
        ],
        comparisonTable: {
          headers: ['Month', 'SIP Contribution', 'Illustrative Fund NAV', 'Units Purchased'],
          rows: [
            ['Month 1 (Normal)', '₹2,000', '₹100', '20.00 units'],
            ['Month 2 (Market Dip)', '₹2,000', '₹80', '25.00 units (more units!)'],
            ['Month 3 (Recovery)', '₹2,000', '₹100', '20.00 units'],
            ['Total after 3 Months', '₹6,000 invested', 'Current NAV ₹100', '65.00 units = ₹6,500 value'],
          ],
        },
      },
      {
        id: 'sp4',
        stepType: 'example',
        label: '4. Real-World Example',
        heading: 'Time in the market beats timing the market',
        body: [
          'Waiting on the sidelines for the "perfect market crash" often causes learners to miss years of compounding. A modest ₹2,000/month SIP started early builds consistency without guessing tomorrow’s headlines.',
        ],
        callout: {
          title: 'Important Reality Check',
          text: 'SIP calculators use constant assumed annual rates for illustration. Real market returns vary year by year and are never guaranteed.',
          tone: 'amber',
        },
      },
      {
        id: 'sp5',
        stepType: 'practice',
        label: '5. Interactive Practice',
        heading: 'Mini SIP Compounding Sandbox',
        body: ['Adjust monthly SIP amount and duration to observe principal vs. compounded growth.'],
        practice: {
          type: 'sip_mini',
          prompt: 'Preview monthly SIP compounding at an illustrative 12% p.a.',
          helperNote: 'You can also build and simulate full Virtual SIP plans in the Markets → SIP section.',
        },
      },
      {
        id: 'sp6',
        stepType: 'check',
        label: '6. Knowledge Check',
        heading: 'Verify rupee-cost averaging',
        body: ['Select the accurate answer.'],
        inlineCheck: {
          question:
            'Your ₹2,500 monthly equity index SIP runs during a month when the market falls 10%. What happens to that month’s installment?',
          options: [
            'The installment buys MORE fund units because the NAV is lower.',
            'The SIP automatically cancels forever.',
            'The installment buys zero units.',
            'Your bank charges a market-drop fine.',
          ],
          correctIndex: 0,
          explanation:
            'Lower NAV means the same ₹2,500 divides into more units—lowering your average purchase cost per unit.',
        },
      },
      {
        id: 'sp7',
        stepType: 'summary',
        label: '7. Summary',
        heading: 'SIP essentials',
        body: ['You are ready to test the full SIP Calculator and create a Virtual SIP!'],
        keyPoints: [
          'SIP is a disciplined recurring way to invest in a mutual fund, not an asset class by itself.',
          'Rupee-cost averaging buys more units during dips—so staying consistent matters.',
          'Match the underlying fund category (Debt vs Equity) to your goal horizon.',
        ],
      },
    ],
    assessmentQuestions: [
      {
        id: 'q-sp-1',
        format: 'mcq',
        formatLabel: 'Multiple Choice',
        conceptTag: 'SIP Definition',
        question: 'Which statement best defines a Systematic Investment Plan (SIP)?',
        options: [
          'A government-guaranteed savings bond paying 14% fixed interest.',
          'A disciplined schedule for investing a fixed amount periodically into a chosen mutual fund.',
          'An intraday stock trading strategy.',
          'A type of student credit card.',
        ],
        correctIndex: 1,
        explanation:
          'A SIP is an automated periodic investment mode into a mutual fund; its risk and return depend on the chosen fund.',
      },
      {
        id: 'q-sp-2',
        format: 'calculation',
        formatLabel: 'Calculation',
        conceptTag: 'Rupee-Cost Averaging',
        question:
          'You invest ₹1,000 in Month 1 at ₹50 NAV and ₹1,000 in Month 2 at ₹40 NAV. How many total units have you accumulated?',
        options: ['40 units', '44.4 units', '45 units', '50 units'],
        correctIndex: 2,
        explanation:
          'Month 1: 1,000 ÷ 50 = 20 units. Month 2: 1,000 ÷ 40 = 25 units. Total = 20 + 25 = 45 units.',
      },
      {
        id: 'q-sp-3',
        format: 'true_false',
        formatLabel: 'True / False',
        conceptTag: 'SIP Risk',
        question:
          'True or False: Investing via a SIP completely eliminates market risk even over a short 6-month period in an equity fund.',
        options: ['True', 'False'],
        correctIndex: 1,
        explanation:
          'False. SIPs average purchase prices over time, but an equity fund can still experience negative returns over short horizons.',
      },
      {
        id: 'q-sp-4',
        format: 'scenario',
        formatLabel: 'Scenario Analysis',
        conceptTag: 'Long-Term Discipline',
        contextScenario:
          'Divya started a 7-year Index Fund SIP for long-term wealth building. Eight months in, headlines announce an 8% market correction, and she feels tempted to pause her SIP until markets hit all-time highs again.',
        question: 'Why could pausing during dips work against her long-term SIP logic?',
        options: [
          'Because lower-NAV months are precisely when fixed SIP installments accumulate more units at lower cost.',
          'Because pausing a SIP carries a ₹25,000 criminal fine.',
          'Because mutual funds delete existing units if you pause.',
          'It never matters at what price units are bought.',
        ],
        correctIndex: 0,
        explanation:
          'Continuing planned SIPs through routine market pullbacks allows rupee-cost averaging to work in your favour.',
      },
    ],
  },
  {
    id: 't-risk-div',
    academyId: 'acad-investing',
    level: 3,
    order: 12,
    title: 'Risk Management & Diversification',
    shortTitle: 'Risk & Diversification',
    summary:
      'Learn how combining uncorrelated assets (equities, debt, cash) and spreading exposure across sectors prevents one bad outcome from derailing your portfolio.',
    whyItMatters:
      'Managing downside risk is the prerequisite to surviving markets—and required before exploring Trading.',
    estimatedMinutes: 10,
    xpLesson: 60,
    xpAssessment: 80,
    xpMasteryBonus: 45,
    prerequisiteTopicIds: ['t-stocks', 't-mutual-funds'],
    prerequisiteExplanation:
      'Complete both Stocks & Equities and Mutual Funds before studying portfolio-level Risk & Diversification.',
    lessonSteps: [
      {
        id: 'rd1',
        stepType: 'introduction',
        label: '1. Introduction',
        heading: 'Why putting 90% of your capital in one favourite company is fragile',
        body: [
          'Even respected companies can suffer unexpected regulatory shifts, product failures, or industry slumps. Diversification ensures no single company or sector determines your financial future.',
        ],
      },
      {
        id: 'rd2',
        stepType: 'objective',
        label: '2. Learning Objective',
        heading: 'What you will learn',
        body: ['After completing this topic you can:'],
        keyPoints: [
          'Distinguish company-specific risk (diversifiable) from broad market risk.',
          'Build balanced asset allocation across Equity, Debt, and Liquid Cash.',
          'Understand rebalancing when one asset class grows disproportionately.',
        ],
      },
      {
        id: 'rd3',
        stepType: 'concept',
        label: '3. Concept Explanation',
        heading: 'True diversification vs. "false diversification"',
        body: [
          'Buying 5 different IT software stocks is NOT genuine diversification—if global tech spending slows, all 5 may drop together.',
          'Genuine diversification spreads exposure across different sectors (Banking, IT, Healthcare, Consumer) AND across different asset classes (Equities for growth, Debt/Cash for stability).',
        ],
        diagramNodes: [
          { title: 'Within Asset Class', subtitle: 'Spread across multiple sectors & companies' },
          { title: 'Across Asset Classes', subtitle: 'Combine Equity growth with Debt stability' },
          { title: 'Across Time', subtitle: 'Stagger entries via periodic SIPs' },
        ],
      },
      {
        id: 'rd4',
        stepType: 'example',
        label: '4. Real-World Example',
        heading: 'Comparing two ₹1,00,000 portfolios in a 20% equity downturn',
        body: [
          'Portfolio A holds 100% high-beta stocks → drops to ₹80,000 (-20%).',
          'Portfolio B holds 60% diversified equities and 40% short-duration debt (+6% steady yield) → drops to roughly ₹90,400 (-9.6%), giving the investor psychological calm and dry powder to rebalance.',
        ],
      },
      {
        id: 'rd5',
        stepType: 'practice',
        label: '5. Interactive Practice',
        heading: 'Test Asset Allocation Trade-offs',
        body: ['Inspect how blending equity and fixed-income shapes volatility.'],
        practice: {
          type: 'risk_return_matcher',
          prompt: 'Compare concentrated vs. diversified allocations',
          helperNote: 'Try simulating a Market Pullback inside the Finacate Simulation tab to see this live on your virtual holdings!',
        },
      },
      {
        id: 'rd6',
        stepType: 'check',
        label: '6. Knowledge Check',
        heading: 'Diversification check',
        body: ['Answer the scenario below.'],
        inlineCheck: {
          question: 'Which portfolio demonstrates stronger diversification?',
          options: [
            '4 different mid-cap IT companies',
            'A broad Nifty 50 Index Fund paired with a Short-Duration Debt Fund and an Emergency Cash reserve',
            '100% invested in a single trending IPO stock',
            '3 speculative penny stocks',
          ],
          correctIndex: 1,
          explanation:
            'Combining a multi-sector equity index with fixed-income debt and liquid cash diversifies across both sectors and asset classes.',
        },
      },
      {
        id: 'rd7',
        stepType: 'summary',
        label: '7. Summary',
        heading: 'Risk management takeaways',
        body: ['Completing this assessment unlocks Trading Fundamentals.'],
        keyPoints: [
          'Diversification reduces single-company and single-sector shock risk.',
          'Asset allocation (Equity vs Debt vs Cash) drives most of a portfolio’s risk behaviour.',
          'Avoid concentration even when a single stock feels "certain."',
        ],
      },
    ],
    assessmentQuestions: [
      {
        id: 'q-rd-1',
        format: 'mcq',
        formatLabel: 'Multiple Choice',
        conceptTag: 'Diversifiable Risk',
        question: 'Which type of risk is directly reduced by holding a diversified basket across sectors?',
        options: [
          'Company-specific / single-sector concentration risk',
          'Personal income tax rate',
          'ATM withdrawal limits',
          'Inflation existing in the economy',
        ],
        correctIndex: 0,
        explanation:
          'Spreading capital across businesses and industries prevents a setback at one company from wiping out your portfolio.',
      },
      {
        id: 'q-rd-2',
        format: 'scenario',
        formatLabel: 'Scenario Analysis',
        conceptTag: 'False Diversification',
        contextScenario:
          'Rohan says his portfolio is well diversified because he owns Infosys, TCS, Wipro, and HCL Tech—and nothing else.',
        question: 'What is the flaw in Rohan’s reasoning?',
        options: [
          'Four stocks are legally too many.',
          'All four companies belong to the exact same IT services sector and face correlated industry risks.',
          'Large-cap IT companies do not trade on Indian exchanges.',
          'Diversification means owning only 1 stock.',
        ],
        correctIndex: 1,
        explanation:
          'Owning multiple companies in a single industry leaves you exposed to sector-wide slowdowns or currency headwinds.',
      },
      {
        id: 'q-rd-3',
        format: 'calculation',
        formatLabel: 'Calculation',
        conceptTag: 'Loss Recovery Math',
        question:
          'If a concentrated speculative portfolio loses 50% of its value (₹1,00,000 → ₹50,000), what percentage gain is required on the remaining ₹50,000 just to get back to ₹1,00,000?',
        options: ['50%', '75%', '100%', '25%'],
        correctIndex: 2,
        explanation:
          'Growing ₹50,000 back to ₹1,00,000 requires a ₹50,000 gain—which is +100% of ₹50,000! Protecting against deep drawdowns is crucial.',
      },
      {
        id: 'q-rd-4',
        format: 'true_false',
        formatLabel: 'True / False',
        conceptTag: 'Rebalancing',
        question:
          'True or False: Diversification guarantees that your portfolio will never show a negative return in any week or month.',
        options: ['True', 'False'],
        correctIndex: 1,
        explanation:
          'False. Diversification moderates volatility and prevents single-company wipeouts, but broad market swings can still cause temporary fluctuations.',
      },
    ],
  },
  {
    id: 't-trading',
    academyId: 'acad-trading',
    level: 1,
    order: 13,
    title: 'Trading Fundamentals vs. Long-Term Investing',
    shortTitle: 'Trading Fundamentals',
    summary:
      'Understand how short-term trading differs from investing, order mechanics, transaction costs, position sizing, and why most unpractised retail traders lose money.',
    whyItMatters:
      'Finacate requires risk and investing foundations first so learners approach trading analytically—never as gambling.',
    estimatedMinutes: 12,
    xpLesson: 65,
    xpAssessment: 85,
    xpMasteryBonus: 50,
    prerequisiteTopicIds: ['t-risk-div'],
    prerequisiteExplanation:
      'Understand Investing, Risk, and Diversification before starting Trading Fundamentals.',
    relatedMarketLink: { label: 'Practise in Virtual Trading', targetSection: 'trading' },
    lessonSteps: [
      {
        id: 'tr1',
        stepType: 'introduction',
        label: '1. Introduction',
        heading: 'Why Trading sits AFTER Foundations, Saving, and Investing',
        body: [
          'Long-term investing participates in multi-year business growth and compounding. Short-term trading attempts to capture shorter price movements—where noise, transaction charges (STT, brokerage, taxes), and emotional errors are high.',
          'Regulatory studies in India (such as SEBI disclosures on F&O/intraday activity) consistently highlight that the vast majority of individual short-term speculators lose money after costs.',
        ],
      },
      {
        id: 'tr2',
        stepType: 'objective',
        label: '2. Learning Objective',
        heading: 'What you will learn',
        body: ['In this lesson you will understand:'],
        keyPoints: [
          'Key differences between long-term investing and short-term trading.',
          'Basic order execution, bid-ask spread, and why transaction friction matters.',
          'Position sizing and risk limits—why lucky high-risk bets are bad habits.',
        ],
      },
      {
        id: 'tr3',
        stepType: 'concept',
        label: '3. Concept Explanation',
        heading: 'Investing vs. Trading comparison',
        body: [
          'Confusing a short-term trade with a long-term investment is one of the costliest mistakes beginners make (turning a failed trade into an unplanned "long-term hold").',
        ],
        comparisonTable: {
          headers: ['Dimension', 'Long-Term Investing', 'Short-Term Trading'],
          rows: [
            ['Time Horizon', 'Years to decades', 'Days to weeks (or intraday)'],
            ['Primary Driver', 'Business earnings, cash flows, compounding', 'Price momentum, supply/demand, catalysts'],
            ['Cost Friction', 'Low turnover; minimal brokerage/tax drag', 'Frequent turnover; STT, charges & short-term tax'],
            ['Core Discipline', 'Patience, asset allocation, staying the course', 'Strict position sizing & predefined risk limits'],
          ],
        },
      },
      {
        id: 'tr4',
        stepType: 'example',
        label: '4. Real-World Example',
        heading: 'Position sizing: the 1%–2% capital rule',
        body: [
          'Suppose a virtual trader has ₹1,00,000. Putting ₹80,000 into a single impulse trade means a 10% move wipes out ₹8,000 of total capital.',
          'Disciplined practitioners cap single-trade exposure and define exit plans BEFORE clicking buy—and keep core wealth in diversified long-term holdings.',
        ],
        callout: {
          title: 'Responsible Practice Principle',
          text: 'A reckless all-in virtual trade that happens to make profit is still a poor financial decision. Process quality matters more than one lucky outcome.',
          tone: 'amber',
        },
      },
      {
        id: 'tr5',
        stepType: 'practice',
        label: '5. Interactive Practice',
        heading: 'Compare Position Risk Exposure',
        body: ['Inspect how position size affects portfolio drawdown risk.'],
        practice: {
          type: 'risk_return_matcher',
          prompt: 'Evaluate risk management before placing virtual orders',
          helperNote: 'Practise order review and sizing safely in Finacate’s Virtual Trading desk using ₹ virtual capital.',
        },
      },
      {
        id: 'tr6',
        stepType: 'check',
        label: '6. Knowledge Check',
        heading: 'Check trading discipline',
        body: ['Answer the question below.'],
        inlineCheck: {
          question: 'Why does frequent buying and selling create a hurdle even if half your trades rise slightly?',
          options: [
            'Because brokerage, Securities Transaction Tax (STT), exchange fees, and taxes apply on turnover regardless of profit.',
            'Because stock exchanges ban selling within 1 year.',
            'Because prices only move once a year.',
            'Transaction costs only apply when you make >50% profit.',
          ],
          correctIndex: 0,
          explanation:
            'Every round-trip trade incurs statutory taxes and transaction costs, meaning frequent traders must overcome friction just to break even.',
        },
      },
      {
        id: 'tr7',
        stepType: 'summary',
        label: '7. Summary',
        heading: 'Trading fundamentals summary',
        body: ['You now understand why disciplined boundaries separate informed practice from speculation.'],
        keyPoints: [
          'Keep long-term goal capital separate from any short-term trading experiments.',
          'Never trade with borrowed money (leverage) or essential living funds.',
          'Use virtual simulation to observe price volatility and order mechanics without risking real rupees.',
        ],
      },
    ],
    assessmentQuestions: [
      {
        id: 'q-tr-1',
        format: 'mcq',
        formatLabel: 'Multiple Choice',
        conceptTag: 'Investing vs Trading',
        question: 'What is the primary distinction between long-term investing and short-term trading?',
        options: [
          'Investing uses virtual money whereas trading uses cash.',
          'Investing focuses on multi-year compounding and business fundamentals, while trading focuses on shorter-term price movements with active risk limits.',
          'Trading has zero risk whereas investing is risky.',
          'Only banks are allowed to invest long term.',
        ],
        correctIndex: 1,
        explanation:
          'Time horizon, return driver, and turnover frequency separate long-term wealth building from short-term trading.',
      },
      {
        id: 'q-tr-2',
        format: 'true_false',
        formatLabel: 'True / False',
        conceptTag: 'Outcome vs Decision Quality',
        question:
          'True or False: Putting 100% of your money into one rumoured stock without research is a smart financial strategy as long as the price happens to go up tomorrow.',
        options: ['True', 'False'],
        correctIndex: 1,
        explanation:
          'False. Good financial capability evaluates risk before acting; a lucky outcome on reckless concentration often leads to severe losses later.',
      },
      {
        id: 'q-tr-3',
        format: 'mcq',
        formatLabel: 'Multiple Choice',
        conceptTag: 'Order Validation',
        question: 'When selling shares in a cash/delivery simulation account, what validation applies?',
        options: [
          'You can only sell up to the quantity of shares you currently hold in your portfolio.',
          'You must double your position every time you sell.',
          'Selling reduces your cash balance.',
          'Selling has no effect on realised profit or loss.',
        ],
        correctIndex: 0,
        explanation:
          'In standard delivery investing/trading, you can sell up to your held share quantity, converting shares back into cash and realising P&L.',
      },
      {
        id: 'q-tr-4',
        format: 'scenario',
        formatLabel: 'Scenario Analysis',
        conceptTag: 'Leverage Hazard',
        contextScenario:
          'A classmate suggests taking a ₹50,000 personal loan at 18% interest to trade volatile stocks before semester exams.',
        question: 'What is the clear risk assessment?',
        options: [
          'Great idea because loan EMIs motivate better stock picking.',
          'Dangerous—borrowing to trade magnifies losses: if the trade drops 20%, you lose capital AND still owe the full ₹50,000 loan plus 18% interest.',
          'Risk-free if traded only on Mondays.',
          'Banks waive the loan if the stock falls.',
        ],
        correctIndex: 1,
        explanation:
          'Trading with borrowed money combines market downside risk with fixed debt repayment obligations—never borrow to speculate.',
      },
    ],
  },
  {
    id: 't-digital',
    academyId: 'acad-digital',
    level: 1,
    order: 14,
    title: 'Digital Finance, UPI Safety & Scam Defence',
    shortTitle: 'Digital Finance & Safety',
    summary:
      'Protect your money in an instant-payment world: recognise UPI collect scams, phishing links, fake investment groups, and dark-pattern credit traps.',
    whyItMatters:
      'One preventable digital fraud incident can wipe out months of careful budgeting and saving in seconds.',
    estimatedMinutes: 8,
    xpLesson: 45,
    xpAssessment: 65,
    xpMasteryBonus: 30,
    prerequisiteTopicIds: ['t-banking'],
    prerequisiteExplanation:
      'Complete Everyday Banking & Deposit Accounts before Digital Finance & Scam Defence.',
    lessonSteps: [
      {
        id: 'dg1',
        stepType: 'introduction',
        label: '1. Introduction',
        heading: 'Instant convenience requires instant vigilance',
        body: [
          'India’s digital public infrastructure (UPI, DigiLocker, Account Aggregator, Aadhaar eKYC) makes payments effortless—which means scammers target human psychology (urgency, fear, greed) rather than hacking bank servers.',
        ],
      },
      {
        id: 'dg2',
        stepType: 'objective',
        label: '2. Learning Objective',
        heading: 'Practical protection habits',
        body: ['After this topic you will consistently spot:'],
        keyPoints: [
          'Fake UPI "collect request" / QR code receive scams.',
          'WhatsApp/Telegram "VIP stock tip" and "task-earning" frauds.',
          'Predatory unlicensed loan apps and identity-theft phishing.',
        ],
      },
      {
        id: 'dg3',
        stepType: 'concept',
        label: '3. Concept Explanation',
        heading: 'Three non-negotiable rules of digital money safety',
        body: [
          'Rule 1: Entering your UPI PIN ALWAYS deducts money from your account—it is NEVER needed to receive a refund, prize, or marketplace payment.',
          'Rule 2: Legitimate SEBI-registered intermediaries never guarantee fixed stock-market profits or ask you to wire funds to random personal/mule accounts.',
          'Rule 3: Never share OTPs, screen-sharing access (AnyDesk/TeamViewer), or CVVs with anyone claiming to be "bank KYC support" or "customs police."',
        ],
      },
      {
        id: 'dg4',
        stepType: 'example',
        label: '4. Real-World Example',
        heading: 'Spotting the second-hand marketplace QR scam',
        body: [
          'A student lists an old textbook cycle online for ₹4,000. A "buyer" calls immediately, agrees without negotiating, sends a QR code, and says: "Scan this and enter your PIN to receive ₹4,000."',
          'Scanning that QR initiates a ₹4,000 DEBIT from the student’s account! Recognising that receiving money never requires a PIN stops the fraud instantly.',
        ],
      },
      {
        id: 'dg5',
        stepType: 'practice',
        label: '5. Interactive Practice',
        heading: 'Evaluate friction vs. security',
        body: ['Review how separating daily digital spending from core savings limits blast radius.'],
        practice: {
          type: 'expense_classifier',
          prompt: 'Audit digital payment hygiene & spending controls',
          helperNote: 'Tip: Keep UPI linked to a smaller daily spending account rather than the account holding your entire emergency/tuition reserve.',
        },
      },
      {
        id: 'dg6',
        stepType: 'check',
        label: '6. Knowledge Check',
        heading: 'Spot the red flag',
        body: ['Select the safest action.'],
        inlineCheck: {
          question:
            'You receive an SMS saying "Your bank account will be blocked in 2 hours—click bit.ly/kyc-fix and enter OTP." What should you do?',
          options: [
            'Click immediately and enter your debit card PIN and OTP.',
            'Do not click the link; open your official bank app directly or call the official number on the back of your bank card.',
            'Forward the OTP to the sender to verify identity.',
            'Install a remote-control app as requested.',
          ],
          correctIndex: 1,
          explanation:
            'Artificial 2-hour urgency + shortened links + OTP requests are classic phishing signs. Always verify independently via official channels.',
        },
      },
      {
        id: 'dg7',
        stepType: 'summary',
        label: '7. Summary',
        heading: 'Digital safety checklist',
        body: ['Financial capability includes defending what you build.'],
        keyPoints: [
          'UPI PIN = Money Leaving. Never enter a PIN to receive funds.',
          'Keep daily UPI linked to a capped spending account, separate from large savings.',
          'If fraud occurs in India, report immediately on 1930 or cybercrime.gov.in.',
        ],
      },
    ],
    assessmentQuestions: [
      {
        id: 'q-dg-1',
        format: 'true_false',
        formatLabel: 'True / False',
        conceptTag: 'UPI Mechanics',
        question:
          'True or False: You must scan a QR code and enter your 4- or 6-digit UPI PIN in order to RECEIVE a cashback refund into your bank account.',
        options: ['True', 'False'],
        correctIndex: 1,
        explanation:
          'False! Entering your UPI PIN authorises an outgoing payment from your account, never an incoming credit.',
      },
      {
        id: 'q-dg-2',
        format: 'scenario',
        formatLabel: 'Scenario Analysis',
        conceptTag: 'Fake Trading Apps',
        contextScenario:
          'A social media group impersonating a famous fund manager invites students to download an APK app showing "guaranteed 15% weekly IPO allotments" if they transfer ₹25,000.',
        question: 'What is the right assessment?',
        options: [
          'Download the APK before slots close.',
          'Avoid completely—sideloaded investment APKs and guaranteed IPO allotment claims are widespread impersonation scams.',
          'Test with ₹10,000 first because early withdrawals sometimes work.',
          'Share Aadhaar and PAN photos in the group chat.',
        ],
        correctIndex: 1,
        explanation:
          'Scam apps often fake rising balances on screen and even allow a tiny ₹500 withdrawal early to lure victims into depositing larger sums.',
      },
      {
        id: 'q-dg-3',
        format: 'mcq',
        formatLabel: 'Multiple Choice',
        conceptTag: 'Account Segregation',
        question:
          'What is a smart structural habit for college students who make 5–10 small UPI payments every day?',
        options: [
          'Keep ₹5,00,000 tuition and emergency savings in the exact same account with unlimited transaction caps.',
          'Use a dedicated everyday spending account (or UPI Lite) with sensible daily limits while keeping core savings in a separate account.',
          'Write your UPI PIN on the back of your phone case.',
          'Use public Wi-Fi without screen locks.',
        ],
        correctIndex: 1,
        explanation:
          'Separating daily transaction cash from core savings both improves budgeting clarity and caps exposure if a device is compromised.',
      },
      {
        id: 'q-dg-4',
        format: 'mcq',
        formatLabel: 'Multiple Choice',
        conceptTag: 'Dark Patterns',
        question: 'Why should young shoppers be cautious with "Buy Now, Pay Later" (BNPL) one-tap checkouts?',
        options: [
          'BNPL is always free money that never needs repayment.',
          'Splitting small Wants into multiple deferred bills hides total spending and can trigger late fees and credit-bureau damage if missed.',
          'BNPL automatically invests in mutual funds.',
          'BNPL increases your university GPA.',
        ],
        correctIndex: 1,
        explanation:
          'Deferred micro-credit reduces upfront payment pain, encouraging overspending and creating credit score risk if due dates slip.',
      },
    ],
  },
];
