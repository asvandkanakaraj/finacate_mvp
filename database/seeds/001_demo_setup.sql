INSERT INTO institutions (
  id, name, short_code, department, city
) VALUES (
  'inst-fdc-01',
  'Finacate Demo College',
  'FDC',
  'School of Commerce, Economics & Technology',
  'Bengaluru, India'
)
ON CONFLICT (id) DO NOTHING;
INSERT INTO cohorts (
  id, institution_id, name, academic_year
) VALUES (
  'cohort-fdc-2026',
  'inst-fdc-01',
  'Cohort 2026 — Undergraduate Financial Capability',
  '2026–27'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO learning_paths (
  id, title, subtitle, description, target_audience, estimated_weeks
) VALUES (
  'path-core',
  'Campus Financial Capability Core',
  'Foundations → Personal Finance → Banking → Investing',
  'Recommended flagship curriculum for college cohorts.',
  'All Undergraduate Students (Semesters 1–6)',
  8
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO cohort_path_assignments (cohort_id, learning_path_id)
VALUES ('cohort-fdc-2026', 'path-core')
ON CONFLICT (cohort_id, learning_path_id) DO NOTHING;

INSERT INTO market_scenarios (id, name, description) VALUES
  ('baseline', 'Baseline', 'Illustrative baseline market conditions.'),
  ('pullback', 'Market Pullback', 'Illustrative market correction scenario.'),
  ('tech_rally', 'Technology Rally', 'Illustrative technology-led rally scenario.'),
  ('rate_ease', 'Rate Easing', 'Illustrative interest-rate easing scenario.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO daily_task_definitions (
  id, title, description, xp_reward, action_type
) VALUES
  ('dt-1', 'Finish your in-progress lesson',
   'Complete Building an Emergency Fund (Personal Finance)', 25, 'lesson'),
  ('dt-2', 'Pass a topic assessment',
   'Demonstrate comprehension on any topic quiz (60%+)', 35, 'quiz'),
  ('dt-3', 'Review a Proficient topic toward Mastery',
   'Score 85%+ on Budgeting Systems or Banking & Deposits', 30, 'review')
ON CONFLICT (id) DO NOTHING;

INSERT INTO achievements (id, title, description, category) VALUES
  ('ach-first-lesson', 'First Lesson Completed',
   'Completed your opening structured financial lesson.', 'Learning'),
  ('ach-first-quiz', 'First Assessment Passed',
   'Demonstrated comprehension through a topic assessment.', 'Mastery'),
  ('ach-foundations', 'Money Fundamentals Mastered',
   'Achieved Mastered status across all Money Fundamentals topics.', 'Mastery'),
  ('ach-first-invest', 'First Virtual Investment',
   'Allocated virtual capital into a stock or mutual fund.', 'Simulation'),
  ('ach-first-sip', 'First Virtual SIP Active',
   'Created a recurring virtual Systematic Investment Plan.', 'Simulation'),
  ('ach-personal-fin', 'Safety Net Architect',
   'Complete all Personal Finance topics including Emergency Funds.', 'Learning'),
  ('ach-diversified', 'Balanced Allocator',
   'Hold at least three assets across Equity and Debt categories.', 'Simulation'),
  ('ach-five-mastered', 'Five-Topic Mastery Milestone',
   'Reach Mastered state on five or more topics.', 'Mastery')
ON CONFLICT (id) DO NOTHING;
