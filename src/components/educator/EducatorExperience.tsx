import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronRight,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  RotateCcw,
  Route,
  Search,
  Users,
} from 'lucide-react';
import { useFinacate } from '../../context/FinacateContext';
import {
  ACADEMIES,
  ALL_TOPICS,
  DEMO_INSTITUTION,
  LEARNING_PATHS,
} from '../../data/curriculum';
import type { CohortStudentRecord, EducatorNavTab } from '../../types/finacate';
import {
  Badge,
  Button,
  Card,
  FinacateLogo,
  InlineAlert,
  MasteryBadge,
  Modal,
  ProgressBar,
} from '../ui/DesignSystem';

export const EducatorExperience: React.FC = () => {
  const {
    state,
    loginAs,
    logout,
    resetDemoData,
    assignLearningPathToCohort,
  } = useFinacate();

  const [activeNav, setActiveNav] = useState<EducatorNavTab>('overview');
  const [studentFilter, setStudentFilter] = useState<
    'All' | 'Strong Progress' | 'On Track' | 'Needs Attention'
  >('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudent, setSelectedStudent] =
    useState<CohortStudentRecord | null>(null);
  const [pathToast, setPathToast] = useState<string | null>(null);

  // Derived Cohort Analytics from live state.cohortStudents
  const cohortMetrics = useMemo(() => {
    const students = state.cohortStudents;
    const totalStudents = students.length;
    const activeLearners = students.filter(
      (s) =>
        s.lastActive === 'Today' ||
        s.lastActive === 'Just now' ||
        s.lastActive === 'Yesterday'
    ).length;

    const totalLessonsDone = students.reduce(
      (sum, s) => sum + s.lessonsCompleted,
      0
    );
    const avgCompletionPct = Math.round(
      students.reduce(
        (sum, s) =>
          sum + (s.lessonsCompleted / Math.max(s.totalLessons, 1)) * 100,
        0
      ) / Math.max(totalStudents, 1)
    );
    const avgAssessment = Math.round(
      students.reduce((sum, s) => sum + s.avgAssessmentScore, 0) /
        Math.max(totalStudents, 1)
    );
    const needingSupport = students.filter(
      (s) => s.status === 'Needs Attention'
    );

    return {
      totalStudents,
      activeLearners,
      totalLessonsDone,
      avgCompletionPct,
      avgAssessment,
      needingSupport,
    };
  }, [state.cohortStudents]);

  const currentAssignedPath =
    LEARNING_PATHS.find((lp) => lp.id === state.assignedPathId) ??
    LEARNING_PATHS[0];

  const navItems: { id: EducatorNavTab; label: string; icon: React.ReactNode }[] = [
    {
      id: 'overview',
      label: 'Overview',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    { id: 'students', label: 'Students', icon: <Users className="w-4 h-4" /> },
    {
      id: 'paths',
      label: 'Learning Paths',
      icon: <Route className="w-4 h-4" />,
    },
    { id: 'reports', label: 'Reports', icon: <BarChart3 className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#F7FAF9] flex flex-col lg:flex-row">
      {/* Institutional Desktop Sidebar (Distinct Charcoal Header Accent) */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#111827] text-white justify-between p-5">
        <div className="space-y-6">
          <div className="space-y-3 pb-4 border-b border-white/10">
            <div className="bg-white rounded-xl px-3 py-2 inline-block">
              <FinacateLogo variant="primary" className="h-6" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#5EEAD4]">
                Educator &amp; Campus Portal
              </span>
              <p className="text-sm font-bold text-white mt-0.5">
                {DEMO_INSTITUTION.name}
              </p>
              <p className="text-xs text-[#94A3B8]">
                {DEMO_INSTITUTION.academicYear} Cohort View
              </p>
            </div>
          </div>

          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveNav(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[#078A84] text-white'
                      : 'text-[#CBD5E1] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Demo Mode Switcher */}
        <div className="space-y-2.5 pt-4 border-t border-white/10">
          <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs space-y-2">
            <p className="text-[#94A3B8]">Demonstration Mode</p>
            <button
              type="button"
              onClick={() => loginAs('student')}
              className="w-full py-2 px-3 rounded-lg bg-[#078A84] hover:bg-[#056C69] text-white font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              Return to Student View
            </button>
          </div>

          <div className="flex items-center justify-between text-xs text-[#94A3B8] px-1">
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Reset Demo
            </button>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
            >
              <LogOut className="w-3 h-3" /> Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Bar for Educator */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#111827] text-white px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <FinacateLogo variant="icon" className="h-7 w-7 rounded-md" />
          <div>
            <p className="text-xs font-bold leading-tight">
              Finacate Institutional
            </p>
            <p className="text-[10px] text-[#94A3B8] leading-tight">
              {DEMO_INSTITUTION.name}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loginAs('student')}
            className="px-2.5 py-1.5 rounded-lg bg-[#078A84] text-white text-xs font-bold cursor-pointer"
          >
            Student View
          </button>
          <button
            type="button"
            onClick={logout}
            className="p-1.5 rounded-lg bg-white/10 text-white cursor-pointer"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 lg:ml-64 px-4 sm:px-8 py-6 pb-24 lg:pb-10 max-w-6xl w-full mx-auto space-y-6">
        {/* Institution Context Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#D9E2E1]">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="charcoal" icon={<Building2 className="w-3 h-3" />}>
                B2B Institutional Dashboard
              </Badge>
              <Badge tone="teal">{DEMO_INSTITUTION.licenseStatus}</Badge>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] mt-1.5">
              {DEMO_INSTITUTION.name}
            </h1>
            <p className="text-xs sm:text-sm text-[#364152]">
              {DEMO_INSTITUTION.department} · {DEMO_INSTITUTION.cohortName}
            </p>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => loginAs('student')}
            leftIcon={<GraduationCap className="w-4 h-4 text-[#078A84]" />}
            className="hidden sm:inline-flex"
          >
            Preview Student Experience (Alex Mathew)
          </Button>
        </div>

        {pathToast && (
          <InlineAlert
            tone="success"
            title="Cohort Learning Path Updated"
            description={pathToast}
            onDismiss={() => setPathToast(null)}
          />
        )}

        {/* ==================== 9.1 OVERVIEW ==================== */}
        {activeNav === 'overview' && (
          <div className="space-y-6 animate-page-enter">
            {/* KPI Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 tabular-nums">
              <Card padding="sm">
                <p className="text-xs text-[#667085]">Enrolled Cohort Students</p>
                <p className="text-2xl font-extrabold text-[#111827] mt-1">
                  {cohortMetrics.totalStudents} students
                </p>
                <p className="text-[11px] text-[#056C69] font-semibold mt-0.5">
                  {cohortMetrics.activeLearners} active in last 48h
                </p>
              </Card>

              <Card padding="sm">
                <p className="text-xs text-[#667085]">Avg Pathway Progress</p>
                <p className="text-2xl font-extrabold text-[#111827] mt-1">
                  {cohortMetrics.avgCompletionPct}%
                </p>
                <p className="text-[11px] text-[#667085] mt-0.5">
                  {cohortMetrics.totalLessonsDone} total lessons completed
                </p>
              </Card>

              <Card padding="sm">
                <p className="text-xs text-[#667085]">Avg Assessment Comprehension</p>
                <p className="text-2xl font-extrabold text-[#056C69] mt-1">
                  {cohortMetrics.avgAssessment}%
                </p>
                <p className="text-[11px] text-[#667085] mt-0.5">
                  Verified via multi-format quizzes
                </p>
              </Card>
            </div>

            {/* Active Assigned Path + Attention Triage */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <Card className="lg:col-span-6 space-y-4">
                <div className="flex items-center justify-between">
                  <Badge tone="teal">Active Cohort Assignment</Badge>
                  <button
                    type="button"
                    onClick={() => setActiveNav('paths')}
                    className="text-xs font-bold text-[#078A84] hover:underline cursor-pointer"
                  >
                    Change Path →
                  </button>
                </div>

                <div>
                  <h2 className="text-lg font-extrabold text-[#111827]">
                    {currentAssignedPath.title}
                  </h2>
                  <p className="text-xs text-[#364152] mt-1 leading-relaxed">
                    {currentAssignedPath.description}
                  </p>
                </div>

                <ProgressBar
                  value={cohortMetrics.avgCompletionPct}
                  label="Cohort average completion on assigned path"
                  valueLabel={`${cohortMetrics.avgCompletionPct}%`}
                />

                <div className="p-3.5 rounded-xl bg-[#F7FAF9] border border-[#E6ECEB] text-xs text-[#364152]">
                  <strong>Why structured delivery matters:</strong> Unlike static video
                  libraries, Finacate enforces prerequisite comprehension before students
                  unlock higher-risk investing or trading modules.
                </div>
              </Card>

              <Card className="lg:col-span-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#D97706]" />
                    <h2 className="text-base font-bold text-[#111827]">
                      Students Requiring Additional Support (
                      {cohortMetrics.needingSupport.length})
                    </h2>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setStudentFilter('Needs Attention');
                      setActiveNav('students');
                    }}
                  >
                    View all
                  </Button>
                </div>

                <div className="space-y-2.5">
                  {cohortMetrics.needingSupport.map((stu) => (
                    <div
                      key={stu.id}
                      onClick={() => setSelectedStudent(stu)}
                      className="p-3.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] flex items-center justify-between gap-3 cursor-pointer hover:border-[#D97706] transition"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#111827]">
                          {stu.name}{' '}
                          <span className="text-xs font-normal text-[#667085]">
                            ({stu.studentCode})
                          </span>
                        </p>
                        <p className="text-xs text-[#92400E] mt-0.5">
                          Avg Quiz: {stu.avgAssessmentScore}% · Last active:{' '}
                          {stu.lastActive}
                        </p>
                        {stu.weakTopics.length > 0 && (
                          <p className="text-[11px] text-[#667085] mt-0.5">
                            Struggling in: {stu.weakTopics.join(', ')}
                          </p>
                        )}
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#92400E] shrink-0" />
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        )}

        {/* ==================== 9.2 STUDENTS ==================== */}
        {activeNav === 'students' && (
          <div className="space-y-5 animate-page-enter">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-[#667085] absolute left-3.5 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search student or ID..."
                  className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl bg-white border border-[#D9E2E1] focus:outline-none focus:border-[#078A84]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    'All',
                    'Strong Progress',
                    'On Track',
                    'Needs Attention',
                  ] as const
                ).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStudentFilter(st)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      studentFilter === st
                        ? 'bg-[#111827] text-white border-[#111827]'
                        : 'bg-white text-[#364152] border-[#D9E2E1]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <Card padding="none" className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-[#F7FAF9] text-[#667085] border-b border-[#E6ECEB]">
                      <th className="py-3.5 px-4 font-semibold">Student</th>
                      <th className="py-3.5 px-4 font-semibold">Assigned Path</th>
                      <th className="py-3.5 px-4 font-semibold">Completion</th>
                      <th className="py-3.5 px-4 font-semibold text-right">
                        Avg Score
                      </th>
                      <th className="py-3.5 px-4 font-semibold">Last Activity</th>
                      <th className="py-3.5 px-4 font-semibold">Status</th>
                      <th className="py-3.5 px-4 font-semibold text-right">
                        Inspect
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6ECEB] tabular-nums">
                    {state.cohortStudents
                      .filter(
                        (s) =>
                          (studentFilter === 'All' || s.status === studentFilter) &&
                          (s.name
                            .toLowerCase()
                            .includes(searchQuery.toLowerCase()) ||
                            s.studentCode
                              .toLowerCase()
                              .includes(searchQuery.toLowerCase()))
                      )
                      .map((stu) => {
                        const pct = Math.round(
                          (stu.lessonsCompleted / Math.max(stu.totalLessons, 1)) *
                            100
                        );
                        const pathObj = LEARNING_PATHS.find(
                          (p) => p.id === stu.assignedPathId
                        );

                        return (
                          <tr
                            key={stu.id}
                            onClick={() => setSelectedStudent(stu)}
                            className="hover:bg-[#F7FAF9] cursor-pointer"
                          >
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-2">
                                <p className="font-bold text-[#111827]">{stu.name}</p>
                                {stu.id === 'stu-alex' && (
                                  <Badge tone="teal">Live Demo Student</Badge>
                                )}
                              </div>
                              <p className="text-[11px] text-[#667085]">
                                {stu.studentCode} · {stu.program} ({stu.yearLabel})
                              </p>
                            </td>
                            <td className="py-3.5 px-4 text-xs text-[#364152]">
                              {pathObj?.title ?? stu.assignedPathId}
                            </td>
                            <td className="py-3.5 px-4 w-40">
                              <ProgressBar
                                size="sm"
                                value={pct}
                                valueLabel={`${pct}% (${stu.lessonsCompleted}/${stu.totalLessons})`}
                              />
                            </td>
                            <td className="py-3.5 px-4 text-right font-bold">
                              {stu.avgAssessmentScore}%
                            </td>
                            <td className="py-3.5 px-4 text-xs text-[#667085]">
                              {stu.lastActive}
                            </td>
                            <td className="py-3.5 px-4">
                              <Badge
                                tone={
                                  stu.status === 'Strong Progress'
                                    ? 'success'
                                    : stu.status === 'On Track'
                                    ? 'teal'
                                    : 'warning'
                                }
                              >
                                {stu.status}
                              </Badge>
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <span className="text-xs font-bold text-[#078A84]">
                                Details →
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )}

        {/* ==================== 9.3 LEARNING PATHS ==================== */}
        {activeNav === 'paths' && (
          <div className="space-y-5 animate-page-enter">
            <div>
              <h2 className="text-lg font-extrabold text-[#111827]">
                Cohort Curriculum Pathways
              </h2>
              <p className="text-xs sm:text-sm text-[#364152] mt-0.5">
                Assigning a pathway immediately updates the cohort’s active curriculum—including Alex Mathew’s Student Home and Roadmap.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {LEARNING_PATHS.map((lp) => {
                const isAssigned = state.assignedPathId === lp.id;
                return (
                  <Card
                    key={lp.id}
                    className={
                      isAssigned
                        ? 'border-[#078A84] ring-1 ring-[#078A84] bg-gradient-to-r from-white to-[#F2FAF9]'
                        : ''
                    }
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-2 max-w-2xl">
                        <div className="flex flex-wrap items-center gap-2">
                          {isAssigned ? (
                            <Badge
                              tone="teal"
                              icon={<CheckCircle2 className="w-3 h-3" />}
                            >
                              Currently Assigned to Cohort 2026
                            </Badge>
                          ) : (
                            <Badge tone="neutral">Available Pathway</Badge>
                          )}
                          <span className="text-xs text-[#667085]">
                            {lp.requiredTopicIds.length} topics · ~{lp.estimatedWeeks}{' '}
                            weeks · {lp.targetAudience}
                          </span>
                        </div>

                        <h3 className="text-lg font-extrabold text-[#111827]">
                          {lp.title}
                        </h3>
                        <p className="text-xs font-semibold text-[#056C69]">
                          {lp.subtitle}
                        </p>
                        <p className="text-xs sm:text-sm text-[#364152] leading-relaxed">
                          {lp.description}
                        </p>

                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {lp.academyIds.map((aid) => {
                            const ac = ACADEMIES.find((a) => a.id === aid);
                            return (
                              <span
                                key={aid}
                                className="px-2.5 py-1 rounded-lg bg-[#F7FAF9] border border-[#D9E2E1] text-[11px] font-semibold text-[#364152]"
                              >
                                {ac?.title}
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      <div className="shrink-0">
                        {isAssigned ? (
                          <Button variant="outline" size="sm" disabled>
                            Active for Cohort
                          </Button>
                        ) : (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => {
                              assignLearningPathToCohort(lp.id);
                              setPathToast(
                                `"${lp.title}" is now assigned to ${DEMO_INSTITUTION.cohortName}. Switch to Student View to see it reflected live.`
                              );
                            }}
                          >
                            Assign to Cohort 2026
                          </Button>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================== 9.4 REPORTS ==================== */}
        {activeNav === 'reports' && (
          <div className="space-y-6 animate-page-enter">
            <div>
              <h2 className="text-lg font-extrabold text-[#111827]">
                Cohort Learning &amp; Comprehension Reports
              </h2>
              <p className="text-xs sm:text-sm text-[#364152] mt-0.5">
                Evidence-led summary of topic completion, assessment accuracy, and weak concept areas across {DEMO_INSTITUTION.cohortName}.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Academy Completion & Score Breakdown */}
              <Card className="lg:col-span-7 space-y-4">
                <h3 className="text-base font-bold text-[#111827]">
                  Completion &amp; Assessment Accuracy by Academy
                </h3>
                <div className="space-y-4">
                  {[
                    {
                      academy: '1. Money Fundamentals',
                      completion: 94,
                      avgScore: 89,
                      note: 'Strong foundational comprehension across cohort',
                    },
                    {
                      academy: '2. Personal Finance (Budgeting & Emergency Funds)',
                      completion: 76,
                      avgScore: 78,
                      note: '3 students need review on sinking-fund budgeting math',
                    },
                    {
                      academy: '3. Banking & Credit',
                      completion: 62,
                      avgScore: 72,
                      note: 'Credit card APR & Minimum Due mechanics require workshop focus',
                    },
                    {
                      academy: '4. Investing (Equities, Funds & SIPs)',
                      completion: 38,
                      avgScore: 84,
                      note: 'Unlocked progressively as students complete Stages 1–3',
                    },
                    {
                      academy: '5. Trading Discipline',
                      completion: 18,
                      avgScore: 88,
                      note: 'Prerequisite-gated behind Risk & Diversification',
                    },
                    {
                      academy: '6. Digital Finance & Scam Defence',
                      completion: 54,
                      avgScore: 86,
                      note: 'High engagement on UPI QR & phishing scenarios',
                    },
                  ].map((row) => (
                    <div key={row.academy} className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between text-xs">
                        <span className="font-bold text-[#111827]">
                          {row.academy}
                        </span>
                        <span className="text-[#056C69] font-semibold tabular-nums">
                          {row.completion}% completed · Avg Quiz: {row.avgScore}%
                        </span>
                      </div>
                      <ProgressBar size="sm" value={row.completion} />
                      <p className="text-[11px] text-[#667085]">{row.note}</p>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Weak Areas & Engagement Distribution */}
              <div className="lg:col-span-5 space-y-5">
                <Card className="space-y-3">
                  <h3 className="text-base font-bold text-[#111827]">
                    Identified Weak Concept Areas
                  </h3>
                  <p className="text-xs text-[#667085]">
                    Topics with the highest incorrect-answer rate across cohort quizzes:
                  </p>
                  <div className="space-y-2.5 text-xs">
                    {[
                      {
                        topic: 'Interest, Compounding & Borrowing Costs',
                        issue: 'Revolving credit-card APR vs. Minimum Amount Due',
                        avg: '68% avg score',
                      },
                      {
                        topic: 'Practical Budgeting Systems',
                        issue: 'Adapting 50/30/20 to irregular semester expenses',
                        avg: '71% avg score',
                      },
                      {
                        topic: 'Building an Emergency Fund',
                        issue: 'Sizing around core Needs rather than total income',
                        avg: '74% avg score',
                      },
                    ].map((w) => (
                      <div
                        key={w.topic}
                        className="p-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A]"
                      >
                        <div className="flex justify-between font-bold text-[#111827]">
                          <span>{w.topic}</span>
                          <span className="text-[#B45309] tabular-nums">
                            {w.avg}
                          </span>
                        </div>
                        <p className="text-[#92400E] mt-0.5">{w.issue}</p>
                      </div>
                    ))}
                  </div>
                </Card>

                <Card className="space-y-3">
                  <h3 className="text-base font-bold text-[#111827]">
                    Cohort Readiness Distribution
                  </h3>
                  <div className="space-y-2 text-xs tabular-nums">
                    {[
                      {
                        label: 'Strong Progress (85%+ avg, active streak)',
                        count: state.cohortStudents.filter(
                          (s) => s.status === 'Strong Progress'
                        ).length,
                        tone: 'success' as const,
                      },
                      {
                        label: 'On Track (steady progression)',
                        count: state.cohortStudents.filter(
                          (s) => s.status === 'On Track'
                        ).length,
                        tone: 'teal' as const,
                      },
                      {
                        label: 'Needs Attention (<65% avg or inactive >3d)',
                        count: state.cohortStudents.filter(
                          (s) => s.status === 'Needs Attention'
                        ).length,
                        tone: 'warning' as const,
                      },
                    ].map((band) => (
                      <div
                        key={band.label}
                        className="flex items-center justify-between p-3 rounded-xl bg-[#F7FAF9] border border-[#E6ECEB]"
                      >
                        <span className="text-[#364152] font-medium">
                          {band.label}
                        </span>
                        <Badge tone={band.tone}>{band.count} students</Badge>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation for Educator */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#D9E2E1] grid grid-cols-4 px-2 py-1.5">
        {navItems.map((item) => {
          const active = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveNav(item.id)}
              className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-bold cursor-pointer ${
                active ? 'text-[#078A84]' : 'text-[#667085]'
              }`}
            >
              {item.icon}
              <span className="mt-0.5">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Student Detail Inspection Modal */}
      <Modal
        open={!!selectedStudent}
        onClose={() => setSelectedStudent(null)}
        title={selectedStudent ? `${selectedStudent.name} — Learner Profile` : ''}
        subtitle={
          selectedStudent
            ? `${selectedStudent.studentCode} · ${selectedStudent.program} (${selectedStudent.yearLabel})`
            : ''
        }
        maxWidthClass="max-w-xl"
      >
        {selectedStudent && (
          <div className="space-y-4 text-xs sm:text-sm">
            <div className="grid grid-cols-3 gap-3 tabular-nums">
              <div className="p-3 rounded-xl bg-[#F7FAF9] border border-[#D9E2E1]">
                <p className="text-[11px] text-[#667085]">Lessons Done</p>
                <p className="text-lg font-extrabold text-[#111827] mt-0.5">
                  {selectedStudent.lessonsCompleted} / {selectedStudent.totalLessons}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#F7FAF9] border border-[#D9E2E1]">
                <p className="text-[11px] text-[#667085]">Avg Quiz Score</p>
                <p className="text-lg font-extrabold text-[#056C69] mt-0.5">
                  {selectedStudent.avgAssessmentScore}%
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#F7FAF9] border border-[#D9E2E1]">
                <p className="text-[11px] text-[#667085]">Mastered Topics</p>
                <p className="text-lg font-extrabold text-[#111827] mt-0.5">
                  {selectedStudent.topicsMastered}
                </p>
              </div>
            </div>

            {selectedStudent.weakTopics.length > 0 ? (
              <div className="p-3.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs">
                <p className="font-bold text-[#92400E]">
                  Topics Below Mastery Threshold (85%):
                </p>
                <p className="text-[#364152] mt-1">
                  {selectedStudent.weakTopics.join(' • ')}
                </p>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#065F46] font-semibold">
                All assessed topics meet or exceed the 85% Mastery threshold.
              </div>
            )}

            {selectedStudent.id === 'stu-alex' && (
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#111827] flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-[#078A84]" />
                  Live Topic Mastery Sync (Alex Mathew):
                </p>
                <div className="max-h-48 overflow-y-auto divide-y divide-[#E6ECEB] border border-[#D9E2E1] rounded-xl px-3">
                  {ALL_TOPICS.slice(0, 8).map((t) => (
                    <div
                      key={t.id}
                      className="py-2 flex items-center justify-between text-xs"
                    >
                      <span className="font-medium text-[#111827]">
                        {t.shortTitle}
                      </span>
                      <MasteryBadge
                        mastery={state.topicProgress[t.id]?.mastery ?? 'not_started'}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2.5 pt-2">
              {selectedStudent.id === 'stu-alex' && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSelectedStudent(null);
                    loginAs('student');
                  }}
                >
                  Open Alex’s Student View
                </Button>
              )}
              <Button size="sm" onClick={() => setSelectedStudent(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
