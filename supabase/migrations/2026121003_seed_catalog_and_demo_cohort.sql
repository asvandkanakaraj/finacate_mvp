-- ============================================================================
-- Finacate MVP (Vercel + Supabase Only) — Migration 2026121003
-- Idempotent Seed Data: Rule Metadata + Finacate Demo College + Cohort 2026
-- Safety: Never overwrites existing student progress rows (ON CONFLICT DO NOTHING).
-- ============================================================================

BEGIN;

-- 1. Seed 14 Curriculum Topic Rule Rows (Matches frontend/src/data/curriculum*.ts)
INSERT INTO public.curriculum_topic_rules (
  topic_id, topic_order, title, short_title, lesson_step_count,
  xp_lesson, xp_assessment, xp_mastery_bonus, prerequisite_topic_ids
)
VALUES
  ('t-money',        1,  'Understanding Money & Purchasing Power',         'Understanding Money',      7, 40, 60, 30, '{}'),
  ('t-cashflow',     2,  'Income, Expenses & Net Cash Flow',               'Income & Cash Flow',       7, 40, 60, 30, ARRAY['t-money']),
  ('t-budgeting',    3,  'Practical Budgeting & Spending Trade-offs',      'Budgeting Systems',        7, 45, 65, 30, ARRAY['t-cashflow']),
  ('t-saving',       4,  'Disciplined Saving & Goal Buckets',              'Saving & Goal Buckets',    7, 45, 65, 30, ARRAY['t-budgeting']),
  ('t-emergency',    5,  'Building an Emergency Fund',                     'Emergency Funds',          7, 50, 70, 35, ARRAY['t-saving']),
  ('t-banking',      6,  'Everyday Banking & Deposit Accounts',            'Banking & Deposits',       7, 45, 65, 30, ARRAY['t-cashflow']),
  ('t-interest',     7,  'Interest, Compounding & Borrowing Costs',        'Interest & Borrowing',     7, 50, 75, 35, ARRAY['t-banking']),
  ('t-inv-basics',   8,  'Investing Fundamentals: Risk, Return & Horizon', 'Investing Fundamentals',   7, 55, 75, 40, ARRAY['t-saving','t-banking']),
  ('t-stocks',       9,  'How Equities & Stocks Work',                     'Stocks & Equities',        7, 55, 75, 40, ARRAY['t-inv-basics']),
  ('t-mutual-funds', 10, 'Mutual Funds: Pooled Diversification',           'Mutual Funds',             7, 55, 75, 40, ARRAY['t-inv-basics']),
  ('t-sips',         11, 'Systematic Investment Plans (SIPs)',             'SIPs & Averaging',         7, 60, 80, 40, ARRAY['t-mutual-funds','t-interest']),
  ('t-risk-div',     12, 'Risk Management & Diversification',              'Risk & Diversification',   7, 60, 80, 45, ARRAY['t-stocks','t-mutual-funds']),
  ('t-trading',      13, 'Trading Fundamentals vs. Long-Term Investing',   'Trading Fundamentals',     7, 65, 85, 50, ARRAY['t-risk-div']),
  ('t-digital',      14, 'Digital Finance, UPI Safety & Scam Defence',     'Digital Finance & Safety', 7, 45, 65, 30, ARRAY['t-banking'])
ON CONFLICT (topic_id) DO UPDATE SET
  topic_order = EXCLUDED.topic_order,
  title = EXCLUDED.title,
  short_title = EXCLUDED.short_title,
  lesson_step_count = EXCLUDED.lesson_step_count,
  xp_lesson = EXCLUDED.xp_lesson,
  xp_assessment = EXCLUDED.xp_assessment,
  xp_mastery_bonus = EXCLUDED.xp_mastery_bonus,
  prerequisite_topic_ids = EXCLUDED.prerequisite_topic_ids;

