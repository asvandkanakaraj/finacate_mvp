import type {
  MarketIndex,
  MarketScenarioId,
  MutualFundInstrument,
  StockInstrument,
} from '../types/finacate';

export const MARKET_SCENARIOS: {
  id: MarketScenarioId;
  label: string;
  shortLabel: string;
  description: string;
  educationalNote: string;
  stockMultipliers: Record<string, number>;
  fundMultipliers: Record<string, number>;
  indexMultipliers: Record<string, number>;
}[] = [
  {
    id: 'baseline',
    label: 'Baseline Demo Session',
    shortLabel: 'Baseline',
    description: 'Standard illustrative session showing balanced Indian market conditions.',
    educationalNote:
      'Baseline session prices are static illustrative benchmarks for learning—never live market quotes.',
    stockMultipliers: {},
    fundMultipliers: {},
    indexMultipliers: {},
  },
  {
    id: 'pullback',
    label: 'Broad Equity Pullback (-4.5%)',
    shortLabel: 'Market Dip (-4.5%)',
    description:
      'Simulates a short-term global risk-off week where equities fall while debt funds remain resilient.',
    educationalNote:
      'Notice how Debt & Liquid funds hold steady (+0.1%) while Equities dip -4% to -6%. Diversification cushions portfolio swings, and active SIPs accumulate more units at lower NAV!',
    stockMultipliers: {
      RELIANCE: 0.955,
      HDFCBANK: 0.965,
      INFY: 0.942,
      TCS: 0.95,
      ICICIBANK: 0.96,
      ITC: 0.978,
      TITAN: 0.938,
      SUNPHARMA: 0.972,
    },
    fundMultipliers: {
      'mf-nifty-idx': 0.955,
      'mf-flexi-eq': 0.948,
      'mf-short-debt': 1.002,
      'mf-bal-hybrid': 0.974,
      'mf-liquid-debt': 1.001,
      'mf-midcap-eq': 0.928,
    },
    indexMultipliers: {
      'idx-nifty': 0.955,
      'idx-sensex': 0.957,
      'idx-bank': 0.962,
      'idx-it': 0.945,
    },
  },
  {
    id: 'tech_rally',
    label: 'IT & Growth Rally (+3.8%)',
    shortLabel: 'Growth Rally (+3.8%)',
    description:
      'Simulates strong quarterly corporate earnings led by technology and consumer businesses.',
    educationalNote:
      'Sector rallies boost growth holdings, yet chasing sectors AFTER a sharp jump often exposes late buyers to valuation risk.',
    stockMultipliers: {
      RELIANCE: 1.025,
      HDFCBANK: 1.018,
      INFY: 1.062,
      TCS: 1.054,
      ICICIBANK: 1.022,
      ITC: 1.012,
      TITAN: 1.045,
      SUNPHARMA: 1.015,
    },
    fundMultipliers: {
      'mf-nifty-idx': 1.036,
      'mf-flexi-eq': 1.044,
      'mf-short-debt': 1.003,
      'mf-bal-hybrid': 1.024,
      'mf-liquid-debt': 1.001,
      'mf-midcap-eq': 1.058,
    },
    indexMultipliers: {
      'idx-nifty': 1.038,
      'idx-sensex': 1.036,
      'idx-bank': 1.021,
      'idx-it': 1.058,
    },
  },
  {
    id: 'rate_ease',
    label: 'RBI Rate Ease Cycle (+2.2%)',
    shortLabel: 'Rate Cut (+2.2%)',
    description:
      'Simulates an interest-rate easing environment supporting banking, credit growth, and bond prices.',
    educationalNote:
      'When interest rates ease, both rate-sensitive sectors (like Banking) and fixed-income bond funds tend to see supportive tailwinds.',
    stockMultipliers: {
      RELIANCE: 1.02,
      HDFCBANK: 1.042,
      INFY: 1.014,
      TCS: 1.012,
      ICICIBANK: 1.046,
      ITC: 1.008,
      TITAN: 1.028,
      SUNPHARMA: 1.005,
    },
    fundMultipliers: {
      'mf-nifty-idx': 1.022,
      'mf-flexi-eq': 1.025,
      'mf-short-debt': 1.012,
      'mf-bal-hybrid': 1.019,
      'mf-liquid-debt': 1.004,
      'mf-midcap-eq': 1.031,
    },
    indexMultipliers: {
      'idx-nifty': 1.022,
      'idx-sensex': 1.023,
      'idx-bank': 1.044,
      'idx-it': 1.013,
    },
  },
];

