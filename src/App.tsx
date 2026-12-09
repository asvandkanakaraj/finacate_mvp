import React, { useState } from 'react';
import {
  Building2,
  Compass,
  Home,
  LogOut,
  Scale,
  User,
} from 'lucide-react';
import { FinacateProvider, useFinacate } from './context/FinacateContext';
import { DEMO_INSTITUTION, LEARNING_PATHS } from './data/curriculum';
import type { StudentNavTab } from './types/finacate';
import { FinacateLogo } from './components/ui/DesignSystem';
import { AssessmentPage } from './pages/AssessmentPage';
import { DecisionPracticePage } from './pages/DecisionPracticePage';
import { EducatorPage } from './pages/EducatorPage';
import { LearnRoadmapPage } from './pages/LearnRoadmapPage';
import { LessonPage } from './pages/LessonPage';
import { LoginPage } from './pages/LoginPage';
import { ProfilePage } from './pages/ProfilePage';
import { StudentHomePage } from './pages/StudentHomePage';

const StudentAppShell: React.FC = () => {
  const { state, isTopicUnlocked, studentLevelInfo, loginAs, logout } = useFinacate();

  const [activeTab, setActiveTab] = useState<StudentNavTab>('home');

  // Active lesson or assessment sub-screen inside Learn
  const [activeLessonTopicId, setActiveLessonTopicId] = useState<string | null>(null);
  const [activeQuizTopicId, setActiveQuizTopicId] = useState<string | null>(null);

  const openLesson = (topicId: string) => {
    if (!isTopicUnlocked(topicId)) {
      setActiveLessonTopicId(null);
      setActiveQuizTopicId(null);
      setActiveTab('learn');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setActiveQuizTopicId(null);
    setActiveLessonTopicId(topicId);
    setActiveTab('learn');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openQuiz = (topicId: string) => {
    if (!isTopicUnlocked(topicId)) {
      setActiveLessonTopicId(null);
      setActiveQuizTopicId(null);
      setActiveTab('learn');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (!state.topicProgress[topicId]?.lessonCompleted) {
      openLesson(topicId);
      return;
    }
    setActiveLessonTopicId(null);
    setActiveQuizTopicId(topicId);
    setActiveTab('learn');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateStudentTab = (tab: StudentNavTab) => {
    setActiveLessonTopicId(null);
    setActiveQuizTopicId(null);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navDestinations: {
    id: StudentNavTab;
    label: string;
    icon: React.ReactNode;
  }[] = [
    { id: 'home', label: 'Home', icon: <Home className="w-4 h-4" /> },
    { id: 'learn', label: 'Learn', icon: <Compass className="w-4 h-4" /> },
    { id: 'practice', label: 'Practice', icon: <Scale className="w-4 h-4" /> },
    { id: 'profile', label: 'Profile', icon: <User className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#F7FAF9] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-[#D9E2E1] justify-between p-5 z-20">
        <div className="space-y-6">
          <div className="pb-4 border-b border-[#E6ECEB]">
            <button
              type="button"
              onClick={() => navigateStudentTab('home')}
              className="cursor-pointer text-left"
            >
              <FinacateLogo variant="primary" className="h-7" />
            </button>
            <p className="text-[11px] font-semibold text-[#667085] mt-2">
              {DEMO_INSTITUTION.name}
            </p>
          </div>

          {/* 4 Primary Student Destinations */}
          <nav className="space-y-1">
            {navDestinations.map((dest) => {
              const isActive = activeTab === dest.id;
              return (
                <button
                  key={dest.id}
                  type="button"
                  onClick={() => navigateStudentTab(dest.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
                    isActive
                      ? 'bg-[#EEF8F7] text-[#056C69] border border-[#B6E6E0]'
                      : 'text-[#364152] hover:bg-[#F7FAF9] hover:text-[#111827] border border-transparent'
                  }`}
                >
                  <span className={isActive ? 'text-[#078A84]' : 'text-[#667085]'}>
                    {dest.icon}
                  </span>
                  {dest.label}
                </button>
              );
            })}
          </nav>

          {/* Compact Capability & Progression Status Card */}
          {(() => {
            const activePath =
              LEARNING_PATHS.find((lp) => lp.id === state.assignedPathId) ??
              LEARNING_PATHS[0];
            const doneInPath = activePath.requiredTopicIds.filter((tid) => {
              const p = state.topicProgress[tid];
              return (
                p &&
                (p.lessonCompleted ||
                  p.mastery === 'proficient' ||
                  p.mastery === 'mastered')
              );
            }).length;

            return (
              <div
                onClick={() => navigateStudentTab('learn')}
                className="p-3.5 rounded-2xl bg-[#F7FAF9] border border-[#E6ECEB] hover:border-[#078A84]/50 transition cursor-pointer space-y-1.5"
              >
                <div className="flex items-center justify-between text-[11px] text-[#667085]">
                  <span>Capability Level</span>
                  <span className="font-bold text-[#078A84]">
                    Lv. {studentLevelInfo.level}
                  </span>
                </div>
                <p className="text-xs font-extrabold text-[#111827] leading-snug">
                  {studentLevelInfo.title}
                </p>
                <p className="text-[11px] text-[#667085] tabular-nums">
                  {doneInPath}/{activePath.requiredTopicIds.length} path topics ·{' '}
                  {state.xp} XP · {state.streakDays}d streak
                </p>
              </div>
            );
          })()}
        </div>

        {/* Bottom Switcher for Founder Pitch */}
        <div className="space-y-2.5 pt-4 border-t border-[#E6ECEB]">
          <button
            type="button"
            onClick={() => loginAs('educator')}
            className="w-full py-2 px-3 rounded-xl bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Building2 className="w-3.5 h-3.5 text-[#5EEAD4]" />
            Educator Dashboard
          </button>

          <button
            type="button"
            onClick={logout}
            className="w-full py-1.5 px-3 rounded-lg text-xs font-semibold text-[#667085] hover:text-[#111827] flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Exit to Portal Login
          </button>
        </div>
      </aside>

      {/* Mobile Compact Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-[#D9E2E1] px-4 py-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigateStudentTab('home')}
          className="cursor-pointer"
        >
          <FinacateLogo variant="primary" className="h-6" />
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loginAs('educator')}
            className="px-2.5 py-1 rounded-lg bg-[#111827] text-white text-[11px] font-bold cursor-pointer"
          >
            Educator View
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 lg:ml-64 px-4 sm:px-8 py-6 pb-24 lg:pb-10 max-w-6xl w-full mx-auto">
        {activeTab === 'home' && (
          <StudentHomePage
            onOpenTopicLesson={openLesson}
            onOpenTopicQuiz={openQuiz}
            onNavigateTab={navigateStudentTab}
          />
        )}

        {activeTab === 'learn' && (
          <>
            {activeLessonTopicId ? (
              <LessonPage
                topicId={activeLessonTopicId}
                onExit={() => setActiveLessonTopicId(null)}
                onProceedToQuiz={(tid) => openQuiz(tid)}
              />
            ) : activeQuizTopicId ? (
              <AssessmentPage
                topicId={activeQuizTopicId}
                onExitToRoadmap={() => setActiveQuizTopicId(null)}
                onOpenLessonReview={(tid) => openLesson(tid)}
                onReturnHome={() => navigateStudentTab('home')}
              />
            ) : (
              <LearnRoadmapPage
                onOpenLesson={openLesson}
                onOpenQuiz={openQuiz}
              />
            )}
          </>
        )}

        {activeTab === 'practice' && (
          <DecisionPracticePage
            onOpenTopicLesson={openLesson}
            onOpenTopicQuiz={openQuiz}
            onOpenLearnRoadmap={() => navigateStudentTab('learn')}
          />
        )}

        {activeTab === 'profile' && <ProfilePage />}
      </main>

      {/* Mobile Compact Bottom Navigation (4 Primary Destinations) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#D9E2E1] grid grid-cols-4 px-1.5 py-1.5">
        {navDestinations.map((dest) => {
          const isActive = activeTab === dest.id;
          return (
            <button
              key={dest.id}
              type="button"
              onClick={() => navigateStudentTab(dest.id)}
              className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                isActive ? 'text-[#078A84] bg-[#EEF8F7]' : 'text-[#667085]'
              }`}
            >
              {dest.icon}
              <span className="mt-0.5">{dest.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

const RootRouter: React.FC = () => {
  const { state } = useFinacate();

  if (state.role === 'student') {
    return <StudentAppShell />;
  }
  if (state.role === 'educator') {
    return <EducatorPage />;
  }
  return <LoginPage />;
};

export function App() {
  return (
    <FinacateProvider>
      <RootRouter />
    </FinacateProvider>
  );
}

export default App;