-- 2. Seed 4 Guided Decision Scenarios & 12 Options (Matches frontend/src/data/decisionScenarios.ts)
INSERT INTO public.decision_scenario_rules (
  scenario_id, scenario_order, title, required_topic_id, xp_reward
)
VALUES
  ('sc-stipend-budget',   1, 'Allocating Your First ₹20,000 Monthly Internship Stipend',                  't-budgeting',  40),
  ('sc-laptop-emergency', 2, 'Handling a Sudden ₹14,000 Laptop Failure Before Semester Exams',            't-saving',     40),
  ('sc-credit-card-due',  3, 'Evaluating a ₹12,000 Credit Card Bill & the "Minimum Due" Option',          't-interest',   45),
  ('sc-goal-horizon',     4, 'Matching ₹30,000 to a 9-Month Post-Graduation Relocation Goal',             't-inv-basics', 45)
ON CONFLICT (scenario_id) DO UPDATE SET
  scenario_order = EXCLUDED.scenario_order,
  title = EXCLUDED.title,
  required_topic_id = EXCLUDED.required_topic_id,
  xp_reward = EXCLUDED.xp_reward;

INSERT INTO public.decision_scenario_options (scenario_id, option_id, is_recommended)
VALUES
  ('sc-stipend-budget',   'opt-untracked',       false),
  ('sc-stipend-budget',   'opt-balanced-system', true),
  ('sc-stipend-budget',   'opt-illiquid-lock',   false),
  ('sc-laptop-emergency', 'opt-use-buffer',      true),
  ('sc-laptop-emergency', 'opt-instant-loan',    false),
  ('sc-laptop-emergency', 'opt-skip-essentials', false),
  ('sc-credit-card-due',  'opt-min-due',         false),
  ('sc-credit-card-due',  'opt-pay-full',        true),
  ('sc-credit-card-due',  'opt-cash-advance',    false),
  ('sc-goal-horizon',     'opt-social-tip',      false),
  ('sc-goal-horizon',     'opt-horizon-split',   true),
  ('sc-goal-horizon',     'opt-idle-checking',   false)
ON CONFLICT (scenario_id, option_id) DO UPDATE SET
  is_recommended = EXCLUDED.is_recommended;

-- 3. Attach Referential Integrity Foreign Keys to Rule Catalog (Idempotent)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_progress_topic_rules'
  ) THEN
    ALTER TABLE public.student_topic_progress
      ADD CONSTRAINT fk_progress_topic_rules
      FOREIGN KEY (topic_id) REFERENCES public.curriculum_topic_rules(topic_id) ON DELETE RESTRICT;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_assessment_topic_rules'
  ) THEN
    ALTER TABLE public.assessment_attempts
      ADD CONSTRAINT fk_assessment_topic_rules
      FOREIGN KEY (topic_id) REFERENCES public.curriculum_topic_rules(topic_id) ON DELETE RESTRICT;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_decision_attempt_option_rules'
  ) THEN
    ALTER TABLE public.decision_practice_attempts
      ADD CONSTRAINT fk_decision_attempt_option_rules
      FOREIGN KEY (scenario_id, chosen_option_id)
      REFERENCES public.decision_scenario_options(scenario_id, option_id) ON DELETE RESTRICT;
  END IF;
END $$;