export const BASE_MARKET_INDICES: MarketIndex[] = [
  {
    id: 'idx-nifty',
    name: 'NIFTY 50',
    symbol: 'NIFTY 50',
    exchange: 'NSE Benchmark',
    value: 24685.4,
    change: 142.8,
    changePercent: 0.58,
    description:
      'Tracks 50 large, liquid Indian companies across 13+ economic sectors on the National Stock Exchange.',
    history1M: [24120, 24210, 24085, 24310, 24290, 24450, 24380, 24520, 24595, 24685.4],
    history6M: [22850, 23140, 23490, 23280, 23790, 24010, 24260, 24110, 24480, 24685.4],
    history1Y: [21450, 21920, 22310, 22180, 22890, 23410, 23850, 24120, 24420, 24685.4],
  },
  {
    id: 'idx-sensex',
    name: 'BSE SENSEX',
    symbol: 'SENSEX',
    exchange: 'BSE Benchmark',
    value: 81240.15,
    change: 438.6,
    changePercent: 0.54,
    description:
      'India’s oldest flagship benchmark tracking 30 financially sound, established companies listed on BSE.',
    history1M: [79450, 79720, 79390, 80010, 79950, 80420, 80290, 80710, 80920, 81240.15],
    history6M: [75200, 76180, 77300, 76850, 78400, 79150, 79880, 79410, 80580, 81240.15],
    history1Y: [71100, 72450, 73800, 73400, 75600, 77250, 78600, 79500, 80410, 81240.15],
  },
  {
    id: 'idx-bank',
    name: 'NIFTY BANK',
    symbol: 'BANKNIFTY',
    exchange: 'NSE Sectoral',
    value: 52410.75,
    change: -164.2,
    changePercent: -0.31,
    description:
      'Represents the most liquid and large capitalised Indian private and public sector banking stocks.',
    history1M: [52650, 52890, 52710, 52540, 52680, 52490, 52610, 52580, 52575, 52410.75],
    history6M: [49200, 49850, 50600, 50300, 51400, 51950, 52700, 52250, 52600, 52410.75],
    history1Y: [46800, 47400, 48250, 47900, 49500, 50800, 51600, 52100, 52580, 52410.75],
  },
  {
    id: 'idx-it',
    name: 'NIFTY IT',
    symbol: 'NIFTY IT',
    exchange: 'NSE Sectoral',
    value: 41890.3,
    change: 385.1,
    changePercent: 0.93,
    description:
      'Tracks major Indian software services, digital engineering, and technology consulting exporters.',
    history1M: [40400, 40650, 40520, 40890, 41100, 41020, 41350, 41490, 41505, 41890.3],
    history6M: [36800, 37500, 38200, 37950, 39100, 39800, 40450, 40900, 41400, 41890.3],
    history1Y: [33900, 34800, 35600, 35200, 36900, 38100, 39400, 40500, 41350, 41890.3],
  },
];

