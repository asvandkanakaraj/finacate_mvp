import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Building2,
  CheckCircle2,
  GraduationCap,
  LogOut,
  RotateCcw,
  Search,
} from 'lucide-react';
import { useFinacate } from '../context/FinacateContext';
import {
  ACADEMIES,
  ALL_TOPICS,
  DEMO_INSTITUTION,
  LEARNING_PATHS,
} from '../data/curriculum';
import type { CohortStudentRecord } from '../types/finacate';
import {
  Badge,
  Button,
  Card,
  FinacateLogo,
  InlineAlert,
  MasteryBadge,
  Modal,
  ProgressBar,
} from '../components/ui/DesignSystem';

export const EducatorPage: React.FC = () => {
  const {
    state,
    loginAs,
    logout,
    resetDemoData,
    assignLearningPathToCohort,
  } = useFinacate();

  const [studentFilter, setStudentFilter] = useState<
    'All' | 'Strong Progress' | 'On Track' | 'Needs Attention'
  >('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudent, setSelectedStudent] =
    useState<CohortStudentRecord | null>(null);
  const [pathToast, setPathToast] = useState<string | null>(null);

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

  const filteredStudents = useMemo(
    () =>
      state.cohortStudents.filter(
        (s) =>
          (studentFilter === 'All' || s.status === studentFilter) &&
          (s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            s.studentCode.toLowerCase().includes(searchQuery.toLowerCase()))
      ),
    [state.cohortStudents, studentFilter, searchQuery]
  );

  return (
    <div className="min-h-screen bg-[#F7FAF9] flex flex-col">
      {/* Top Institutional Header (Distinct Charcoal Surface) */}
      <header className="sticky top-0 z-30 bg-[#111827] text-white border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="bg-white rounded-xl px-2.5 py-1.5 shrink-0">
              <FinacateLogo variant="primary" className="h-5 sm:h-6" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#5EEAD4] block">
                Educator &amp; Campus Portal
              </span>
              <p className="text-xs sm:text-sm font-bold text-white leading-tight">
                {DEMO_INSTITUTION.name} · {DEMO_INSTITUTION.academicYear}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => loginAs('student')}
              className="py-1.5 px-3 rounded-lg bg-[#078A84] hover:bg-[#056C69] text-white text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              Return to Student View
            </button>
            <button
              type="button"
              onClick={resetDemoData}
              className="py-1.5 px-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-[#CBD5E1] hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset Demo</span>
            </button>
            <button
              type="button"
              onClick={logout}
              className="py-1.5 px-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-[#CBD5E1] hover:text-white inline-flex items-center gap-1 cursor-pointer"
              aria-label="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Single-Page Institutional Cohort Dashboard */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-6 pb-12 space-y-8 animate-page-enter">
        {/* Institution Context Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#D9E2E1]">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="charcoal" icon={<Building2 className="w-3 h-3" />}>
                B2B Institutional Cohort Dashboard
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

        {/* Section 1: Cohort Learning KPIs */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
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

          <Card padding="sm">
            <p className="text-xs text-[#667085]">Students Requiring Support</p>
            <p className="text-2xl font-extrabold text-[#B45309] mt-1 flex items-center gap-1.5">
              {cohortMetrics.needingSupport.length}
              <AlertTriangle className="w-4 h-4 text-[#D97706]" />
            </p>
            <p className="text-[11px] text-[#667085] mt-0.5">
              Below 65% avg or inactive &gt;3d
            </p>
          </Card>
        </section>

        {/* Section 2: Cohort Curriculum Pathway Assignment */}
        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-extrabold text-[#111827]">
              Cohort Curriculum Pathway Assignment
            </h2>
            <p className="text-xs sm:text-sm text-[#364152] mt-0.5">
              Assigning a pathway immediately updates the cohort’s active curriculum—including Alex Mathew’s Student Home and Roadmap.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {LEARNING_PATHS.map((lp) => {
              const isAssigned = state.assignedPathId === lp.id;
              return (
                <Card
                  key={lp.id}
                  padding="sm"
                  className={`flex flex-col justify-between space-y-4 ${
                    isAssigned
                      ? 'border-[#078A84] ring-1 ring-[#078A84] bg-gradient-to-b from-white to-[#F2FAF9]'
                      : ''
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {isAssigned ? (
                        <Badge
                          tone="teal"
                          icon={<CheckCircle2 className="w-3 h-3" />}
                        >
                          Assigned to Cohort 2026
                        </Badge>
                      ) : (
                        <Badge tone="neutral">Available Pathway</Badge>
                      )}
                      <span className="text-[11px] text-[#667085] font-semibold">
                        {lp.requiredTopicIds.length} topics · ~{lp.estimatedWeeks}w
                      </span>
                    </div>

                    <div>
                      <h3 className="text-base font-extrabold text-[#111827]">
                        {lp.title}
                      </h3>
                      <p className="text-xs font-semibold text-[#056C69] mt-0.5">
                        {lp.subtitle}
                      </p>
                    </div>

                    <p className="text-xs text-[#364152] leading-relaxed">
                      {lp.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-1 pt-1">
                      {lp.academyIds.map((aid) => {
                        const ac = ACADEMIES.find((a) => a.id === aid);
                        return (
                          <span
                            key={aid}
                            className="px-2 py-0.5 rounded-md bg-[#F7FAF9] border border-[#D9E2E1] text-[10px] font-semibold text-[#364152]"
                          >
                            {ac?.title}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    {isAssigned ? (
                      <Button variant="outline" size="sm" className="w-full" disabled>
                        Active for Cohort
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        size="sm"
                        className="w-full"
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
                </Card>
              );
            })}
          </div>
        </section>

        {/* Section 3: Cohort Student Progress & Support Table */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#111827]">
                Cohort Learners &amp; Mastery Progress
              </h2>
              <p className="text-xs text-[#667085] mt-0.5">
                Select any student row to inspect topic comprehension and areas below the 85% mastery threshold.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-[#667085] absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search student or ID..."
                  className="w-full pl-9 pr-3 py-1.5 text-xs sm:text-sm rounded-xl bg-white border border-[#D9E2E1] focus:outline-none focus:border-[#078A84]"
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
                  {filteredStudents.map((stu) => {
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
                          <div className="flex flex-wrap items-center gap-2">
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
        </section>
      </main>

      {/* Student Detail Inspection Modal (All 14 Topics for Alex Mathew) */}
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
                  Live Topic Mastery Sync (All {ALL_TOPICS.length} Curriculum Topics):
                </p>
                <div className="max-h-56 overflow-y-auto divide-y divide-[#E6ECEB] border border-[#D9E2E1] rounded-xl px-3">
                  {ALL_TOPICS.map((t) => (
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
