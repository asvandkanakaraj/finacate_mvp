CREATE TABLE institutions (
  id text PRIMARY KEY,
  name text NOT NULL,
  short_code text NOT NULL UNIQUE,
  department text,
  city text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id text UNIQUE,
  email text NOT NULL,
  password_hash text NOT NULL,
  display_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  deactivated_at timestamptz
);

CREATE UNIQUE INDEX users_email_lower_unique ON users (lower(email));

CREATE TABLE institution_memberships (
  institution_id text NOT NULL REFERENCES institutions(id),
  user_id uuid NOT NULL REFERENCES users(id),
  role text NOT NULL CHECK (role IN ('student', 'educator', 'admin')),
  member_code text,
  program text,
  semester text,
  academic_year text,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (institution_id, user_id),
  UNIQUE (institution_id, member_code)
);

CREATE TABLE cohorts (
  id text PRIMARY KEY,
  institution_id text NOT NULL REFERENCES institutions(id),
  name text NOT NULL,
  academic_year text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (institution_id, name, academic_year)
);

CREATE TABLE cohort_memberships (
  cohort_id text NOT NULL REFERENCES cohorts(id),
  user_id uuid NOT NULL REFERENCES users(id),
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'completed', 'withdrawn')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (cohort_id, user_id)
);

CREATE TABLE learning_paths (
  id text PRIMARY KEY,
  title text NOT NULL,
  subtitle text,
  description text,
  target_audience text,
  estimated_weeks integer CHECK (estimated_weeks IS NULL OR estimated_weeks > 0),
  is_active boolean NOT NULL DEFAULT true
);

CREATE TABLE academies (
  id text PRIMARY KEY,
  academy_number integer NOT NULL UNIQUE CHECK (academy_number > 0),
  title text NOT NULL,
  subtitle text,
  description text,
  level_label text,
  icon_name text
);

CREATE TABLE topics (
  id text PRIMARY KEY,
  academy_id text NOT NULL REFERENCES academies(id),
  level integer NOT NULL CHECK (level > 0),
  position integer NOT NULL CHECK (position > 0),
  title text NOT NULL,
  short_title text NOT NULL,
  summary text NOT NULL DEFAULT '',
  why_it_matters text NOT NULL DEFAULT '',
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(metadata) = 'object'),
  estimated_minutes integer NOT NULL CHECK (estimated_minutes > 0),
  xp_lesson integer NOT NULL DEFAULT 0 CHECK (xp_lesson >= 0),
  xp_assessment integer NOT NULL DEFAULT 0 CHECK (xp_assessment >= 0),
  xp_mastery_bonus integer NOT NULL DEFAULT 0 CHECK (xp_mastery_bonus >= 0),
  UNIQUE (academy_id, position)
);

CREATE TABLE learning_path_academies (
  learning_path_id text NOT NULL REFERENCES learning_paths(id),
  academy_id text NOT NULL REFERENCES academies(id),
  position integer NOT NULL CHECK (position > 0),
  PRIMARY KEY (learning_path_id, academy_id),
  UNIQUE (learning_path_id, position)
);

CREATE TABLE learning_path_topics (
  learning_path_id text NOT NULL REFERENCES learning_paths(id),
  topic_id text NOT NULL REFERENCES topics(id),
  position integer NOT NULL CHECK (position > 0),
  is_required boolean NOT NULL DEFAULT true,
  PRIMARY KEY (learning_path_id, topic_id),
  UNIQUE (learning_path_id, position)
);

CREATE TABLE topic_prerequisites (
  topic_id text NOT NULL REFERENCES topics(id),
  prerequisite_topic_id text NOT NULL REFERENCES topics(id),
  explanation text NOT NULL DEFAULT '',
  PRIMARY KEY (topic_id, prerequisite_topic_id),
  CHECK (topic_id <> prerequisite_topic_id)
);

CREATE TABLE lesson_steps (
  topic_id text NOT NULL REFERENCES topics(id),
  position integer NOT NULL CHECK (position > 0),
  step_id text NOT NULL,
  step_type text NOT NULL CHECK (
    step_type IN ('introduction', 'objective', 'concept', 'example', 'practice', 'check', 'summary')
  ),
  label text NOT NULL,
  heading text NOT NULL,
  content jsonb NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(content) = 'object'),
  PRIMARY KEY (topic_id, position),
  UNIQUE (topic_id, step_id)
);

CREATE TABLE assessments (
  id text PRIMARY KEY,
  topic_id text NOT NULL UNIQUE REFERENCES topics(id),
  title text NOT NULL,
  is_active boolean NOT NULL DEFAULT true
);