export const BASE_STOCKS: StockInstrument[] = [
  {
    id: 'stk-reliance',
    symbol: 'RELIANCE',
    name: 'Reliance Industries Ltd.',
    sector: 'Energy, Retail & Digital Services',
    marketCapCategory: 'Large Cap',
    basePrice: 2945.0,
    changePercent: 1.24,
    peRatio: 27.4,
    dividendYield: 0.34,
    high52W: 3217.0,
    low52W: 2580.0,
    riskLevel: 'Moderately High',
    about:
      'Diversified Indian conglomerate operating across energy refining, nationwide retail stores, and digital telecom infrastructure.',
    financialHighlights: [
      { label: 'Illustrative Market Cap', value: '₹19.9 Lakh Cr' },
      { label: 'Illustrative P/E Ratio', value: '27.4x' },
      { label: 'Revenue Mix', value: 'Retail, Digital & O2C' },
      { label: 'Dividend Yield', value: '0.34%' },
    ],
    keyConcepts: [
      {
        title: 'Conglomerate Diversification',
        explanation:
          'Operating across telecom, retail, and refining means weakness in global oil margins can sometimes be offset by domestic consumer growth.',
      },
      {
        title: 'Capital Expenditure (CapEx)',
        explanation:
          'Large infrastructure businesses reinvest heavy cash flows into 5G, retail stores, and renewable plants rather than paying high dividend yields.',
      },
    ],
    priceHistory: [2790, 2815, 2840, 2805, 2860, 2895, 2880, 2910, 2909, 2945],
  },
  {
    id: 'stk-hdfc',
    symbol: 'HDFCBANK',
    name: 'HDFC Bank Ltd.',
    sector: 'Banking & Financial Services',
    marketCapCategory: 'Large Cap',
    basePrice: 1682.5,
    changePercent: 0.62,
    peRatio: 19.2,
    dividendYield: 1.15,
    high52W: 1794.0,
    low52W: 1430.0,
    riskLevel: 'Moderate',
    about:
      'One of India’s largest private-sector commercial banks providing retail banking, corporate lending, deposits, and payment rails.',
    financialHighlights: [
      { label: 'Illustrative Market Cap', value: '₹12.8 Lakh Cr' },
      { label: 'Illustrative P/E Ratio', value: '19.2x' },
      { label: 'Key Metric', value: 'Net Interest Margin & NPA quality' },
      { label: 'Dividend Yield', value: '1.15%' },
    ],
    keyConcepts: [
      {
        title: 'Net Interest Margin (NIM)',
        explanation:
          'Banks earn the spread between interest charged on loans and interest paid out to CASA/FD depositors.',
      },
      {
        title: 'Asset Quality (NPAs)',
        explanation:
          'A bank’s strength depends heavily on disciplined underwriting—keeping Non-Performing Assets (unpaid loans) low across economic cycles.',
      },
    ],
    priceHistory: [1605, 1620, 1612, 1635, 1648, 1640, 1658, 1665, 1672, 1682.5],
  },
  {
    id: 'stk-infy',
    symbol: 'INFY',
    name: 'Infosys Ltd.',
    sector: 'Information Technology',
    marketCapCategory: 'Large Cap',
    basePrice: 1864.0,
    changePercent: 1.45,
    peRatio: 28.1,
    dividendYield: 2.05,
    high52W: 1975.0,
    low52W: 1390.0,
    riskLevel: 'Moderately High',
    about:
      'Global IT consulting, cloud engineering, and enterprise software services provider headquartered in Bengaluru.',
    financialHighlights: [
      { label: 'Illustrative Market Cap', value: '₹7.7 Lakh Cr' },
      { label: 'Illustrative P/E Ratio', value: '28.1x' },
      { label: 'Export Exposure', value: 'North America & Europe clients' },
      { label: 'Dividend Yield', value: '2.05%' },
    ],
    keyConcepts: [
      {
        title: 'Global Demand & Currency Sensitivity',
        explanation:
          'Indian IT exporters bill largely in USD/EUR while paying salaries in INR—making global enterprise tech budgets and exchange rates key drivers.',
      },
      {
        title: 'Asset-Light Cash Generation',
        explanation:
          'Software consulting requires fewer heavy factories, often enabling higher cash dividend payouts to shareholders.',
      },
    ],
    priceHistory: [1740, 1765, 1758, 1790, 1810, 1802, 1825, 1840, 1837, 1864],
  },
  {
    id: 'stk-tcs',
    symbol: 'TCS',
    name: 'Tata Consultancy Services Ltd.',
    sector: 'Information Technology',
    marketCapCategory: 'Large Cap',
    basePrice: 4128.0,
    changePercent: -0.38,
    peRatio: 30.4,
    dividendYield: 1.42,
    high52W: 4585.0,
    low52W: 3690.0,
    riskLevel: 'Moderate',
    about:
      'India’s largest IT services, enterprise digital transformation, and business solutions organisation.',
    financialHighlights: [
      { label: 'Illustrative Market Cap', value: '₹14.9 Lakh Cr' },
      { label: 'Illustrative P/E Ratio', value: '30.4x' },
      { label: 'Operating Profile', value: 'High Return on Equity (RoE)' },
      { label: 'Dividend Yield', value: '1.42%' },
    ],
    keyConcepts: [
      {
        title: 'Share Price vs. Market Cap',
        explanation:
          'Notice TCS trades at ~₹4,128/share while Reliance trades at ~₹2,945/share, yet Reliance has a larger total market cap due to share count!',
      },
      {
        title: 'Order Book Visibility',
        explanation:
          'Long-term multi-year client contracts create steadier revenue visibility compared with cyclical commodity companies.',
      },
    ],
    priceHistory: [4190, 4210, 4185, 4160, 4175, 4150, 4165, 4148, 4144, 4128],
  },
  {
    id: 'stk-icici',
    symbol: 'ICICIBANK',
    name: 'ICICI Bank Ltd.',
    sector: 'Banking & Financial Services',
    marketCapCategory: 'Large Cap',
    basePrice: 1294.0,
    changePercent: 0.88,
    peRatio: 18.6,
    dividendYield: 0.78,
    high52W: 1362.0,
    low52W: 1045.0,
    riskLevel: 'Moderate',
    about:
      'Major Indian private-sector bank with nationwide retail branches, digital banking platforms, and financial subsidiaries.',
    financialHighlights: [
      { label: 'Illustrative Market Cap', value: '₹9.1 Lakh Cr' },
      { label: 'Illustrative P/E Ratio', value: '18.6x' },
      { label: 'Sector Weight', value: 'Core Nifty 50 & Bank Nifty constituent' },
      { label: 'Dividend Yield', value: '0.78%' },
    ],
    keyConcepts: [
      {
        title: 'Sectoral Correlation',
        explanation:
          'Holding only HDFCBANK and ICICIBANK concentrates exposure in private banking—both respond similarly to RBI interest-rate cycles.',
      },
    ],
    priceHistory: [1225, 1238, 1245, 1239, 1255, 1268, 1262, 1278, 1282.7, 1294],
  },
  {
    id: 'stk-itc',
    symbol: 'ITC',
    name: 'ITC Ltd.',
    sector: 'Consumer Goods (FMCG) & Agribusiness',
    marketCapCategory: 'Large Cap',
    basePrice: 486.5,
    changePercent: -0.45,
    peRatio: 28.8,
    dividendYield: 2.82,
    high52W: 528.0,
    low52W: 402.0,
    riskLevel: 'Moderate',
    about:
      'Diversified Indian enterprise spanning packaged foods, personal care, stationery (Classmate), paperboards, and agribusiness.',
    financialHighlights: [
      { label: 'Illustrative Market Cap', value: '₹6.1 Lakh Cr' },
      { label: 'Illustrative P/E Ratio', value: '28.8x' },
      { label: 'Dividend Profile', value: 'Historically consistent cash payout' },
      { label: 'Dividend Yield', value: '2.82%' },
    ],
    keyConcepts: [
      {
        title: 'Defensive Consumer Demand',
        explanation:
          'Everyday packaged foods and notebooks see steadier household demand during economic slowdowns than luxury purchases.',
      },
      {
        title: 'Dividend Yield Trade-off',
        explanation:
          'Mature cash-generating companies often distribute a higher share of profits as dividends rather than pursuing aggressive expansion.',
      },
    ],
    priceHistory: [492, 495, 491, 494, 490, 488, 491, 489, 488.7, 486.5],
  },
  {
    id: 'stk-titan',
    symbol: 'TITAN',
    name: 'Titan Company Ltd.',
    sector: 'Consumer Discretionary',
    marketCapCategory: 'Large Cap',
    basePrice: 3410.0,
    changePercent: 0.74,
    peRatio: 82.5,
    dividendYield: 0.32,
    high52W: 3885.0,
    low52W: 3060.0,
    riskLevel: 'High',
    about:
      'Leading Indian lifestyle and retail brand across organised jewellery, watches, eyewear, and wearables.',
    financialHighlights: [
      { label: 'Illustrative Market Cap', value: '₹3.0 Lakh Cr' },
      { label: 'Illustrative P/E Ratio', value: '82.5x' },
      { label: 'Valuation Note', value: 'High growth expectations priced in' },
      { label: 'Dividend Yield', value: '0.32%' },
    ],
    keyConcepts: [
      {
        title: 'Valuation Risk (High P/E)',
        explanation:
          'When a stock trades at 80x+ earnings, investors expect rapid future growth. Even a good company can drop if growth slows slightly.',
      },
    ],
    priceHistory: [3290, 3320, 3305, 3340, 3365, 3350, 3380, 3395, 3385, 3410],
  },
  {
    id: 'stk-sunpharma',
    symbol: 'SUNPHARMA',
    name: 'Sun Pharmaceutical Industries',
    sector: 'Healthcare & Pharmaceuticals',
    marketCapCategory: 'Large Cap',
    basePrice: 1792.0,
    changePercent: -0.22,
    peRatio: 39.4,
    dividendYield: 0.75,
    high52W: 1960.0,
    low52W: 1410.0,
    riskLevel: 'Moderately High',
    about:
      'Specialty and generic pharmaceutical manufacturer serving India, the US, and global healthcare markets.',
    financialHighlights: [
      { label: 'Illustrative Market Cap', value: '₹4.3 Lakh Cr' },
      { label: 'Illustrative P/E Ratio', value: '39.4x' },
      { label: 'Key Risk Factor', value: 'Regulatory inspections & R&D pipeline' },
      { label: 'Dividend Yield', value: '0.75%' },
    ],
    keyConcepts: [
      {
        title: 'Healthcare Diversification',
        explanation:
          'Healthcare demand behaves differently from banking or IT cycles, helping diversify multi-sector equity portfolios.',
      },
    ],
    priceHistory: [1760, 1775, 1790, 1805, 1798, 1810, 1802, 1799, 1796, 1792],
  },
];

