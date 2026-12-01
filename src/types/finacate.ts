export type UserRole = 'student' | 'educator' | null;

export type StudentNavTab = 'home' | 'learn' | 'markets' | 'simulation' | 'profile';
export type EducatorNavTab = 'overview' | 'students' | 'paths' | 'reports';

export type MasteryState = 'not_started' | 'introduced' | 'learning' | 'proficient' | 'mastered';
export type TopicStatus = 'locked' | 'available' | 'in_progress' | 'completed' | 'mastered';

export interface Institution {
  id: string;
  name: string;
  shortCode: string;
  department: string;
  city: string;
  cohortName: string;
  licenseStatus: 'Active Institutional Pilot';
  academicYear: string;
}

export interface LearningPath {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  targetAudience: string;
  estimatedWeeks: number;
  academyIds: string[];
  requiredTopicIds: string[];
}

export interface Academy {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  description: string;
  levelLabel: string;
  iconName: string;
  topicIds: string[];
}

export interface InteractivePracticeConfig {
  type: 'budget_allocator' | 'emergency_calc' | 'interest_compare' | 'risk_return_matcher' | 'sip_mini' | 'expense_classifier';
  prompt: string;
  helperNote: string;
}

export interface InlineCheckConfig {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonStep {
  id: string;
  stepType:
    | 'introduction'
    | 'objective'
    | 'concept'
    | 'example'
    | 'practice'
    | 'check'
    | 'summary';
  label: string;
  heading: string;
  body: string[];
  keyPoints?: string[];
  callout?: {
    title: string;
    text: string;
    tone?: 'teal' | 'neutral' | 'amber';
  };
  comparisonTable?: {
    headers: string[];
    rows: string[][];
  };
  diagramNodes?: {
    title: string;
    subtitle: string;
  }[];
  practice?: InteractivePracticeConfig;
  inlineCheck?: InlineCheckConfig;
}

export type QuestionFormat = 'mcq' | 'true_false' | 'calculation' | 'scenario' | 'ordering';

export interface AssessmentQuestion {
  id: string;
  format: QuestionFormat;
  formatLabel: string;
  question: string;
  contextScenario?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  conceptTag: string;
}

export interface Topic {
  id: string;
  academyId: string;
  level: number;
  order: number;
  title: string;
  shortTitle: string;
  summary: string;
  whyItMatters: string;
  estimatedMinutes: number;
  xpLesson: number;
  xpAssessment: number;
  xpMasteryBonus: number;
  prerequisiteTopicIds: string[];
  prerequisiteExplanation: string;
  lessonSteps: LessonStep[];
  assessmentQuestions: AssessmentQuestion[];
  relatedMarketLink?: {
    label: string;
    targetSection: 'stocks' | 'funds' | 'sip' | 'trading';
  };
}

export interface TopicProgress {
  topicId: string;
  lessonStarted: boolean;
  currentStepIndex: number; // 0-based
  lessonCompleted: boolean;
  bestScorePercent: number | null;
  lastScorePercent: number | null;
  attemptsCount: number;
  lastAttemptDate: string | null;
  mastery: MasteryState;
}

export interface DailyTask {
  id: string;
  title: string;
  description: string;
  xpReward: number;
  completed: boolean;
  actionType: 'lesson' | 'quiz' | 'review' | 'markets' | 'sip';
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  category: 'Learning' | 'Mastery' | 'Simulation';
  unlocked: boolean;
  unlockedAt?: string;
}

export interface MarketIndex {
  id: string;
  name: string;
  symbol: string;
  exchange: string;
  value: number;
  change: number;
  changePercent: number;
  description: string;
  history1M: number[];
  history6M: number[];
  history1Y: number[];
}

export interface StockInstrument {
  id: string;
  symbol: string;
  name: string;
  sector: string;
  marketCapCategory: 'Large Cap' | 'Mid Cap';
  basePrice: number;
  changePercent: number;
  peRatio: number;
  dividendYield: number;
  high52W: number;
  low52W: number;
  riskLevel: 'Moderate' | 'Moderately High' | 'High';
  about: string;
  financialHighlights: { label: string; value: string }[];
  keyConcepts: { title: string; explanation: string }[];
  priceHistory: number[];
}

export type MutualFundCategory = 'Equity' | 'Debt' | 'Hybrid' | 'Index Fund';

export interface MutualFundInstrument {
  id: string;
  name: string;
  shortName: string;
  category: MutualFundCategory;
  riskLevel: 'Low' | 'Low to Moderate' | 'Moderate' | 'Moderately High' | 'High' | 'Very High';
  baseNav: number;
  dailyChangePercent: number;
  cagr1Y: number;
  cagr3Y: number;
  cagr5Y: number;
  expenseRatio: number;
  minSipAmount: number;
  minLumpSum: number;
  objective: string;
  howItWorks: string;
  idealFor: string;
  navHistory: number[];
}

export interface VirtualHolding {
  assetId: string;
  assetType: 'stock' | 'fund';
  symbolOrCode: string;
  name: string;
  categoryOrSector: string;
  quantity: number; // shares for stocks, units for mutual funds
  avgBuyPrice: number;
  totalInvested: number;
}

export interface VirtualSipPlan {
  id: string;
  fundId: string;
  fundName: string;
  category: MutualFundCategory;
  monthlyAmount: number;
  durationYears: number;
  expectedAnnualReturn: number;
  installmentsCompleted: number;
  totalContributed: number;
  accumulatedUnits: number;
  status: 'Active' | 'Paused';
  createdAt: string;
  lastContributionDate: string;
}

export interface VirtualTransaction {
  id: string;
  timestamp: string;
  type: 'BUY' | 'SELL' | 'SIP_CONTRIBUTION' | 'TRADE_BUY' | 'TRADE_SELL';
  assetType: 'stock' | 'fund';
  assetId: string;
  assetName: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  realisedPnL?: number;
  learningTakeaway: {
    decision: string;
    outcome: string;
    explanation: string;
    takeaway: string;
  };
}

export type MarketScenarioId = 'baseline' | 'pullback' | 'tech_rally' | 'rate_ease';

export interface CohortStudentRecord {
  id: string;
  name: string;
  studentCode: string;
  program: string;
  yearLabel: string;
  assignedPathId: string;
  lessonsCompleted: number;
  totalLessons: number;
  topicsMastered: number;
  avgAssessmentScore: number;
  xp: number;
  streakDays: number;
  lastActive: string;
  status: 'Strong Progress' | 'On Track' | 'Needs Attention';
  weakTopics: string[];
  topicMasteryMap?: Record<string, MasteryState>;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  timestamp: string;
  read: boolean;
}

export interface AppState {
  role: UserRole;
  studentProfile: {
    id: string;
    name: string;
    firstName: string;
    email: string;
    studentCode: string;
    program: string;
    semester: string;
    avatarInitials: string;
    joinedDate: string;
  };
  institutionId: string;
  assignedPathId: string;
  xp: number;
  streakDays: number;
  topicProgress: Record<string, TopicProgress>;
  dailyTasks: DailyTask[];
  achievements: Achievement[];
  watchlistStockIds: string[];
  virtualCash: number;
  initialVirtualGrant: number;
  holdings: VirtualHolding[];
  sipPlans: VirtualSipPlan[];
  transactions: VirtualTransaction[];
  marketScenario: MarketScenarioId;
  cohortStudents: CohortStudentRecord[];
  notifications: NotificationItem[];
}