CREATE TABLE assessment_questions (
  id text PRIMARY KEY,
  assessment_id text NOT NULL REFERENCES assessments(id),
  position integer NOT NULL CHECK (position > 0),
  question_format text NOT NULL CHECK (
    question_format IN ('mcq', 'true_false', 'calculation', 'scenario', 'ordering')
  ),
  format_label text NOT NULL,
  prompt text NOT NULL,
  context_scenario text,
  options jsonb NOT NULL CHECK (
    jsonb_typeof(options) = 'array' AND jsonb_array_length(options) > 0
  ),
  correct_option_index integer NOT NULL CHECK (
    correct_option_index >= 0 AND correct_option_index < jsonb_array_length(options)
  ),
  explanation text NOT NULL,
  concept_tag text NOT NULL,
  UNIQUE (assessment_id, position)
);

CREATE TABLE cohort_path_assignments (
  cohort_id text NOT NULL REFERENCES cohorts(id),
  learning_path_id text NOT NULL REFERENCES learning_paths(id),
  assigned_by uuid REFERENCES users(id),
  assigned_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (cohort_id, learning_path_id)
);

CREATE TABLE user_path_enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  learning_path_id text NOT NULL REFERENCES learning_paths(id),
  assigned_by uuid REFERENCES users(id),
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'completed', 'paused', 'withdrawn')),
  assigned_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  UNIQUE (user_id, learning_path_id),
  CHECK (completed_at IS NULL OR status = 'completed')
);

CREATE TABLE topic_progress (
  user_id uuid NOT NULL REFERENCES users(id),
  topic_id text NOT NULL REFERENCES topics(id),
  lesson_started boolean NOT NULL DEFAULT false,
  current_step_index integer NOT NULL DEFAULT 0 CHECK (current_step_index >= 0),
  lesson_completed boolean NOT NULL DEFAULT false,
  best_score_percent numeric(5, 2)
    CHECK (best_score_percent IS NULL OR best_score_percent BETWEEN 0 AND 100),
  last_score_percent numeric(5, 2)
    CHECK (last_score_percent IS NULL OR last_score_percent BETWEEN 0 AND 100),
  attempts_count integer NOT NULL DEFAULT 0 CHECK (attempts_count >= 0),
  last_attempt_at timestamptz,
  mastery text NOT NULL DEFAULT 'not_started'
    CHECK (mastery IN ('not_started', 'introduced', 'learning', 'proficient', 'mastered')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, topic_id)
);

CREATE TABLE assessment_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  assessment_id text NOT NULL REFERENCES assessments(id),
  correct_count integer NOT NULL CHECK (correct_count >= 0),
  total_questions integer NOT NULL CHECK (total_questions > 0),
  score_percent numeric(5, 2) NOT NULL CHECK (score_percent BETWEEN 0 AND 100),
  started_at timestamptz NOT NULL DEFAULT now(),
  submitted_at timestamptz,
  CHECK (correct_count <= total_questions)
);

CREATE TABLE assessment_responses (
  attempt_id uuid NOT NULL REFERENCES assessment_attempts(id) ON DELETE CASCADE,
  question_id text NOT NULL REFERENCES assessment_questions(id),
  response jsonb NOT NULL,
  is_correct boolean,
  PRIMARY KEY (attempt_id, question_id)
);

CREATE TABLE daily_task_definitions (
  id text PRIMARY KEY,
  title text NOT NULL,
  description text NOT NULL,
  xp_reward integer NOT NULL DEFAULT 0 CHECK (xp_reward >= 0),
  action_type text NOT NULL CHECK (
    action_type IN ('lesson', 'quiz', 'review', 'markets', 'sip')
  ),
  is_active boolean NOT NULL DEFAULT true
);

CREATE TABLE user_daily_tasks (
  user_id uuid NOT NULL REFERENCES users(id),
  task_date date NOT NULL,
  task_id text NOT NULL REFERENCES daily_task_definitions(id),
  completed_at timestamptz,
  PRIMARY KEY (user_id, task_date, task_id)
);

CREATE TABLE achievements (
  id text PRIMARY KEY,
  title text NOT NULL,
  description text NOT NULL,
  category text NOT NULL CHECK (category IN ('Learning', 'Mastery', 'Simulation'))
);

CREATE TABLE user_achievements (
  user_id uuid NOT NULL REFERENCES users(id),
  achievement_id text NOT NULL REFERENCES achievements(id),
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, achievement_id)
);

CREATE TABLE xp_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  points integer NOT NULL CHECK (points > 0),
  reason text NOT NULL,
  source_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, reason, source_id)
);

CREATE TABLE market_scenarios (
  id text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL DEFAULT ''
);

