import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Cloud,
  GraduationCap,
  Lock,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { useFinacate } from '../context/FinacateContext';
import { DEMO_INSTITUTION } from '../data/curriculum';
import {
  Badge,
  Button,
  Card,
  FinacateLogo,
  InlineAlert,
  Modal,
} from '../components/ui/DesignSystem';

export const LoginPage: React.FC = () => {
  const {
    supabaseStatus,
    signInWithCampusCredentials,
    loginAs,
    resetDemoData,
  } = useFinacate();

  const [selectedTab, setSelectedTab] = useState<'student' | 'educator'>('student');
  const [email, setEmail] = useState('alex.mathew@demo.finacate.edu');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [d2cModalOpen, setD2cModalOpen] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  const handleTabSwitch = (tab: 'student' | 'educator') => {
    setSelectedTab(tab);
    setAuthError(null);
    if (tab === 'student') {
      setEmail('alex.mathew@demo.finacate.edu');
    } else {
      setEmail('faculty@demo.finacate.edu');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    try {
      const res = await signInWithCampusCredentials(email, password);
      if (!res.ok) {
        setAuthError(
          res.errorMessage ??
            'Unable to authenticate with Supabase Auth. Check your campus credentials or use the Demo Preview buttons below.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    resetDemoData();
    setResetDone(true);
    setTimeout(() => setResetDone(false), 2500);
  };

  return (
    <div className="min-h-screen bg-[#F7FAF9] flex flex-col justify-between">
      {/* Top Bar */}
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-8 py-5 flex items-center justify-between">
        <FinacateLogo variant="primary" className="h-8 sm:h-9" />
        <div className="flex items-center gap-2.5">
          <Badge tone="teal" icon={<Building2 className="w-3 h-3" />}>
            Institutional B2B Edition
          </Badge>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#667085] hover:text-[#111827] px-2.5 py-1.5 rounded-lg hover:bg-white border border-transparent hover:border-[#D9E2E1] transition cursor-pointer"
            title="Restore initial demonstration state"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {resetDone ? 'Demo state restored' : 'Reset demo data'}
            </span>
          </button>
        </div>
      </header>

      {/* Main Split Grid */}
      <main className="w-full max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left: Brand Positioning & Value Architecture */}
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#DDF4F1] text-[#056C69] text-xs font-semibold">
            <span>Know what comes next.</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#111827] tracking-tight leading-[1.1]">
            Build financial capability progressively—from foundations to real decisions.
          </h1>

          <p className="text-base sm:text-lg text-[#364152] leading-relaxed max-w-2xl">
            Finacate connects structured financial learning, comprehension assessments,
            and guided real-world decision practice into one progressive campus system
            for college students and young adults.
          </p>

          {/* Core Progression Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
            {[
              {
                step: '01 · Learn & Understand',
                desc: 'Prerequisite-aware roadmap across 6 structured academies.',
              },
              {
                step: '02 · Assess & Master',
                desc: 'Mastery earned through comprehension, not passive completion.',
              },
              {
                step: '03 · Practise Decisions',
                desc: 'Evaluate realistic student budgeting, emergency & credit trade-offs safely.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="p-4 rounded-xl bg-white border border-[#D9E2E1]"
              >
                <p className="text-xs font-bold text-[#056C69] mb-1">{item.step}</p>
                <p className="text-xs text-[#364152] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          {/* Institutional Partner Card */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-[#D9E2E1]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#EEF8F7] border border-[#B6E6E0] flex items-center justify-center text-[#078A84] font-bold text-sm">
                FDC
              </div>
              <div>
                <p className="text-xs text-[#667085] font-medium">
                  Active Demonstration Campus
                </p>
                <p className="text-sm font-bold text-[#111827]">
                  {DEMO_INSTITUTION.name} · {DEMO_INSTITUTION.department}
                </p>
              </div>
            </div>
            <Badge
              tone={supabaseStatus.schemaReady ? 'success' : 'neutral'}
              icon={<Cloud className="w-3 h-3" />}
            >
              {supabaseStatus.schemaReady
                ? 'Supabase Cloud Ready'
                : supabaseStatus.configured
                ? 'Supabase Reached · Pending Migration'
                : 'Local Demo Mode'}
            </Badge>
          </div>
        </div>

        {/* Right: Institutional Supabase Auth Sign-In & Instant Demo Launch */}
        <div className="lg:col-span-5">
          <Card padding="lg" className="shadow-sm">
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-[#111827]">
                  Institutional Portal Sign-In
                </h2>
                <p className="text-xs text-[#667085] mt-1">
                  Sign in with your Supabase Auth campus credentials. Roles and
                  cohort permissions are verified by database RLS—never browser state.
                </p>
              </div>

              {/* Email Preset Helper (Role verified server-side on sign-in) */}
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F2F5F4] rounded-xl border border-[#D9E2E1]">
                <button
                  type="button"
                  onClick={() => handleTabSwitch('student')}
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition cursor-pointer ${
                    selectedTab === 'student'
                      ? 'bg-white text-[#111827] shadow-xs border border-[#D9E2E1]'
                      : 'text-[#667085] hover:text-[#111827]'
                  }`}
                >
                  <GraduationCap className="w-4 h-4 text-[#078A84]" />
                  Student Access
                </button>
                <button
                  type="button"
                  onClick={() => handleTabSwitch('educator')}
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition cursor-pointer ${
                    selectedTab === 'educator'
                      ? 'bg-white text-[#111827] shadow-xs border border-[#D9E2E1]'
                      : 'text-[#667085] hover:text-[#111827]'
                  }`}
                >
                  <Building2 className="w-4 h-4 text-[#078A84]" />
                  Educator / Admin
                </button>
              </div>

              {authError && (
                <InlineAlert
                  tone="error"
                  title="Campus Authentication Failed"
                  description={authError}
                  onDismiss={() => setAuthError(null)}
                />
              )}

              {/* Real Supabase Auth Sign-In Form */}
              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label
                    htmlFor="campus-email-input"
                    className="block text-xs font-semibold text-[#364152] mb-1"
                  >
                    Institution Email
                  </label>
                  <input
                    id="campus-email-input"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D9E2E1] bg-[#F7FAF9] text-[#111827] focus:outline-none focus:border-[#078A84] focus:bg-white"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="campus-password-input"
                    className="block text-xs font-semibold text-[#364152] mb-1"
                  >
                    Campus Account Password
                  </label>
                  <input
                    id="campus-password-input"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your campus password"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D9E2E1] bg-[#F7FAF9] text-[#111827] focus:outline-none focus:border-[#078A84] focus:bg-white"
                    required
                  />
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full"
                  disabled={submitting}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  {submitting
                    ? 'Verifying Campus Session...'
                    : 'Sign In with Campus Account'}
                </Button>
              </form>

              {/* Quick One-Click Presenter Shortcuts (Local Demo Preview) */}
              <div className="pt-3 border-t border-[#E6ECEB] space-y-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
                  Instant Founder Presentation Entry (Local Demo Preview)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => loginAs('student')}
                    leftIcon={<CheckCircle2 className="w-3.5 h-3.5 text-[#078A84]" />}
                  >
                    Student Demo · Enter as Student
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => loginAs('educator')}
                    leftIcon={<Building2 className="w-3.5 h-3.5 text-[#111827]" />}
                  >
                    Educator Demo
                  </Button>
                </div>
              </div>

              {/* D2C Locked Notice */}
              <div className="p-3 rounded-xl bg-[#F7FAF9] border border-[#E6ECEB] flex items-start justify-between gap-3">
                <div className="flex items-start gap-2">
                  <Lock className="w-3.5 h-3.5 text-[#667085] mt-0.5 shrink-0" />
                  <p className="text-xs text-[#667085] leading-snug">
                    Individual consumer registration (D2C) is locked. Access requires an
                    enrolled campus account.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setD2cModalOpen(true)}
                  className="text-xs font-semibold text-[#078A84] hover:underline shrink-0 cursor-pointer"
                >
                  Why?
                </button>
              </div>
            </div>
          </Card>
        </div>
      </main>

      {/* Footer Disclaimer */}
      <footer className="w-full max-w-6xl mx-auto px-4 sm:px-8 py-5 border-t border-[#E6ECEB] flex flex-wrap items-center justify-between gap-3 text-xs text-[#667085]">
        <span className="flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-[#078A84]" />
          Finacate MVP · Financial literacy &amp; guided decision education — not investment advice.
        </span>
        <span>All scenarios, calculators &amp; profiles are illustrative.</span>
      </footer>

      <Modal
        open={d2cModalOpen}
        onClose={() => setD2cModalOpen(false)}
        title="Institutional B2B Access Policy"
        subtitle="Direct-to-consumer (D2C) access is intentionally disabled in the MVP"
      >
        <div className="space-y-4 text-sm text-[#364152] leading-relaxed">
          <p>
            Finacate partners directly with colleges, universities, and educational
            institutions to deliver structured financial capability programmes to student
            cohorts.
          </p>
          <div className="p-3.5 rounded-xl bg-[#F7FAF9] border border-[#D9E2E1] space-y-1.5 text-xs">
            <p className="font-bold text-[#111827]">What this means in the MVP:</p>
            <ul className="list-disc pl-4 space-y-1">
              <li>No individual public self-registration or consumer checkout.</li>
              <li>Students sign in using campus-provisioned credentials.</li>
              <li>Faculty coordinators assign cohort pathways and monitor comprehension.</li>
            </ul>
          </div>
          <div className="flex justify-end">
            <Button onClick={() => setD2cModalOpen(false)}>Got it</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
