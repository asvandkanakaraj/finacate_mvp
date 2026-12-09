export type UserRole = 'student' | 'educator' | null;

export type StudentNavTab = 'home' | 'learn' | 'practice' | 'profile';

export type MasteryState =
  | 'not_started'
  | 'introduced'
  | 'learning'
  | 'proficient'
  | 'mastered';

export type TopicStatus =
  | 'locked'
  | 'available'
  | 'in_progress'
  | 'completed'
  | 'mastered';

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
  type:
    | 'budget_allocator'
    | 'emergency_calc'
    | 'interest_compare'
    | 'risk_return_matcher'
    | 'sip_mini'
    | 'expense_classifier';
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

export type QuestionFormat =
  | 'mcq'
  | 'true_false'
  | 'calculation'
  | 'scenario'
  | 'ordering';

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
    targetSection: string;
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
  actionType: 'lesson' | 'quiz' | 'review';
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  category: 'Learning' | 'Mastery' | 'Practice';
  unlocked: boolean;
  unlockedAt?: string;
}

export interface DecisionScenarioOption {
  id: string;
  label: string;
  actionSummary: string;
  isRecommended: boolean;
  immediateOutcome: string;
  principleExplanation: string;
  capabilityTakeaway: string;
}

export interface DecisionScenario {
  id: string;
  order: number;
  category: string;
  title: string;
  requiredTopicId: string;
  situation: string;
  financialSnapshot: { label: string; value: string }[];
  question: string;
  xpReward: number;
  options: DecisionScenarioOption[];
}

export interface DecisionScenarioRecord {
  scenarioId: string;
  chosenOptionId: string;
  isRecommended: boolean;
  completedAt: string;
}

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
  completedScenarios: Record<string, DecisionScenarioRecord>;
  cohortStudents: CohortStudentRecord[];
}