-- 4. Seed B2B Demo Institution, 3 Learning Paths, Cohort 2026, Faculty & 8 Students
INSERT INTO public.institutions (id, name, short_code, department, license_status)
VALUES (
  'inst-fdc-01',
  'Finacate Demo College',
  'FDC',
  'School of Commerce, Economics & Technology',
  'Active Institutional Pilot'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.learning_paths (
  id, title, subtitle, description, target_audience, estimated_weeks, required_topic_ids, academy_ids, is_active
)
VALUES
  (
    'path-core',
    'Campus Financial Capability Core',
    'Foundations → Personal Finance → Banking → Investing',
    'Recommended flagship curriculum for college cohorts. Guides learners from cash-flow habits and emergency funds into diversified long-term investing and digital safety.',
    'All Undergraduate Students (Semesters 1–6)',
    8,
    ARRAY['t-money','t-cashflow','t-budgeting','t-saving','t-emergency','t-banking','t-interest','t-inv-basics','t-stocks','t-mutual-funds','t-sips','t-risk-div','t-digital'],
    ARRAY['acad-foundations','acad-personal-finance','acad-banking','acad-investing','acad-digital'],
    true
  ),
  (
    'path-markets',
    'Foundations to Market & Trading Readiness',
    'Complete 6-Academy Progression including Trading Discipline',
    'Comprehensive pathway for commerce, economics, and finance clubs. Enforces strict saving, risk, and diversification prerequisites before unlocking Trading Fundamentals.',
    'Commerce, Economics & Finance Electives',
    10,
    ARRAY['t-money','t-cashflow','t-budgeting','t-saving','t-emergency','t-banking','t-interest','t-inv-basics','t-stocks','t-mutual-funds','t-sips','t-risk-div','t-trading','t-digital'],
    ARRAY['acad-foundations','acad-personal-finance','acad-banking','acad-investing','acad-trading','acad-digital'],
    true
  ),
  (
    'path-essentials',
    'First-Year Money, Banking & Digital Safety',
    'Foundations → Budgeting → Emergency Buffer → Scam Defence',
    'Focused starter programme for incoming first-year students managing allowances, UPI payments, bank accounts, and starter savings.',
    'First-Year Orientation Cohorts',
    5,
    ARRAY['t-money','t-cashflow','t-budgeting','t-saving','t-emergency','t-banking','t-interest','t-digital'],
    ARRAY['acad-foundations','acad-personal-finance','acad-banking','acad-digital'],
    true
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.cohorts (id, institution_id, name, academic_year, assigned_path_id)
VALUES (
  'cohort-fdc-2026',
  'inst-fdc-01',
  'Cohort 2026 — Undergraduate Financial Capability',
  '2026–27',
  'path-core'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.educators (institution_id, email, full_name, role_title)
VALUES (
  'inst-fdc-01',
  'faculty@demo.finacate.edu',
  'Dr. Meera Krishnan',
  'Faculty Coordinator — Financial Literacy Cell'
)
ON CONFLICT (email) DO NOTHING;

INSERT INTO public.students (
  id, institution_id, cohort_id, student_code, full_name, first_name, email,
  program, semester, year_label, avatar_initials, xp, streak_days,
  joined_label, last_active_label, status_label, weak_topics
)
VALUES
  ('stu-alex', 'inst-fdc-01', 'cohort-fdc-2026', 'FDC-2026-104', 'Alex Mathew', 'Alex', 'alex.mathew@demo.finacate.edu', 'B.Com (Hons.) — Finance & Analytics', 'Semester 4 · Year 2', 'Year 2', 'AM', 685, 6, 'Oct 2026', 'Today', 'On Track', ARRAY['Budgeting Systems (75%)', 'Banking & Deposits (75%)']),
  ('stu-2', 'inst-fdc-01', 'cohort-fdc-2026', 'FDC-2026-108', 'Priya Nair', 'Priya', 'priya.nair@demo.finacate.edu', 'B.Sc. Economics', 'Semester 4 · Year 2', 'Year 2', 'PN', 1140, 12, 'Oct 2026', 'Today', 'Strong Progress', ARRAY[]::text[]),
  ('stu-3', 'inst-fdc-01', 'cohort-fdc-2026', 'FDC-2026-112', 'Rohan Deshmukh', 'Rohan', 'rohan.deshmukh@demo.finacate.edu', 'BBA Management', 'Semester 2 · Year 1', 'Year 1', 'RD', 210, 0, 'Oct 2026', '6 days ago', 'Needs Attention', ARRAY['Income vs Expenses (50%)', 'Budgeting Systems']),
  ('stu-4', 'inst-fdc-01', 'cohort-fdc-2026', 'FDC-2026-119', 'Ananya Iyer', 'Ananya', 'ananya.iyer@demo.finacate.edu', 'B.Tech CS', 'Semester 6 · Year 3', 'Year 3', 'AI', 960, 9, 'Oct 2026', 'Yesterday', 'Strong Progress', ARRAY['Interest & Borrowing (75%)']),
  ('stu-5', 'inst-fdc-01', 'cohort-fdc-2026', 'FDC-2026-125', 'Kabir Mehta', 'Kabir', 'kabir.mehta@demo.finacate.edu', 'B.Com (Hons.)', 'Semester 4 · Year 2', 'Year 2', 'KM', 340, 1, 'Oct 2026', '4 days ago', 'Needs Attention', ARRAY['Budgeting Systems (50%)', 'Emergency Funds']),
  ('stu-6', 'inst-fdc-01', 'cohort-fdc-2026', 'FDC-2026-131', 'Sneha Kulkarni', 'Sneha', 'sneha.kulkarni@demo.finacate.edu', 'B.A. Economics', 'Semester 4 · Year 2', 'Year 2', 'SK', 740, 4, 'Oct 2026', 'Today', 'On Track', ARRAY['Interest & Borrowing (75%)']),
  ('stu-7', 'inst-fdc-01', 'cohort-fdc-2026', 'FDC-2026-138', 'Vikram Rao', 'Vikram', 'vikram.rao@demo.finacate.edu', 'BBA Finance', 'Semester 6 · Year 3', 'Year 3', 'VR', 1420, 15, 'Oct 2026', 'Today', 'Strong Progress', ARRAY[]::text[]),
  ('stu-8', 'inst-fdc-01', 'cohort-fdc-2026', 'FDC-2026-144', 'Divya Menon', 'Divya', 'divya.menon@demo.finacate.edu', 'B.Sc. Data Science', 'Semester 2 · Year 1', 'Year 1', 'DM', 255, 0, 'Oct 2026', '5 days ago', 'Needs Attention', ARRAY['Understanding Money (50%)', 'Saving Habits'])
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_topic_progress (
  student_id, topic_id, lesson_started, current_step_index, lesson_completed,
  best_score_percent, last_score_percent, attempts_count, mastery
)
VALUES
  ('stu-alex', 't-money',        true,  6, true,  100, 100, 1, 'mastered'),
  ('stu-alex', 't-cashflow',     true,  6, true,  100, 100, 1, 'mastered'),
  ('stu-alex', 't-budgeting',    true,  6, true,   75,  75, 1, 'proficient'),
  ('stu-alex', 't-saving',       true,  6, true,  100, 100, 1, 'mastered'),
  ('stu-alex', 't-emergency',    true,  3, false, NULL, NULL, 0, 'introduced'),
  ('stu-alex', 't-banking',      true,  6, true,   75,  75, 1, 'proficient'),
  ('stu-alex', 't-interest',     false, 0, false, NULL, NULL, 0, 'not_started'),
  ('stu-alex', 't-inv-basics',   false, 0, false, NULL, NULL, 0, 'not_started'),
  ('stu-alex', 't-stocks',       false, 0, false, NULL, NULL, 0, 'not_started'),
  ('stu-alex', 't-mutual-funds', false, 0, false, NULL, NULL, 0, 'not_started'),
  ('stu-alex', 't-sips',         false, 0, false, NULL, NULL, 0, 'not_started'),
  ('stu-alex', 't-risk-div',     false, 0, false, NULL, NULL, 0, 'not_started'),
  ('stu-alex', 't-trading',      false, 0, false, NULL, NULL, 0, 'not_started'),
  ('stu-alex', 't-digital',      false, 0, false, NULL, NULL, 0, 'not_started'),
  ('stu-2',    't-money',        true,  6, true,   95,  95, 1, 'mastered'),
  ('stu-2',    't-cashflow',     true,  6, true,   90,  90, 1, 'mastered'),
  ('stu-2',    't-budgeting',    true,  6, true,   92,  92, 1, 'mastered'),
  ('stu-2',    't-saving',       true,  6, true,   90,  90, 1, 'mastered'),
  ('stu-2',    't-emergency',    true,  6, true,   94,  94, 1, 'mastered'),
  ('stu-2',    't-banking',      true,  6, true,   88,  88, 1, 'mastered'),
  ('stu-2',    't-interest',     true,  6, true,   92,  92, 1, 'mastered'),
  ('stu-2',    't-inv-basics',   true,  6, true,   95,  95, 1, 'mastered'),
  ('stu-2',    't-digital',      true,  6, true,   82,  82, 1, 'proficient'),
  ('stu-3',    't-money',        true,  6, true,   60,  60, 1, 'proficient'),
  ('stu-3',    't-cashflow',     true,  6, true,   50,  50, 1, 'learning'),
  ('stu-4',    't-money',        true,  6, true,   90,  90, 1, 'mastered'),
  ('stu-4',    't-cashflow',     true,  6, true,   92,  92, 1, 'mastered'),
  ('stu-4',    't-budgeting',    true,  6, true,   88,  88, 1, 'mastered'),
  ('stu-4',    't-saving',       true,  6, true,   90,  90, 1, 'mastered'),
  ('stu-4',    't-emergency',    true,  6, true,   88,  88, 1, 'mastered'),
  ('stu-4',    't-banking',      true,  6, true,   90,  90, 1, 'mastered'),
  ('stu-4',    't-interest',     true,  6, true,   75,  75, 1, 'proficient'),
  ('stu-4',    't-digital',      true,  6, true,   91,  91, 1, 'mastered'),
  ('stu-5',    't-money',        true,  6, true,   65,  65, 1, 'proficient'),
  ('stu-5',    't-cashflow',     true,  6, true,   60,  60, 1, 'proficient'),
  ('stu-5',    't-budgeting',    true,  6, true,   50,  50, 1, 'learning'),
  ('stu-6',    't-money',        true,  6, true,   88,  88, 1, 'mastered'),
  ('stu-6',    't-cashflow',     true,  6, true,   86,  86, 1, 'mastered'),
  ('stu-6',    't-budgeting',    true,  6, true,   80,  80, 1, 'proficient'),
  ('stu-6',    't-saving',       true,  6, true,   88,  88, 1, 'mastered'),
  ('stu-6',    't-banking',      true,  6, true,   82,  82, 1, 'proficient'),
  ('stu-6',    't-interest',     true,  6, true,   75,  75, 1, 'proficient'),
  ('stu-7',    't-money',        true,  6, true,   96,  96, 1, 'mastered'),
  ('stu-7',    't-cashflow',     true,  6, true,   94,  94, 1, 'mastered'),
  ('stu-7',    't-budgeting',    true,  6, true,   95,  95, 1, 'mastered'),
  ('stu-7',    't-saving',       true,  6, true,   92,  92, 1, 'mastered'),
  ('stu-7',    't-emergency',    true,  6, true,   94,  94, 1, 'mastered'),
  ('stu-7',    't-banking',      true,  6, true,   96,  96, 1, 'mastered'),
  ('stu-7',    't-interest',     true,  6, true,   92,  92, 1, 'mastered'),
  ('stu-7',    't-inv-basics',   true,  6, true,   95,  95, 1, 'mastered'),
  ('stu-7',    't-stocks',       true,  6, true,   90,  90, 1, 'mastered'),
  ('stu-7',    't-mutual-funds', true,  6, true,   92,  92, 1, 'mastered'),
  ('stu-7',    't-digital',      true,  6, true,   96,  96, 1, 'mastered'),
  ('stu-8',    't-money',        true,  6, true,   50,  50, 1, 'learning'),
  ('stu-8',    't-cashflow',     true,  6, true,   72,  72, 1, 'proficient')
ON CONFLICT (student_id, topic_id) DO NOTHING;

COMMIT;
