-- ============================================================================
-- Finacate MVP — Migration 002: Idempotent B2B Demo Institution & Cohort Seed
-- Safety: Uses ON CONFLICT DO NOTHING so existing rows are never overwritten.
-- Seeds Finacate Demo College, 3 Learning Paths, Cohort 2026, Dr. Meera Krishnan,
-- Alex Mathew (Stage-2 baseline), and 7 cohort classmates.
-- ============================================================================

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
    'All Undergraduate Cohorts (Years 1–3)',
    8,
    ARRAY['t-money','t-cashflow','t-budgeting','t-saving','t-emergency','t-banking','t-interest','t-inv-basics','t-stocks','t-mutual-funds','t-sips','t-risk-div','t-digital'],
    ARRAY['acad-money','acad-personal','acad-banking','acad-investing','acad-digital'],
    true
  ),
  (
    'path-market-ready',
    'Foundations to Market & Trading Readiness',
    'Complete 6-Academy Progression including Trading Discipline',
    'Comprehensive pathway for commerce, economics, and finance clubs. Enforces strict saving, risk, and diversification prerequisites before unlocking Trading Fundamentals.',
    'Commerce, Finance & Investment Club Cohorts',
    10,
    ARRAY['t-money','t-cashflow','t-budgeting','t-saving','t-emergency','t-banking','t-interest','t-inv-basics','t-stocks','t-mutual-funds','t-sips','t-risk-div','t-trading','t-digital'],
    ARRAY['acad-money','acad-personal','acad-banking','acad-investing','acad-trading','acad-digital'],
    true
  ),
  (
    'path-first-year',
    'First-Year Money, Banking & Digital Safety',
    'Foundations → Budgeting → Emergency Buffer → Scam Defence',
    'Focused starter programme for incoming first-year students managing allowances, UPI payments, bank accounts, and starter savings.',
    'First-Year Orientation & Induction Batches',
    5,
    ARRAY['t-money','t-cashflow','t-budgeting','t-saving','t-emergency','t-banking','t-interest','t-digital'],
    ARRAY['acad-money','acad-personal','acad-banking','acad-digital'],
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

-- Seed Alex Mathew's verified Stage-2 topic progress across all 14 curriculum topics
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
  ('stu-alex', 't-digital',      false, 0, false, NULL, NULL, 0, 'not_started')
ON CONFLICT (student_id, topic_id) DO NOTHING;

-- Seed summary lesson completion counts for cohort classmates so Educator KPIs match demo baseline
INSERT INTO public.student_topic_progress (
  student_id, topic_id, lesson_started, current_step_index, lesson_completed,
  best_score_percent, last_score_percent, attempts_count, mastery
)
VALUES
  ('stu-2', 't-money', true, 6, true, 95, 95, 1, 'mastered'),
  ('stu-2', 't-cashflow', true, 6, true, 90, 90, 1, 'mastered'),
  ('stu-2', 't-budgeting', true, 6, true, 92, 92, 1, 'mastered'),
  ('stu-2', 't-saving', true, 6, true, 90, 90, 1, 'mastered'),
  ('stu-2', 't-emergency', true, 6, true, 94, 94, 1, 'mastered'),
  ('stu-2', 't-banking', true, 6, true, 88, 88, 1, 'mastered'),
  ('stu-2', 't-interest', true, 6, true, 92, 92, 1, 'mastered'),
  ('stu-2', 't-inv-basics', true, 6, true, 95, 95, 1, 'mastered'),
  ('stu-2', 't-digital', true, 6, true, 82, 82, 1, 'proficient'),
  ('stu-3', 't-money', true, 6, true, 60, 60, 1, 'proficient'),
  ('stu-3', 't-cashflow', true, 6, true, 50, 50, 1, 'learning'),
  ('stu-4', 't-money', true, 6, true, 90, 90, 1, 'mastered'),
  ('stu-4', 't-cashflow', true, 6, true, 92, 92, 1, 'mastered'),
  ('stu-4', 't-budgeting', true, 6, true, 88, 88, 1, 'mastered'),
  ('stu-4', 't-saving', true, 6, true, 90, 90, 1, 'mastered'),
  ('stu-4', 't-emergency', true, 6, true, 88, 88, 1, 'mastered'),
  ('stu-4', 't-banking', true, 6, true, 90, 90, 1, 'mastered'),
  ('stu-4', 't-interest', true, 6, true, 75, 75, 1, 'proficient'),
  ('stu-4', 't-digital', true, 6, true, 91, 91, 1, 'mastered'),
  ('stu-5', 't-money', true, 6, true, 65, 65, 1, 'proficient'),
  ('stu-5', 't-cashflow', true, 6, true, 60, 60, 1, 'proficient'),
  ('stu-5', 't-budgeting', true, 6, true, 50, 50, 1, 'learning'),
  ('stu-6', 't-money', true, 6, true, 88, 88, 1, 'mastered'),
  ('stu-6', 't-cashflow', true, 6, true, 86, 86, 1, 'mastered'),
  ('stu-6', 't-budgeting', true, 6, true, 80, 80, 1, 'proficient'),
  ('stu-6', 't-saving', true, 6, true, 88, 88, 1, 'mastered'),
  ('stu-6', 't-banking', true, 6, true, 82, 82, 1, 'proficient'),
  ('stu-6', 't-interest', true, 6, true, 75, 75, 1, 'proficient'),
  ('stu-7', 't-money', true, 6, true, 96, 96, 1, 'mastered'),
  ('stu-7', 't-cashflow', true, 6, true, 94, 94, 1, 'mastered'),
  ('stu-7', 't-budgeting', true, 6, true, 95, 95, 1, 'mastered'),
  ('stu-7', 't-saving', true, 6, true, 92, 92, 1, 'mastered'),
  ('stu-7', 't-emergency', true, 6, true, 94, 94, 1, 'mastered'),
  ('stu-7', 't-banking', true, 6, true, 96, 96, 1, 'mastered'),
  ('stu-7', 't-interest', true, 6, true, 92, 92, 1, 'mastered'),
  ('stu-7', 't-inv-basics', true, 6, true, 95, 95, 1, 'mastered'),
  ('stu-7', 't-stocks', true, 6, true, 90, 90, 1, 'mastered'),
  ('stu-7', 't-mutual-funds', true, 6, true, 92, 92, 1, 'mastered'),
  ('stu-7', 't-digital', true, 6, true, 96, 96, 1, 'mastered'),
  ('stu-8', 't-money', true, 6, true, 50, 50, 1, 'learning'),
  ('stu-8', 't-cashflow', true, 6, true, 72, 72, 1, 'proficient')
ON CONFLICT (student_id, topic_id) DO NOTHING;