export const BASE_MUTUAL_FUNDS: MutualFundInstrument[] = [
  {
    id: 'mf-nifty-idx',
    name: 'Finacate Illustrative Nifty 50 Index Fund (Direct)',
    shortName: 'Illustrative Nifty 50 Index Fund',
    category: 'Index Fund',
    riskLevel: 'Moderately High',
    baseNav: 148.4,
    dailyChangePercent: 0.58,
    cagr1Y: 14.8,
    cagr3Y: 12.6,
    cagr5Y: 13.9,
    expenseRatio: 0.18,
    minSipAmount: 500,
    minLumpSum: 1000,
    objective:
      'Passively replicates the NIFTY 50 basket in the same weights as the index, aiming to mirror broad large-cap Indian market performance before minor tracking error.',
    howItWorks:
      'Every ₹1,000 invested automatically spreads across 50 leading Indian companies across banking, IT, consumer goods, energy, healthcare, and autos—at a low 0.18% annual expense ratio.',
    idealFor:
      'First-time long-term investors (5+ year horizon) who want broad diversification without guessing individual winners.',
    navHistory: [131.2, 134.0, 136.5, 135.1, 139.4, 141.8, 144.2, 145.6, 147.5, 148.4],
  },
  {
    id: 'mf-flexi-eq',
    name: 'Campus Core Flexi-Cap Equity Fund (Demo)',
    shortName: 'Core Flexi-Cap Equity Fund',
    category: 'Equity',
    riskLevel: 'High',
    baseNav: 86.25,
    dailyChangePercent: 0.72,
    cagr1Y: 16.4,
    cagr3Y: 13.9,
    cagr5Y: 15.1,
    expenseRatio: 0.68,
    minSipAmount: 500,
    minLumpSum: 1000,
    objective:
      'Actively invests across large-cap, mid-cap, and small-cap Indian companies based on fundamental research and valuation discipline.',
    howItWorks:
      'A professional fund management team allocates flexibly across company sizes, charging a slightly higher expense ratio than passive index funds in pursuit of long-term outperformance.',
    idealFor:
      'Long-term goals (5–7+ years) where the learner accepts higher short-term NAV swings.',
    navHistory: [74.5, 76.2, 78.1, 76.9, 80.4, 82.0, 83.5, 84.1, 85.6, 86.25],
  },
  {
    id: 'mf-short-debt',
    name: 'Steady Horizon Short-Duration Debt Fund (Demo)',
    shortName: 'Short-Duration Debt Fund',
    category: 'Debt',
    riskLevel: 'Low to Moderate',
    baseNav: 32.8,
    dailyChangePercent: 0.03,
    cagr1Y: 7.1,
    cagr3Y: 6.8,
    cagr5Y: 6.9,
    expenseRatio: 0.32,
    minSipAmount: 500,
    minLumpSum: 1000,
    objective:
      'Generates steady accrual income with low volatility by holding high-credit-quality government securities and 1–3 year corporate bonds.',
    howItWorks:
      'Instead of buying company shares, the fund lends to sovereign and AAA-rated issuers, collecting regular interest coupons.',
    idealFor:
      '1–3 year savings goals (e.g., postgraduate tuition buffer, laptop fund) and stabilising an equity-heavy portfolio.',
    navHistory: [30.7, 30.9, 31.2, 31.4, 31.7, 31.9, 32.1, 32.4, 32.6, 32.8],
  },
  {
    id: 'mf-bal-hybrid',
    name: 'Balanced Advantage Dynamic Hybrid Fund (Demo)',
    shortName: 'Balanced Advantage Hybrid Fund',
    category: 'Hybrid',
    riskLevel: 'Moderate',
    baseNav: 54.6,
    dailyChangePercent: 0.34,
    cagr1Y: 11.4,
    cagr3Y: 10.3,
    cagr5Y: 11.1,
    expenseRatio: 0.54,
    minSipAmount: 500,
    minLumpSum: 1000,
    objective:
      'Blends equities (typically 50–70%) and fixed-income debt bonds (30–50%) inside a single portfolio to moderate volatility.',
    howItWorks:
      'The debt allocation acts as a built-in shock absorber during equity pullbacks while the equity slice participates in long-term corporate growth.',
    idealFor:
      'Medium-term horizons (3–5+ years) or cautious beginners taking their first step beyond fixed deposits.',
    navHistory: [49.1, 49.8, 50.6, 50.2, 51.5, 52.3, 53.0, 53.6, 54.4, 54.6],
  },
  {
    id: 'mf-liquid-debt',
    name: 'Liquid Reserve Overnight & Treasury Fund (Demo)',
    shortName: 'Liquid Reserve Debt Fund',
    category: 'Debt',
    riskLevel: 'Low',
    baseNav: 1124.5,
    dailyChangePercent: 0.02,
    cagr1Y: 6.4,
    cagr3Y: 6.1,
    cagr5Y: 5.9,
    expenseRatio: 0.15,
    minSipAmount: 500,
    minLumpSum: 500,
    objective:
      'Prioritises capital preservation and rapid liquidity by investing in treasury bills and money-market instruments maturing within up to 91 days.',
    howItWorks:
      'Very short bond maturities keep interest-rate sensitivity minimal, producing smooth incremental daily accrual.',
    idealFor:
      'Secondary tier of an emergency fund or parking lump sums needed within 1–12 months.',
    navHistory: [1058, 1065, 1072, 1080, 1088, 1095, 1102, 1110, 1117, 1124.5],
  },
  {
    id: 'mf-midcap-eq',
    name: 'Emerging Businesses Mid-Cap Equity Fund (Demo)',
    shortName: 'Emerging Mid-Cap Equity Fund',
    category: 'Equity',
    riskLevel: 'Very High',
    baseNav: 112.9,
    dailyChangePercent: 0.95,
    cagr1Y: 19.2,
    cagr3Y: 16.1,
    cagr5Y: 17.0,
    expenseRatio: 0.78,
    minSipAmount: 500,
    minLumpSum: 1000,
    objective:
      'Invests in mid-sized expanding Indian businesses ranked 101st–250th by market capitalisation.',
    howItWorks:
      'Mid-sized companies have room to expand faster than mature giants, but can also fall much sharper (-25% to -35%) during market downturns.',
    idealFor:
      'Long-term 7–10+ year satellite allocation ONLY after core emergency and index foundations are established.',
    navHistory: [94.8, 97.5, 101.2, 97.4, 103.6, 106.8, 104.9, 108.5, 111.8, 112.9],
  },
];
