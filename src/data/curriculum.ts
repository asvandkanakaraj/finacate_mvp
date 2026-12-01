import type { Academy, Institution, LearningPath, Topic } from '../types/finacate';
import { CURRICULUM_TOPICS_PART_1 } from './curriculumPart1';
import { CURRICULUM_TOPICS_PART_2 } from './curriculumPart2';

export const DEMO_INSTITUTION: Institution = {
  id: 'inst-fdc-01',
  name: 'Finacate Demo College',
  shortCode: 'FDC',
  department: 'School of Commerce, Economics & Technology',
  city: 'Bengaluru, India',
  cohortName: 'Cohort 2026 — Undergraduate Financial Capability',
  licenseStatus: 'Active Institutional Pilot',
  academicYear: '2026–27',
};

export const ACADEMIES: Academy[] = [
  {
    id: 'acad-foundations',
    number: 1,
    title: 'Money Fundamentals',
    subtitle: 'Value, inflation & personal cash flow',
    description:
      'Understand how money stores purchasing power and how inflows and outflows determine financial stability.',
    levelLabel: 'Foundation · Stage 1',
    iconName: 'Coins',
    topicIds: ['t-money', 't-cashflow'],
  },
  {
    id: 'acad-personal-finance',
    number: 2,
    title: 'Personal Finance',
    subtitle: 'Budgeting, saving habits & safety nets',
    description:
      'Build practical spending systems, goal-based saving buckets, and a resilient emergency fund.',
    levelLabel: 'Foundation · Stage 2',
    iconName: 'Wallet',
    topicIds: ['t-budgeting', 't-saving', 't-emergency'],
  },
  {
    id: 'acad-banking',
    number: 3,
    title: 'Banking & Credit',
    subtitle: 'Deposits, payment rails & compounding interest',
    description:
      'Navigate bank accounts, deposit protection, compounding math, and the real cost of borrowing.',
    levelLabel: 'Core Systems · Stage 3',
    iconName: 'Landmark',
    topicIds: ['t-banking', 't-interest'],
  },
  {
    id: 'acad-investing',
    number: 4,
    title: 'Investing',
    subtitle: 'Risk, equities, mutual funds, SIPs & diversification',
    description:
      'Move responsibly from short-term safety to long-term capital growth across stocks, mutual funds, and SIPs.',
    levelLabel: 'Capability · Stage 4',
    iconName: 'TrendingUp',
    topicIds: ['t-inv-basics', 't-stocks', 't-mutual-funds', 't-sips', 't-risk-div'],
  },
  {
    id: 'acad-trading',
    number: 5,
    title: 'Trading',
    subtitle: 'Market mechanics, order discipline & risk limits',
    description:
      'Understand how short-term trading differs from investing, why costs and sizing matter, and how to avoid speculation traps.',
    levelLabel: 'Advanced · Stage 5',
    iconName: 'BarChart3',
    topicIds: ['t-trading'],
  },
  {
    id: 'acad-digital',
    number: 6,
    title: 'Digital Finance',
    subtitle: 'UPI hygiene, scam defence & responsible credit',
    description:
      'Protect everyday digital payments and recognise modern phishing, QR, and unlicensed lending traps.',
    levelLabel: 'Applied Safety · Stage 3B',
    iconName: 'ShieldCheck',
    topicIds: ['t-digital'],
  },
];

export const ALL_TOPICS: Topic[] = [
  ...CURRICULUM_TOPICS_PART_1,
  ...CURRICULUM_TOPICS_PART_2,
];

export const TOPIC_MAP: Record<string, Topic> = Object.fromEntries(
  ALL_TOPICS.map((t) => [t.id, t])
);

export const LEARNING_PATHS: LearningPath[] = [
  {
    id: 'path-core',
    title: 'Campus Financial Capability Core',
    subtitle: 'Foundations → Personal Finance → Banking → Investing',
    description:
      'Recommended flagship curriculum for college cohorts. Guides learners from cash-flow habits and emergency funds into diversified long-term investing and digital safety.',
    targetAudience: 'All Undergraduate Students (Semesters 1–6)',
    estimatedWeeks: 8,
    academyIds: [
      'acad-foundations',
      'acad-personal-finance',
      'acad-banking',
      'acad-investing',
      'acad-digital',
    ],
    requiredTopicIds: [
      't-money',
      't-cashflow',
      't-budgeting',
      't-saving',
      't-emergency',
      't-banking',
      't-interest',
      't-inv-basics',
      't-stocks',
      't-mutual-funds',
      't-sips',
      't-risk-div',
      't-digital',
    ],
  },
  {
    id: 'path-markets',
    title: 'Foundations to Market & Trading Readiness',
    subtitle: 'Complete 6-Academy Progression including Trading Discipline',
    description:
      'Comprehensive pathway for commerce, economics, and finance clubs. Enforces strict saving, risk, and diversification prerequisites before unlocking Trading Fundamentals.',
    targetAudience: 'Commerce, Economics & Finance Electives',
    estimatedWeeks: 10,
    academyIds: [
      'acad-foundations',
      'acad-personal-finance',
      'acad-banking',
      'acad-investing',
      'acad-trading',
      'acad-digital',
    ],
    requiredTopicIds: ALL_TOPICS.map((t) => t.id),
  },
  {
    id: 'path-essentials',
    title: 'First-Year Money, Banking & Digital Safety',
    subtitle: 'Foundations → Budgeting → Emergency Buffer → Scam Defence',
    description:
      'Focused starter programme for incoming first-year students managing allowances, UPI payments, bank accounts, and starter savings.',
    targetAudience: 'First-Year Orientation Cohorts',
    estimatedWeeks: 5,
    academyIds: [
      'acad-foundations',
      'acad-personal-finance',
      'acad-banking',
      'acad-digital',
    ],
    requiredTopicIds: [
      't-money',
      't-cashflow',
      't-budgeting',
      't-saving',
      't-emergency',
      't-banking',
      't-interest',
      't-digital',
    ],
  },
];