ALTER TABLE users
  ADD COLUMN selected_market_scenario text NOT NULL DEFAULT 'baseline'
  REFERENCES market_scenarios(id);

CREATE TABLE market_instruments (
  id text PRIMARY KEY,
  asset_type text NOT NULL CHECK (asset_type IN ('stock', 'fund', 'index')),
  symbol text NOT NULL,
  name text NOT NULL,
  category text NOT NULL,
  risk_level text,
  base_price numeric(19, 6) NOT NULL CHECK (base_price > 0),
  details jsonb NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(details) = 'object'),
  is_active boolean NOT NULL DEFAULT true,
  UNIQUE (asset_type, symbol)
);

CREATE TABLE market_prices (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  instrument_id text NOT NULL REFERENCES market_instruments(id),
  observed_at timestamptz NOT NULL,
  price numeric(19, 6) NOT NULL CHECK (price > 0),
  change_percent numeric(9, 4),
  UNIQUE (instrument_id, observed_at)
);

CREATE TABLE market_scenario_adjustments (
  scenario_id text NOT NULL REFERENCES market_scenarios(id),
  instrument_id text NOT NULL REFERENCES market_instruments(id),
  change_percent numeric(9, 4) NOT NULL,
  PRIMARY KEY (scenario_id, instrument_id)
);

CREATE TABLE watchlist_items (
  user_id uuid NOT NULL REFERENCES users(id),
  instrument_id text NOT NULL REFERENCES market_instruments(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, instrument_id)
);

CREATE TABLE simulation_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES users(id),
  currency char(3) NOT NULL DEFAULT 'INR',
  initial_virtual_cash numeric(19, 2) NOT NULL CHECK (initial_virtual_cash >= 0),
  cash_balance numeric(19, 2) NOT NULL CHECK (cash_balance >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE simulation_holdings (
  account_id uuid NOT NULL REFERENCES simulation_accounts(id),
  instrument_id text NOT NULL REFERENCES market_instruments(id),
  quantity numeric(19, 6) NOT NULL CHECK (quantity > 0),
  average_buy_price numeric(19, 6) NOT NULL CHECK (average_buy_price >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, instrument_id)
);

CREATE TABLE simulation_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES simulation_accounts(id),
  idempotency_key text UNIQUE,
  transaction_type text NOT NULL CHECK (
    transaction_type IN ('BUY', 'SELL', 'SIP_CONTRIBUTION', 'TRADE_BUY', 'TRADE_SELL')
  ),
  instrument_id text NOT NULL REFERENCES market_instruments(id),
  quantity numeric(19, 6) NOT NULL CHECK (quantity > 0),
  unit_price numeric(19, 6) NOT NULL CHECK (unit_price >= 0),
  total_amount numeric(19, 2) NOT NULL CHECK (total_amount >= 0),
  realized_pnl numeric(19, 2),
  learning_takeaway jsonb NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(learning_takeaway) = 'object'),
  occurred_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE virtual_sip_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES simulation_accounts(id),
  fund_id text NOT NULL REFERENCES market_instruments(id),
  creation_idempotency_key text NOT NULL UNIQUE,
  monthly_amount numeric(19, 2) NOT NULL CHECK (monthly_amount > 0),
  duration_years integer NOT NULL CHECK (duration_years > 0),
  expected_annual_return numeric(7, 4) NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'completed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, account_id)
);

CREATE TABLE sip_contributions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sip_plan_id uuid NOT NULL REFERENCES virtual_sip_plans(id),
  transaction_id uuid NOT NULL UNIQUE REFERENCES simulation_transactions(id),
  contribution_date date NOT NULL,
  units_purchased numeric(19, 6) NOT NULL CHECK (units_purchased > 0),
  UNIQUE (sip_plan_id, contribution_date)
);

CREATE TABLE notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  title text NOT NULL,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz
);

CREATE INDEX cohort_memberships_user_idx ON cohort_memberships (user_id);
CREATE INDEX topic_progress_topic_idx ON topic_progress (topic_id);
CREATE INDEX assessment_attempts_user_recent_idx
  ON assessment_attempts (user_id, submitted_at DESC);
CREATE INDEX user_path_enrollments_user_status_idx
  ON user_path_enrollments (user_id, status);
CREATE INDEX market_prices_instrument_time_idx
  ON market_prices (instrument_id, observed_at DESC);
CREATE INDEX simulation_transactions_account_recent_idx
  ON simulation_transactions (account_id, occurred_at DESC);
CREATE INDEX notifications_unread_idx
  ON notifications (user_id, created_at DESC)
  WHERE read_at IS NULL;
