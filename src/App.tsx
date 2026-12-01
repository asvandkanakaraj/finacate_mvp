import React, { useState } from 'react';
import {
  Building2,
  Compass,
  FlaskConical,
  Home,
  LineChart,
  LogOut,
  User,
} from 'lucide-react';
import { FinacateProvider, useFinacate } from './context/FinacateContext';
import { DEMO_INSTITUTION } from './data/curriculum';
import type { StudentNavTab } from './types/finacate';
import { LoginScreen } from './components/auth/LoginScreen';
import { EducatorExperience } from './components/educator/EducatorExperience';
import { AssessmentPlayer } from './components/student/AssessmentPlayer';
import { LearnRoadmap } from './components/student/LearnRoadmap';
import { LessonPlayer } from './components/student/LessonPlayer';
import { MarketsSection } from './components/student/MarketsSection';
import { ProfileSection } from './components/student/ProfileSection';
import { SimulationSection } from './components/student/SimulationSection';
import { StudentHome } from './components/student/StudentHome';
import { FinacateLogo, formatINR } from './components/ui/DesignSystem';

const StudentAppShell: React.FC = () => {
  const { state, loginAs, logout } = useFinacate();

  const [activeTab, setActiveTab] = useState<StudentNavTab>('home');
  const [marketsSubTab, setMarketsSubTab] = useState<string>('overview');
  const [simSubTab, setSimSubTab] = useState<string>('overview');

  // Active lesson or assessment sub-screen inside Learn
  const [activeLessonTopicId, setActiveLessonTopicId] = useState<string | null>(null);
  const [activeQuizTopicId, setActiveQuizTopicId] = useState<string | null>(null);

  const openLesson = (topicId: string) => {
    setActiveQuizTopicId(null);
    setActiveLessonTopicId(topicId);
    setActiveTab('learn');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openQuiz = (topicId: string) => {
    setActiveLessonTopicId(null);
    setActiveQuizTopicId(topicId);
    setActiveTab('learn');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateStudentTab = (
    tab: StudentNavTab,
    subSection?: string
  ) => {
    setActiveLessonTopicId(null);
    setActiveQuizTopicId(null);
    if (tab === 'markets' && subSection) {
      setMarketsSubTab(subSection);
    }
    if (tab === 'simulation' && subSection) {
      setSimSubTab(subSection);
    }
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
    { id: 'markets', label: 'Markets', icon: <LineChart className="w-4 h-4" /> },
    {
      id: 'simulation',
      label: 'Simulation',
      icon: <FlaskConical className="w-4 h-4" />,
    },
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

          {/* 5 Primary Student Destinations */}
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

          {/* Compact Virtual Balance Status Pill */}
          <div
            onClick={() => navigateStudentTab('simulation', 'overview')}
            className="p-3.5 rounded-2xl bg-[#F7FAF9] border border-[#E6ECEB] hover:border-[#078A84]/50 transition cursor-pointer space-y-1"
          >
            <div className="flex items-center justify-between text-[11px] text-[#667085]">
              <span>Virtual Practice Cash</span>
              <span className="font-bold text-[#078A84]">Demo ₹</span>
            </div>
            <p className="text-base font-extrabold text-[#111827] tabular-nums">
              {formatINR(state.virtualCash, 0)}
            </p>
            <p className="text-[11px] text-[#667085]">
              {state.xp} XP · {state.streakDays}-day streak
            </p>
          </div>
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
          <StudentHome
            onOpenTopicLesson={openLesson}
            onOpenTopicQuiz={openQuiz}
            onNavigateTab={(tab, sub) => navigateStudentTab(tab, sub)}
          />
        )}

        {activeTab === 'learn' && (
          <>
            {activeLessonTopicId ? (
              <LessonPlayer
                topicId={activeLessonTopicId}
                onExit={() => setActiveLessonTopicId(null)}
                onProceedToQuiz={(tid) => openQuiz(tid)}
              />
            ) : activeQuizTopicId ? (
              <AssessmentPlayer
                topicId={activeQuizTopicId}
                onExitToRoadmap={() => setActiveQuizTopicId(null)}
                onOpenLessonReview={(tid) => openLesson(tid)}
              />
            ) : (
              <LearnRoadmap
                onOpenLesson={openLesson}
                onOpenQuiz={openQuiz}
              />
            )}
          </>
        )}

        {activeTab === 'markets' && (
          <MarketsSection
            key={marketsSubTab}
            initialSubTab={marketsSubTab}
            onJumpToSimulation={(sub) =>
              navigateStudentTab('simulation', sub ?? 'overview')
            }
          />
        )}

        {activeTab === 'simulation' && (
          <SimulationSection
            key={simSubTab}
            initialSubTab={simSubTab}
            onOpenMarketsSip={() => navigateStudentTab('markets', 'sip')}
            onOpenTopicLesson={openLesson}
          />
        )}

        {activeTab === 'profile' && <ProfileSection />}
      </main>

      {/* Mobile Compact Bottom Navigation (5 Primary Destinations) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#D9E2E1] grid grid-cols-5 px-1.5 py-1.5">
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
    return <EducatorExperience />;
  }
  return <LoginScreen />;
};

export function App() {
  return (
    <FinacateProvider>
      <RootRouter />
    </FinacateProvider>
  );
}

export default App;
